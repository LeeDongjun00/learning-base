import { existsSync } from 'node:fs';
import { cp, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const output = join(root, 'site');
const staging = await mkdtemp(join(root, '.build-'));
const subjects = { computer: '컴퓨터일반', security: '정보보호론', english: '영어', korean: '국어' };
try {
  for (const file of ['index.html', 'library.css', 'library.js', 'theme.js', 'embedded-theme.css', 'question-copy.js']) {
    await cp(join(root, file), join(staging, file));
  }
  for (const [slug, folder] of Object.entries(subjects)) {
    const source = resolve(root, '..', folder, 'web', 'site');
    const target = join(staging, 'books', slug);
    // The public checkout has the reader source. Local exam banks can be added before building.
    if ((slug === 'english' || slug === 'korean') &&
        !existsSync(resolve(root, '..', folder, 'src', 'data', 'questions.json'))) {
      await mkdir(target, { recursive: true });
      if (existsSync(resolve(root, '..', folder, 'public', 'app-icon.svg'))) {
        await cp(resolve(root, '..', folder, 'public', 'app-icon.svg'), join(target, 'app-icon.svg'));
      }
      await writeFile(join(target, 'index.html'), `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${folder} CBT</title><link rel="stylesheet" href="../algorithm/algorithm.css"></head>
<body><main><h1>${folder} CBT</h1><section class="panel"><h2>문제 자료가 필요합니다</h2>
<p>README에 안내된 위치에 ${folder} 문제은행을 넣고 다시 빌드해 주세요.</p></section></main></body></html>`, 'utf8');
      continue;
    }
    await cp(source, target, { recursive: true });
    // Earlier standalone builds used site-root URLs for their public assets.
    const entries = await readdir(source, { withFileTypes: true });
    const names = entries.filter(entry => entry.name !== 'index.html').map(entry =>
      entry.name.replaceAll('.', '\\.') + (entry.isDirectory() ? '/' : '')
    );
    const assetUrl = new RegExp('(["\u0027`(])/(?=' + names.join('|') + ')', 'g');
    const files = ['index.html', ...(await readdir(join(target, 'assets')))
      .filter(name => /\.(js|css)$/.test(name)).map(name => join('assets', name))];
    for (const file of files) {
      const path = join(target, file);
      const content = await readFile(path, 'utf8');
      // Relative CSS URLs resolve from assets/, HTML and JS DOM URLs from index.html.
      await writeFile(path, content.replace(assetUrl, file.endsWith('.css') ? '$1../' : '$1./'));
    }
  }
  const engineerSource = process.env.ENGINEER_CBT_HTML || join(root, 'engineer', 'CBT.html');
  const engineer = join(staging, 'books', 'engineer');
  await mkdir(engineer, { recursive: true });
  await cp(engineerSource, join(engineer, 'index.html'));
  const algorithm = join(staging, 'books', 'algorithm');
  await cp(join(root, 'guides'), join(staging, 'guides'), { recursive: true });
  await cp(join(root, 'algorithm'), algorithm, { recursive: true });
  await cp(resolve(root, '../data/algorithm'), join(algorithm, 'data'), { recursive: true });
  const readers = ['guides', ...[...Object.keys(subjects), 'engineer', 'algorithm'].map(slug => 'books/' + slug)];
  for (const reader of readers) {
    const file = join(staging, reader, 'index.html');
    const prefix = reader === 'guides' ? '../' : '../../';
    const copyScript = ['guides','books/algorithm','books/engineer'].includes(reader)
      ? `<script src="${prefix}question-copy.js"></script>` : '';
    const themeAssets = `<script data-reader src="${prefix}theme.js"></script><link rel="stylesheet" href="${prefix}embedded-theme.css">`;
    await writeFile(file, (await readFile(file, 'utf8')).replace('<head>', '<head>' + themeAssets + copyScript));
  }
  await rm(output, { recursive: true, force: true });
  await rename(staging, output);
} finally {
  await rm(staging, { recursive: true, force: true });
}
