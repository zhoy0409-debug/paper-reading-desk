// Audit the normal upload and reading workflow against independent publisher references.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {chromium} = require('playwright-core');
const manifest = require('./fixtures/journal-layouts.json');

const [base, directory, reportFile, ...options] = process.argv.slice(2);
if (!base || !directory || !reportFile) throw Error('Usage: node journal-corpus.cjs READER_URL PDF_DIRECTORY RESULT.json [--strict] [PDF_ID ...]');
const ids = options.filter(arg => arg !== '--strict');
if (ids.some(id => !manifest.papers.some(p => p.id === id))) throw Error('Unknown corpus ID');
const papers = manifest.papers.filter(p => !ids.length || ids.includes(p.id));
const norm = s => String(s || '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

function headingMatches(title, prefixes) {
  const text = norm(title);
  return prefixes.some(prefix => text.startsWith(prefix) ||
    (text.length >= 8 && prefix.startsWith(text) && /[.:：。]$/.test(title.trim())));
}

function covers(estimated, truth) {
  if (!estimated) return false;
  const {x, y, width, height} = estimated;
  const [left, top, w, h] = truth;
  const commonWidth = Math.max(0, Math.min(x + width, left + w) - Math.max(x, left));
  const commonHeight = Math.max(0, Math.min(y + height, top + h) - Math.max(y, top));
  const shared = commonWidth * commonHeight;
  return shared >= .88 * w * h && shared >= .49 * width * height;
}

async function audit(browser, ref) {
  const file = path.resolve(directory, ref.id + '.pdf');
  if (createHash('sha256').update(fs.readFileSync(file)).digest('hex') !== ref.sha256) throw Error('PDF fingerprint mismatch');
  const context = await browser.newContext({serviceWorkers:'block'});
  try {
    const origin=new URL(base).origin;
    await context.route(/^https?:/,route=>{
      const req=route.request();
      return new URL(req.url()).origin===origin&&['GET','HEAD'].includes(req.method())?route.continue():route.abort();
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(new URL('?lang=en', base).href, {waitUntil: 'domcontentloaded'});
    await page.addLocatorHandler(page.locator('.gd-layer .gd-skip:visible'), action => action.click());
    await page.evaluate(() => {
      const read=PaperStoryDocuments.read;
      PaperStoryDocuments.read=async(file,options)=>{
        const stats={pages:0};
        const result=await read(file,{...options,onProgress(n,total){
          stats.pages=n;options.onProgress?.(n,total);
        }});
        stats.records=result.records.length;
        stats.textPages=new Set(result.records.map(r=>r.page)).size;
        stats.lastTextPage=result.records.at(-1)?.page||0;
        window.corpusText=stats;
        return result;
      };
      const api = window.PaperReadingEvidence;
      window.PaperReadingEvidence = {...api, enrich(...args) {
        const result = api.enrich(...args);
        window.corpusModel = args[1];
        window.corpusSession = args[2];
        window.corpusRows = args[0].model.rows;
        window.corpusText.indexed=corpusRows.length;
        window.corpusText.total=corpusSession.totalPages;
        window.corpusText.figurePages=corpusSession.scannedPages;
        window.corpusText.capped=args[0].model.cap;
        return result;
      }};
    });
    await page.locator('input[id$="-main"]').first().setInputFiles(file);
    await page.waitForFunction(() => window.corpusModel, null, {timeout: 100000});
    if(ref.printedTitle){
      const titles=await page.evaluate(()=>[corpusSession.documentTitle,corpusModel.title]);
      if(titles.some(title=>title!==ref.printedTitle))throw Error('Title differs from the printed version: '+titles.join(' / '));
    }
    const figures = await page.evaluate(() => corpusModel.figures.filter(f => /^F:\d+$/.test(f.matchKey)).map(f => ({
      key: f.id, label: f.label, number: f.matchKey.slice(2), page: f.page, captionPage: f.captionPage,
      title: f.title, box: f.pageBox, caption: f.caption
    })));
    const expected = new Set(ref.figures.map(f => f.n));
    const extra = figures.filter(f => !expected.has(f.number)).map(f => f.number);
    const duplicate = figures.filter((f,i) => figures.some((g,j) => j<i && g.number===f.number)).map(f => f.number);
    const checks = [];
    const bodyByFigure = await page.evaluate(async () => {
      const compact = s => String(s).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
      const pageText = new Map();
      for (const row of corpusRows) pageText.set(row.page,(pageText.get(row.page)||'')+compact(row.text));
      const evidence = {};
      for (const f of corpusModel.figures) {
        const results = [];
        for (const h of f.authorPassages || []) {
          const parts=h.parts||[h];
          const present=compact(h.text).length>12&&parts.every(part=>pageText.get(part.page)?.includes(compact(part.text)))&&
            compact(h.text)===compact(parts.map(part=>part.text).join(' '));
          const boxes=await Promise.all(parts.map(part=>corpusSession.locateExcerpt(part.page,part.locateText||part.text)));
          results.push({page:h.page,quoted:!!present,highlighted:boxes.every(Boolean),
            citesFigure:PaperLiterature.figureMentions(h.text).includes(f.matchKey)});
        }
        evidence[f.id]=results;
      }
      return evidence;
    });
    for (const target of ref.figures) {
      const actual = figures.find(f => f.number === target.n);
      const caption=norm(actual?.caption);
      const row = {number: target.n, found: !!actual, mode: actual ? (actual.box?'crop':'page') : null,
        pages: actual ? [actual.page,actual.captionPage] : null,
        heading: target.starts.length ? headingMatches(actual?.title || '', target.starts) : null,
        captionPage: target.cp ? actual?.captionPage === target.cp : null,
        captionContent: target.captionAnchors ? target.captionAnchors.slice(0,-1).every(s=>caption.includes(norm(s))) &&
          caption.endsWith(norm(target.captionAnchors.at(-1))) : null,
        imagePage: target.image ? actual?.page === target.image.page : null,
        crop: target.image ? actual?.page === target.image.page && covers(actual?.box,target.image.box) : null,
        reading: false, bodyPassages: bodyByFigure[actual?.key]||[]};
      const expectedBodyPage=manifest.bodyReferencePages?.[ref.id]?.[target.n];
      if(expectedBodyPage!==undefined)row.bodyReference=expectedBodyPage===null
        ? row.bodyPassages.length===0
        : row.bodyPassages.some(p=>p.page===expectedBodyPage&&p.quoted&&p.citesFigure&&p.highlighted);
      checks.push(row);
      if (!actual) continue;
      const tile = page.locator('.lens-cell[data-figure="'+actual.key+'"]').first();
      await tile.click({timeout:8000});
      await page.locator('.st-explain').first().click({timeout:8000});
      await page.waitForFunction(({key,label}) => {
        const image = document.querySelector('.frw-plate img');
        return document.querySelector('.lens-cell[aria-current=true]')?.dataset.figure===key &&
          image?.naturalWidth>0 && image.alt.startsWith(label+' ·');
      }, actual, {timeout:30000}).catch(async cause=>{
        const shown=await page.evaluate(()=>({
          selected:document.querySelector('.lens-cell[aria-current=true]')?.dataset.figure,
          image:document.querySelector('.frw-plate img')?.alt,
          width:document.querySelector('.frw-plate img')?.naturalWidth
        }));
        throw new Error('Expected the artwork for '+actual.key+'; observed '+JSON.stringify(shown),{cause});
      });
      const notes = await page.locator('.frw-notes').first().innerText();
      // Check *visible* evidence after the button press. Prefer the independent
      // publisher text; also record when the UI correctly shows its own source.
      const shown = norm(notes);
      row.reading = target.starts.some(s => shown.includes(s));
      row.opened = shown.includes(norm(actual.caption).slice(0,26)) || shown.includes(norm(actual.title).slice(0,26));
      if (!row.reading && process.env.CORPUS_TRACE) console.log(ref.id,target.n,notes.slice(0,650));
      if (target.panelLetters) {
        const click=manifest.clickChecks?.[ref.doi]?.find(sample=>sample.figure===target.n);
        const note=page.locator('.rq-paper-notes .rq-source-note').first();
        await note.locator('summary').click();
        row.sourceLinks=[];
        for(const expectedPage of [target.cp,row.bodyPassages[0]?.page].filter(Boolean)){
          const quote=note.locator('blockquote');
          const quotedPage=Number(await quote.getAttribute('data-page'));
          await note.getByRole('button',{name:'Locate in PDF'}).click();
          await page.locator('.compare-sheet img[alt="PDF · p.'+quotedPage+'"]:visible').waitFor();
          row.sourceLinks.push(quotedPage===expectedPage&&await page.locator('.compare-mark:visible').count()>0&&
            await page.locator('.compare-status:visible').innerText()==='Matching source line');
          await page.locator('.rq-source-back:visible').click();
          const next=note.getByRole('button',{name:'Next passage'});
          if(await next.isEnabled())await next.click();
        }
        const tabs=page.locator('.st-dock .frw-panel-tab');
        const labels=await tabs.evaluateAll(items=>items.map(b=>b.dataset.panel.toUpperCase()).join(''));
        row.panels=labels===target.panelLetters;
        if (row.panels) {
          row.panelQuotes={checked:0,missing:[]};
          for (const letter of target.panelLetters) {
            await tabs.filter({hasText:new RegExp('^'+letter+'$')}).click();
            const focus=page.locator('.rq-focus:visible');
            await focus.locator('.rq-sheet canvas:visible').first().waitFor();
            const title=await focus.locator('.rq-focus-bar').innerText();
            if (!new RegExp('(?:·|panel)\\s*'+letter+'\\b','i').test(title)) row.panels=false;
            const hits=focus.locator('.rq-hits');
            const badge=hits.getByRole('button',{name:'Panel '+letter,exact:true}).first();
            if(await badge.count()){
              await badge.focus();
              await badge.press('Enter');
              const text=await focus.locator('.rq-callout:visible p').first().innerText();
              if(text.length>14&&norm(actual.caption).includes(norm(text)))row.panelQuotes.checked++;
              else row.panelQuotes.missing.push(letter);
            }else row.panelQuotes.missing.push(letter);
            if(click?.panel===letter){
              await focus.locator('[data-state=ready], [data-state=empty]').first().waitFor({timeout:70000});
              const button=hits.getByRole('button',{name:new RegExp(click.label,'i')}).first();
              await button.click();
              const card=focus.locator('.rq-callout:visible');
              const text=await card.locator('p').first().innerText();
              row.element=click.mentions.every(term=>norm(text).includes(norm(term)))&&
                (await card.innerText()).includes('Source · p.'+target.cp);
            }
          }
          await page.locator('.st-dock .frw-panel-tab[data-panel=""]').click();
        }
      }
    }
    const textIndex=await page.evaluate(sample=>{
      if(!sample)return corpusText;
      const compact=s=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
      const text=compact(corpusRows.filter(r=>r.page===sample.page).map(r=>r.text).join(' '));
      const offsets=[...sample.left,...sample.right].map(anchor=>text.indexOf(compact(anchor)));
      return {...corpusText,columnOrder:offsets.every((offset,i)=>offset>=0&&(!i||offset>offsets[i-1]))};
    },manifest.columnSamples?.[ref.id]);
    return {id:ref.id, journal:ref.journal, subset:ref.subset, textIndex, extra, duplicate, errors, checks};
  } finally { await context.close(); }
}

(async () => {
  const browser = await chromium.launch({channel:process.env.READER_BROWSER_CHANNEL || (process.platform==='win32'?'msedge':'chromium')});
  const results = [];
  const pending = [...papers];
  async function run() {
    while (pending.length) {
      const ref = pending.shift();
      try {results.push(await audit(browser,ref));}
      catch (e) {results.push({id:ref.id,error:String(e)});}
      console.log(ref.id, results.find(r => r.id===ref.id).error || 'checked');
    }
  }
  try {await Promise.all([run(),run()]);} finally {await browser.close();}
  results.sort((a,b) => a.id.localeCompare(b.id));
  const counts = {};
  for (const key of ['found','heading','captionPage','captionContent','imagePage','crop','reading','panels','bodyReference']) {
    const values = results.flatMap(r => r.checks || []).map(c => c[key]).filter(x => typeof x==='boolean');
    counts[key] = [values.filter(Boolean).length,values.length];
  }
  const total = key => results.reduce((n,r) => n+(r[key]?.length || 0),0);
  const focus=results.flatMap(r=>r.checks||[]).filter(c=>c.panelQuotes);
  const elements=focus.filter(c=>typeof c.element==='boolean');
  const links=focus.flatMap(c=>c.sourceLinks);
  const passages=results.flatMap(r=>(r.checks||[]).flatMap(c=>c.bodyPassages));
  const summary = {papers:results.length, numbered:counts, extra:total('extra'), duplicates:total('duplicate'), pageErrors:total('errors'),
    panelQuotes:focus.reduce((n,c)=>n+c.panelQuotes.checked,0),missingPanelQuotes:focus.flatMap(c=>c.panelQuotes.missing).length,
    elements:[elements.filter(c=>c.element).length,elements.length],sourceLinks:[links.filter(Boolean).length,links.length],
    body:{figures:results.flatMap(r=>r.checks||[]).filter(c=>c.bodyPassages.length).length, passages:passages.length,
      quoted:passages.filter(p=>p.quoted).length, cited:passages.filter(p=>p.citesFigure).length, highlighted:passages.filter(p=>p.highlighted).length}};
  fs.writeFileSync(reportFile, JSON.stringify({summary,results},null,2)+'\n');
  console.log(summary);
  if (results.some(r => r.error || r.errors?.length || r.textIndex?.pages!==r.textIndex?.total || r.textIndex?.capped || r.textIndex?.columnOrder===false) ||
    options.includes('--strict') && (summary.extra || summary.duplicates || Object.values(counts).some(([a,b]) => a!==b) ||
      summary.missingPanelQuotes||summary.elements[0]!==summary.elements[1]||summary.sourceLinks[0]!==summary.sourceLinks[1]||
      passages.some(p=>!p.quoted||!p.citesFigure||!p.highlighted))) process.exitCode=1;
})().catch(e => {console.error(e);process.exitCode=1;});
