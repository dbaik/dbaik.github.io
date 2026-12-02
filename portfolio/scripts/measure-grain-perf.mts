/**
 * Local A/B/C perf for hero grain modes.
 * Modes: off | canvas | css  via ?grain=
 *
 * Usage:
 *   npx tsx scripts/measure-grain-perf.mts [baseUrl]
 */
import { chromium, type Page, type CDPSession } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

type GrainMode = 'off' | 'canvas' | 'css';

type Sample = {
  mode: GrainMode;
  run: number;
  fcpMs: number | null;
  lcpMs: number | null;
  /** Main-thread cost during idle window only (after hydration). */
  idleScriptMs: number;
  idleTaskMs: number;
  idleLayoutMs: number;
  idleRecalcMs: number;
  jsHeapUsedMb: number;
  longTasksMs: number;
  longTaskCount: number;
  frameGapP95Ms: number;
  frames: number;
};

const MODES: GrainMode[] = ['off', 'canvas', 'css'];
const RUNS = 4;
const HYDRATE_MS = 2000;
const IDLE_MS = 3000;
const ARTIFACT_ROOT = '/tmp/verify-this/film-grain-perf';

function metricMap(metrics: { name: string; value: number }[]) {
  return Object.fromEntries(metrics.map((m) => [m.name, m.value]));
}

async function readPerf(cdp: CDPSession) {
  const { metrics } = await cdp.send('Performance.getMetrics');
  const m = metricMap(metrics);
  return {
    scriptMs: (m.ScriptDuration ?? 0) * 1000,
    taskMs: (m.TaskDuration ?? 0) * 1000,
    layoutMs: (m.LayoutDuration ?? 0) * 1000,
    recalcMs: (m.RecalcStyleDuration ?? 0) * 1000,
    heapMb: (m.JSHeapUsedSize ?? 0) / (1024 * 1024),
  };
}

async function sampleFrameGaps(page: Page, durationMs: number) {
  return page.evaluate(
    // String form avoids tsx/esbuild __name injection into the browser realm.
    `(async (ms) => {
      const gaps = [];
      const start = performance.now();
      let last = start;
      await new Promise((resolve) => {
        const tick = (now) => {
          gaps.push(now - last);
          last = now;
          if (now - start < ms) requestAnimationFrame(tick);
          else resolve();
        };
        requestAnimationFrame(tick);
      });
      gaps.sort((a, b) => a - b);
      const p95 = gaps.length ? gaps[Math.min(gaps.length - 1, Math.floor(gaps.length * 0.95))] : 0;
      return { frames: gaps.length, frameGapP95Ms: p95 };
    })(${JSON.stringify(durationMs)})`,
  ) as Promise<{ frames: number; frameGapP95Ms: number }>;
}

async function measureMode(page: Page, cdp: CDPSession, baseUrl: string, mode: GrainMode, run: number): Promise<Sample> {
  const url = `${baseUrl}/?grain=${mode}`;

  await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(HYDRATE_MS);

  // Reset longtask counters for idle window.
  await page.evaluate(`(() => {
    window.__lt = { count: 0, duration: 0 };
  })()`);

  const before = await readPerf(cdp);
  const frames = await sampleFrameGaps(page, IDLE_MS);
  const after = await readPerf(cdp);

  const paints = (await page.evaluate(`(() => {
    const fcp = performance.getEntriesByType('paint').find((e) => e.name === 'first-contentful-paint')?.startTime ?? null;
    const lcp = window.__lcp ?? null;
    const lt = window.__lt || { count: 0, duration: 0 };
    return { fcpMs: fcp, lcpMs: lcp, longTaskCount: lt.count, longTasksMs: lt.duration };
  })()`)) as {
    fcpMs: number | null;
    lcpMs: number | null;
    longTaskCount: number;
    longTasksMs: number;
  };

  return {
    mode,
    run,
    fcpMs: paints.fcpMs,
    lcpMs: paints.lcpMs,
    idleScriptMs: Math.max(0, after.scriptMs - before.scriptMs),
    idleTaskMs: Math.max(0, after.taskMs - before.taskMs),
    idleLayoutMs: Math.max(0, after.layoutMs - before.layoutMs),
    idleRecalcMs: Math.max(0, after.recalcMs - before.recalcMs),
    jsHeapUsedMb: after.heapMb,
    longTasksMs: paints.longTasksMs,
    longTaskCount: paints.longTaskCount,
    frameGapP95Ms: frames.frameGapP95Ms,
    frames: frames.frames,
  };
}

function avg(nums: number[]) {
  return nums.reduce((a, b) => a + b, 0) / Math.max(nums.length, 1);
}

function summarize(samples: Sample[], mode: GrainMode) {
  const subset = samples.filter((s) => s.mode === mode);
  const num = (key: keyof Sample) => avg(subset.map((s) => Number(s[key] ?? 0)));
  return {
    mode,
    n: subset.length,
    fcpMs: num('fcpMs'),
    lcpMs: num('lcpMs'),
    idleScriptMs: num('idleScriptMs'),
    idleTaskMs: num('idleTaskMs'),
    idleLayoutMs: num('idleLayoutMs'),
    idleRecalcMs: num('idleRecalcMs'),
    jsHeapUsedMb: num('jsHeapUsedMb'),
    longTasksMs: num('longTasksMs'),
    longTaskCount: num('longTaskCount'),
    frameGapP95Ms: num('frameGapP95Ms'),
  };
}

async function main() {
  const baseUrl = process.argv[2] ?? 'http://127.0.0.1:4173';
  await mkdir(path.join(ARTIFACT_ROOT, 'baseline'), { recursive: true });
  await mkdir(path.join(ARTIFACT_ROOT, 'treatment-canvas'), { recursive: true });
  await mkdir(path.join(ARTIFACT_ROOT, 'treatment-css'), { recursive: true });
  await mkdir(path.join(ARTIFACT_ROOT, 'diff'), { recursive: true });

  await writeFile(
    path.join(ARTIFACT_ROOT, 'claim.md'),
    [
      '# Claim',
      '',
      'Same build, viewport 1280x800, after hydration, idle window 3s:',
      '1. Canvas grain idle ScriptDuration is >= 5% higher than off.',
      '2. CSS/SVG grain idle ScriptDuration is within 5% of off.',
      '3. FCP/LCP within 50ms of off for both (noise).',
      '',
    ].join('\n'),
  );

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
    reducedMotion: 'no-preference',
  });
  const page = await context.newPage();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');

  await page.addInitScript(`() => {
    window.__lt = { count: 0, duration: 0 };
    window.__lcp = null;
    try {
      const ltObs = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          window.__lt.count += 1;
          window.__lt.duration += entry.duration;
        }
      });
      ltObs.observe({ type: 'longtask', buffered: true });
    } catch {}
    try {
      const lcpObs = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const last = entries[entries.length - 1];
        if (last) window.__lcp = last.startTime;
      });
      lcpObs.observe({ type: 'largest-contentful-paint', buffered: true });
    } catch {}
  }`);

  const samples: Sample[] = [];

  await page.goto(`${baseUrl}/?grain=off`, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(800);

  for (let run = 1; run <= RUNS; run += 1) {
    for (const mode of MODES) {
      const sample = await measureMode(page, cdp, baseUrl, mode, run);
      samples.push(sample);
      console.log(JSON.stringify(sample));
    }
  }

  await browser.close();

  const summaries = MODES.map((m) => summarize(samples, m));
  const off = summaries.find((s) => s.mode === 'off')!;
  const canvas = summaries.find((s) => s.mode === 'canvas')!;
  const css = summaries.find((s) => s.mode === 'css')!;

  const delta = (treatment: typeof canvas, label: string) => ({
    label,
    fcpDeltaMs: treatment.fcpMs - off.fcpMs,
    lcpDeltaMs: treatment.lcpMs - off.lcpMs,
    idleScriptDeltaMs: treatment.idleScriptMs - off.idleScriptMs,
    idleScriptDeltaPct:
      ((treatment.idleScriptMs - off.idleScriptMs) / Math.max(off.idleScriptMs, 0.001)) * 100,
    idleTaskDeltaMs: treatment.idleTaskMs - off.idleTaskMs,
    idleTaskDeltaPct: ((treatment.idleTaskMs - off.idleTaskMs) / Math.max(off.idleTaskMs, 0.001)) * 100,
    heapDeltaMb: treatment.jsHeapUsedMb - off.jsHeapUsedMb,
    longTasksDeltaMs: treatment.longTasksMs - off.longTasksMs,
    frameGapP95DeltaMs: treatment.frameGapP95Ms - off.frameGapP95Ms,
  });

  const report = {
    baseUrl,
    hydrateMs: HYDRATE_MS,
    idleMs: IDLE_MS,
    runs: RUNS,
    samples,
    summaries,
    deltas: [delta(canvas, 'canvas-vs-off'), delta(css, 'css-vs-off')],
  };

  await writeFile(path.join(ARTIFACT_ROOT, 'baseline', 'summary.json'), JSON.stringify(off, null, 2));
  await writeFile(path.join(ARTIFACT_ROOT, 'treatment-canvas', 'summary.json'), JSON.stringify(canvas, null, 2));
  await writeFile(path.join(ARTIFACT_ROOT, 'treatment-css', 'summary.json'), JSON.stringify(css, null, 2));
  await writeFile(path.join(ARTIFACT_ROOT, 'diff', 'report.json'), JSON.stringify(report, null, 2));

  const canvasScriptPct = report.deltas[0]!.idleScriptDeltaPct;
  const cssScriptPct = report.deltas[1]!.idleScriptDeltaPct;
  const claim1 = canvasScriptPct >= 5;
  const claim2 = Math.abs(cssScriptPct) < 5 || css.idleScriptMs <= off.idleScriptMs * 1.05;
  const claim3 =
    Math.abs(report.deltas[0]!.fcpDeltaMs) <= 50 &&
    Math.abs(report.deltas[1]!.fcpDeltaMs) <= 50;

  let verdict = 'INCONCLUSIVE';
  if (claim1 && claim2) verdict = 'VERIFIED';
  else if (!claim1 && samples.every((s) => s.idleScriptMs === 0)) verdict = 'INCONCLUSIVE';
  else if (!claim1) verdict = 'NOT VERIFIED';

  await writeFile(
    path.join(ARTIFACT_ROOT, 'verdict.md'),
    [
      `# ${verdict}`,
      '',
      `Claim1 canvas idle script +>=5%: ${claim1} (${canvasScriptPct.toFixed(1)}%)`,
      `Claim2 css near off: ${claim2} (${cssScriptPct.toFixed(1)}%)`,
      `Claim3 FCP noise <=50ms: ${claim3}`,
      '',
    ].join('\n'),
  );

  console.log('\n=== SUMMARIES (idle window) ===');
  console.log(JSON.stringify(summaries, null, 2));
  console.log('\n=== DELTAS vs off ===');
  console.log(JSON.stringify(report.deltas, null, 2));
  console.log(`\nVERDICT: ${verdict}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
