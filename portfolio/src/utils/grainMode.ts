export type GrainMode = 'off' | 'canvas' | 'css';

/** Perf/dev switch: ?grain=off|canvas|css (default: css). */
export function getGrainMode(): GrainMode {
  if (typeof window === 'undefined') return 'css';

  const raw = new URLSearchParams(window.location.search).get('grain');
  if (raw === 'off' || raw === 'none') return 'off';
  if (raw === 'canvas') return 'canvas';
  return 'css';
}
