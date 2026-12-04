// Export of a report or closure sheet: a standalone HTML document that Word
// opens (.doc) and prints on A4, and CSV for the data tables. Colours and the
// font come from the design tokens passed in, never written here.
const escape = v =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

export function exportCss(t) {
  return [
    `body{font-family:${t.fontFamily};color:${t.colorText};font-size:11pt;line-height:1.7;margin:24pt}`,
    `h1{font-size:18pt;text-align:center;margin:0 0 4pt}`,
    `.subtitle{text-align:center;color:${t.colorTextSecondary};margin:0 0 12pt}`,
    `h2{font-size:13pt;margin:16pt 0 6pt;color:${t.colorPrimary}}`,
    `table{border-collapse:collapse;width:100%;margin:6pt 0}`,
    `th,td{border:1px solid ${t.colorBorder};padding:4pt 6pt;text-align:left;vertical-align:top}`,
    `th{background:${t.colorPrimaryBg}}`,
    `.meta td:first-child{width:22%;color:${t.colorTextSecondary}}`,
    `.notes{color:${t.colorTextSecondary};font-size:9.5pt;border-top:1px solid ${t.colorBorder};margin-top:16pt}`,
  ].join('\n');
}

const tableHtml = ({head, rows}) =>
  `<table><thead><tr>${head.map(h => `<th>${escape(h)}</th>`).join('')}</tr></thead><tbody>${rows
    .map(r => `<tr>${r.map(c => `<td>${escape(c)}</td>`).join('')}</tr>`)
    .join('')}</tbody></table>`;

const metaHtml = meta =>
  `<table class="meta"><tbody>${meta
    .map(([k, v]) => `<tr><td>${escape(k)}</td><td>${escape(v)}</td></tr>`)
    .join('')}</tbody></table>`;

function sectionHtml(s) {
  const parts = [`<h2>${escape(s.heading)}</h2>`];
  for (const p of s.paragraphs || []) parts.push(`<p>${escape(p)}</p>`);
  if (s.table) parts.push(tableHtml(s.table));
  if (s.bullets) parts.push(`<ol>${s.bullets.map(b => `<li>${escape(b)}</li>`).join('')}</ol>`);
  return parts.join('');
}

const page = (title, css, body) =>
  `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>${escape(title)}</title>` +
  `<style>${css}</style></head><body>${body}</body></html>`;

export function reportToHtml(report, theme) {
  const body = [
    `<h1>${escape(report.title)}</h1>`,
    `<p class="subtitle">${escape(report.subtitle)}</p>`,
    metaHtml(report.meta),
    ...report.sections.map(sectionHtml),
    `<div class="notes">${report.notes.map(n => `<p>${escape(n)}</p>`).join('')}</div>`,
  ].join('');
  return page(`${report.title} · ${report.subtitle}`, exportCss(theme), body);
}

export function sheetToHtml(sheet, theme) {
  const body = [
    `<h1>${escape(sheet.title)}</h1>`,
    `<p class="subtitle">编号 ${escape(sheet.no)}</p>`,
    metaHtml(sheet.fields),
    '<h2>办理过程</h2>',
    tableHtml({head: ['时间', '经过'], rows: sheet.process.map(p => [p.time.replace('T', ' ').slice(0, 16), p.text])}),
    `<h2>销号结论</h2><p>${escape(sheet.conclusion)}</p>`,
    '<p>复核单位（盖章）：　　　　　　　　日期：</p>',
    '<div class="notes"><p>演示数据，由平台按工单记录自动生成。</p></div>',
  ].join('');
  return page(`${sheet.title} ${sheet.no}`, exportCss(theme), body);
}

// CSV with a BOM so spreadsheet software reads the Chinese text correctly.
const csvCell = v => {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export const toCsv = (head, rows) => '﻿' + [head, ...rows].map(r => r.map(csvCell).join(',')).join('\r\n');

export function reportTablesCsv(report) {
  const blocks = report.sections
    .filter(s => s.table)
    .map(s => [[s.heading], s.table.head, ...s.table.rows].map(r => r.map(csvCell).join(',')).join('\r\n'));
  return '﻿' + blocks.join('\r\n\r\n');
}
