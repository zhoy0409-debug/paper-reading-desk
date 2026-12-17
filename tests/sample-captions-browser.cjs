// The bundled sample paper prints a justified caption with a stretched space after its title,
// and breaks the name ForceAtlas2 across two lines. Both must be read as printed.
const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require('playwright-core');

async function check(page, url) {
  await page.addInitScript(()=>localStorage.setItem('reading-desk.guide.v1','{"read":1,"home":1,"hint-panel":1}'));
  const entry = new URL(url); entry.searchParams.set('lang','en');
  await page.goto(entry.href);
  await page.locator('input[id$="-main"]').setInputFiles(path.resolve(__dirname, '../dist/media/2007.08902.pdf'));
  const cell = n => page.locator('.lens-cell[data-figure^="F:'+n+'@"]').first();
  await cell(12).waitFor({timeout:120000});
  const title = async n => (await cell(n).innerText()).replace(/\s+/g,' ').trim();
  // Words split at a line end are joined once the whole paper has been read.
  const settled = async (n, expected) => {
    for (let attempt = 0; attempt < 120 && await title(n) !== expected; attempt++) await page.waitForTimeout(500);
    assert.equal(await title(n), expected);
  };
  await settled(4, 'Fig. 4 The effect of edge repulsion in ForceAtlas2');
  await settled(11, 'Fig. 11 Barnes–Hut UMAP without negative sampling');
  await cell(11).click();
  const caption = page.locator('blockquote').filter({hasText:'Figure 11'}).first();
  await caption.waitFor({state:'attached',timeout:30000});
  assert.match((await caption.textContent()).replace(/\s+/g,' '),
    /without negative sampling\. \(a–c\) Embeddings with γ ∈ \{0\.0001, 0\.01, 1\}\. \(d–e\) Embeddings/);
}
(async()=>{
  const browser = await chromium.launch({channel:process.env.READER_BROWSER_CHANNEL || (process.platform==='win32'?'msedge':'chromium')});
  try {
    await check(await browser.newPage({viewport:{width:1512,height:1120}}), process.argv[2]);
    console.log('PASS sample captions: same-line continuation after a stretched space, and a name joined across a line break.');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
