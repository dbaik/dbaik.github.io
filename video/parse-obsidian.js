import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import chokidar from 'chokidar';

const CONTENT_DIR = path.resolve('content/cases');
const OUTPUT_FILE = path.resolve('public/cases.json');

function parseMarkdownSections(content) {
  const sections = {};
  const lines = content.split('\n');
  let currentSection = null;
  let currentLines = [];

  lines.forEach(line => {
    if (line.startsWith('## ')) {
      if (currentSection && currentLines.length > 0) {
        sections[currentSection] = currentLines.join('\n').trim();
      }
      currentSection = line.replace('## ', '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_');
      currentLines = [];
    } else if (currentSection) {
      currentLines.push(line);
    }
  });

  if (currentSection && currentLines.length > 0) {
    sections[currentSection] = currentLines.join('\n').trim();
  }

  return sections;
}

function parseCases() {
  console.log('Parsing cases...');
  try {
    if (!fs.existsSync(CONTENT_DIR)) {
      fs.mkdirSync(CONTENT_DIR, { recursive: true });
    }

    const files = fs.readdirSync(CONTENT_DIR);
    const cases = [];

    files.forEach(file => {
      if (path.extname(file) === '.md') {
        const filePath = path.join(CONTENT_DIR, file);
        const fileContent = fs.readFileSync(filePath, 'utf8');
        const { data, content } = matter(fileContent);
        if (data.portfolio_visible !== true) return;
        const sections = parseMarkdownSections(content);

        const brand = data.brand || data.client_name || data.client || '';
        cases.push({
          title: data.title || 'Untitled',
          descriptive_title: data.descriptive_title || `${brand} — ${data.project_type || ''}`,
          brand: brand,
          client_name: brand,
          project_type: data.project_type || '',
          status: data.status || 'spec',
          status_label: data.status_label || (data.status === 'client' ? 'CLIENT WORK' : 'SPEC CONCEPT'),
          role: data.role || 'Creative Direction / AI Production / 3D Animation',
          cover_image: data.cover_image || '',
          cover_video: data.cover_video || '',
          poster: data.poster || '',
          orientation: data.orientation || 'horizontal',
          layout_variant: data.layout_variant || (data.orientation === 'vertical' ? 'portrait' : 'wide'),
          accent_tone: data.accent_tone || '#FF5520',
          year: data.year || '2026',
          featured: data.featured ?? true,
          order: data.order ?? 99,
          tags: data.tags || [],
          sections,
          slug: path.basename(file, '.md')
        });
      }
    });

    cases.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));

    const outputDir = path.dirname(OUTPUT_FILE);
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    fs.writeFileSync(OUTPUT_FILE, JSON.stringify(cases, null, 2), 'utf8');
    console.log(`Compiled ${cases.length} cases → ${OUTPUT_FILE}`);
  } catch (error) {
    console.error('Parse error:', error);
  }
}

const isWatch = process.argv.includes('--watch');

if (isWatch) {
  console.log(`Watching ${CONTENT_DIR}...`);
  parseCases();
  const watcher = chokidar.watch(CONTENT_DIR, { ignoreInitial: true });
  watcher.on('change', () => parseCases());
  watcher.on('add', () => parseCases());
  watcher.on('unlink', () => parseCases());
} else {
  parseCases();
}
