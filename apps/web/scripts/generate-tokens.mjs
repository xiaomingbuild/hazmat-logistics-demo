// Copied from the chem-bio-erp prototype scripts/generate-tokens.mjs; paths adapted to apps/web.
import fs from 'node:fs';
const url = new URL('../design-system/', import.meta.url);
const t = JSON.parse(fs.readFileSync(new URL('tokens.json', url), 'utf8'));
const kebab = s => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
const unit = (k, v) => (typeof v === 'number' && !['fontWeightStrong', 'lineHeight'].includes(k) ? v + 'px' : v);
const lines = [...Object.entries(t.token).filter(([k]) => k !== 'motion'), ...Object.entries(t.layout)].map(
  ([k, v]) => `  --hz-${kebab(k)}: ${unit(k, v)};`,
);
lines.push(...Object.entries(t.css || {}).map(([k, v]) => `  --hz-${k}: ${v};`));
const css = '/* GENERATED from tokens.json; npm run tokens */\n:root {\n' + lines.join('\n') + '\n}\n';
fs.writeFileSync(new URL('tokens.css', url), css);
const responsive = {
  MOBILE: t.layout.breakpointMobile,
  TABLET: t.layout.breakpoint,
  DESKTOP: t.layout.breakpointDesktop,
};
// Style sources live in src/styles/*.source.css and are joined in file-name order.
const styles = new URL('../src/styles/', url);
let source =
  "@import '../design-system/tokens.css';\n" +
  fs
    .readdirSync(styles)
    .filter(f => f.endsWith('.source.css'))
    .sort()
    .map(f => fs.readFileSync(new URL(f, styles), 'utf8'))
    .join('\n');
source = source.replace(/__HZ_(MOBILE|TABLET|DESKTOP)__/g, (_, key) => responsive[key] + 'px');
fs.writeFileSync(
  new URL('../src/style.css', url),
  '/* GENERATED from src/styles/*.source.css + tokens.json; npm run tokens */\n' + source,
);
console.log('Theme tokens and responsive stylesheet generated');
