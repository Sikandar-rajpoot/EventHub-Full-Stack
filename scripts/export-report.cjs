const fs = require('node:fs/promises');
const path = require('node:path');

async function run() {
  const directory = path.resolve(__dirname, '..');
  const tools = path.join(directory, '.submission-verification', 'node_modules');
  const { marked } = require(path.join(tools, 'marked'));
  const { chromium } = require(path.join(tools, 'playwright-core'));
  const source = await fs.readFile(path.join(directory, 'docs', 'REPORT.md'), 'utf8');
  const [cover, body] = source.split(/\r?\n---\r?\n/, 2);
  const words = value => (value.replace(/\]\([^)]*\)/g, ']').match(/[\p{L}\p{N}]+(?:['’.-][\p{L}\p{N}]+)*/gu) ?? []).length;
  const total = words(source);
  if (total > 2000) throw new Error(`Report exceeds 2,000 words including cover and references (${total}).`);
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  try {
    const page = await browser.newPage();
    await page.setContent(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>EventHub – LHPK6019</title>
    <style>
      @page { size: A4; margin: 16mm 18mm 18mm; }
      body { color: #101b2c; font: 10.5pt/1.42 "Segoe UI", Arial, sans-serif; margin: 0; }
      h1 { color: #112b49; font-size: 28pt; line-height: 1.15; }
      h2 { color: #112b49; margin: 20px 0 7px; font-size: 16pt; break-after: avoid; }
      p { margin: 0 0 11px; orphans: 2; widows: 2; }
      table { width: 100%; border-collapse: collapse; margin: 12px 0 17px; break-inside: avoid; }
      th, td { text-align: left; vertical-align: top; border: 1px solid #bbc8d4; padding: 7px 9px; }
      th { background: #e6eff6; color: #112b49; }
      td { overflow-wrap: anywhere; }
      a { color: #204f70; }
      pre { color: #0e3449; background: #edf5f8; border-left: 4px solid #247b78; padding: 12px; white-space: pre-wrap; break-inside: avoid; }
      pre code { font: 9.5pt/1.45 Consolas, monospace; }
      .cover { padding-top: 35mm; break-after: page; border-top: 6px solid #247b78; }
      .cover p { color: #3c5974; font-size: 14pt; margin: 18px 0 24px; }
      .cover h1 { max-width: 520px; margin-top: 0; }
      li { margin-bottom: 5px; }
    </style></head><body><section class="cover">${marked.parse(cover)}</section>
    <main>${marked.parse(body)}</main></body></html>`);
    const output = path.join(directory, 'docs', 'EventHub-LHPK6019-Report.pdf');
    const pdf = await page.pdf({
      path: output, format: 'A4', printBackground: true, preferCSSPageSize: true, displayHeaderFooter: true,
      headerTemplate: '<span></span>',
      footerTemplate: '<div style="padding: 0 18mm; width: 100%; font: 9px Arial; color: #465c70; text-align: right;">LHPK6019 · <span class="pageNumber"></span> / <span class="totalPages"></span></div>'
    });
    const pages = Buffer.from(pdf).toString('latin1').match(/\/Type \/Page\b/g)?.length ?? 0;
    if (pages < 2) throw new Error('Expected a cover and multiple report pages.');
    console.log(`Exported ${pages} PDF pages, ${total} words including cover and references.`);
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
