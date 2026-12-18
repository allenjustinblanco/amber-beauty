// Downloads latin variable woff2 files for self-hosting and prints @font-face CSS.
const cssUrl =
  'https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400..700;1,400..600&family=Montserrat:wght@300..600&display=swap';

const res = await fetch(cssUrl, {
  headers: {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  },
});
if (!res.ok) {
  throw new Error(`Google Fonts fetch failed: ${res.status}`);
}
const css = await res.text();

const fs = await import('node:fs/promises');
await fs.mkdir('public/fonts', { recursive: true });

// Keep only the latin subset blocks (U+0000-00FF).
const blocks = css.split('@font-face').slice(1);
const kept = [];
for (const b of blocks) {
  if (!/unicode-range:[^;]*U\+0000-00FF/.test(b)) continue;
  const family = /font-family:\s*'([^']+)'/.exec(b)?.[1];
  const weight = /font-weight:\s*([^;]+)/.exec(b)?.[1]?.trim();
  const style = /font-style:\s*(\w+)/.exec(b)?.[1];
  const url = /url\((https:[^)]+\.woff2)\)/.exec(b)?.[1];
  if (!family || !weight || !style || !url) continue;
  const slug = family.toLowerCase().replace(/\s+/g, '-');
  const suffix = style === 'italic' ? '-italic-var' : '-var';
  const name = `${slug}${suffix}.woff2`;
  const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
  await fs.writeFile(`public/fonts/${name}`, buf);
  kept.push({ family, weight, style, name, bytes: buf.length });
}

for (const k of kept) {
  console.log(
    `@font-face { font-family: '${k.family}'; font-style: ${k.style}; font-weight: ${k.weight}; font-display: swap; src: url('/fonts/${k.name}') format('woff2'); }`
  );
}
console.error(`saved ${kept.length} files`);
