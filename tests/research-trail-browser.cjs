// Upload a real PDF through the reader. Live mode also checks the public index.
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright-core');
const url=process.argv[2];
const file=process.argv[3]||path.resolve(__dirname,'../dist/media/2007.08902.pdf');
const live=process.env.READER_TRAIL_LIVE==='1',mobile=process.env.READER_TRAIL_MOBILE==='1';
const chinese=process.env.READER_TRAIL_ZH==='1';
const mapButton='.st-views [data-view="map"]',toggle='.mm-trail-toggle',pane='.research-trail';

(async()=>{
  const browser=await chromium.launch({channel:process.platform==='win32'?'msedge':'chromium'});
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1600,height:950}});
  const errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  const origin=/^https:\/\/(?:api\.openalex\.org|www\.ebi\.ac\.uk\/europepmc)\//;
  page.on('request',r=>{if(origin.test(r.url()))requests.push(r.url())});
  let fail=true;
  if(!live)await page.route(origin,async route=>{
    if(fail)return route.abort('failed');
    const u=new URL(route.request().url());
    const id='https://openalex.org/W4287714414';
    const record={id,title:'Attraction-Repulsion Spectrum in Neighbor Embeddings',doi:'https://doi.org/10.48550/arxiv.2007.08902'};
    const out=u.searchParams.has('filter')?{meta:{count:2},results:[
      {...record,id:'https://openalex.org/W101',title:'An article citing the selected paper',referenced_works:[id]},
      {...record,id:'https://openalex.org/W102',title:'An article about a similar subject',referenced_works:[]}
    ]}:u.searchParams.has('search')?{results:[record]}:record;
    await route.fulfill({json:out});
  });
  async function mapAgain(){
    if(mobile)await page.locator(mapButton).click();
    await page.locator(pane).waitFor();
  }
  async function verifySource(button){
    const n=(await button.innerText()).match(/p\.(\d+)/)[1];
    await button.click();
    await page.locator('.compare-sheet img[alt="PDF · p.'+n+'"]:visible').waitFor({timeout:25000});
    await page.waitForFunction(p=>[...document.querySelectorAll('.compare-status')].some(s=>
      s.getBoundingClientRect().width&&/Matching source line|已标出匹配的原文行/.test(s.textContent))&&
      document.querySelector('.compare-sheet img[alt="PDF · p.'+p+'"]')&&document.querySelector('.compare-mark'),n);
    await mapAgain();
    return Number(n);
  }
  try{
    const opened=new URL(url);opened.searchParams.set('lang',chinese?'zh':'en');
    await page.goto(opened.href,{waitUntil:'domcontentloaded'});
    await page.addLocatorHandler(page.locator('.gd-skip:visible'),b=>b.click());
    await page.locator('input[id$="-main"]').first().setInputFiles(file);
    await page.locator('.lens-cell[data-figure]').first().click({timeout:120000});
    await page.locator(mapButton).click();
    await page.locator(toggle).click();
    await page.locator(pane+' [data-trail=citing]').waitFor();
    // A first-use figure tour scheduled before switching views must not cover the trail.
    await page.evaluate(async()=>{
      const key='reading-desk.guide.v1',saved=localStorage.getItem(key);
      try{
        localStorage.removeItem(key);ReadingGuide.auto('read');
        await new Promise(resolve=>setTimeout(resolve,1550));
        if(document.querySelector('.gd-layer:not(.gd-out)'))throw Error('Figure tour opened over the research trail');
      }finally{if(saved!==null)localStorage.setItem(key,saved);}
    });
    if(process.env.READER_TRAIL_SCREENSHOT)await page.screenshot({path:process.env.READER_TRAIL_SCREENSHOT});
    const originText=page.locator('.trail-origin');
    if(await originText.count()){
      await originText.locator('summary').click();
      assert.ok((await originText.locator('blockquote').first().innerText()).length>8);
      await originText.locator('summary').click();
    }
    const jumps=page.locator('.trail-nav [data-jump]');
    assert.ok(await jumps.count()>=3);
    for(const key of ['citing','prior']){
      await page.locator('.trail-nav [data-jump='+key+']').click();
      const visible=await page.locator('[data-trail='+key+'] h3').evaluate(el=>{
        const {top,bottom}=el.getBoundingClientRect(),box=el.closest('.research-trail').getBoundingClientRect();
        return top>=box.top-1&&bottom<=box.bottom+1;
      });
      assert(visible,'Section heading obscured after navigation to '+key);
    }
    assert.equal(requests.length,0,'Navigation alone must not send lookup requests');
    const prior=page.locator('[data-trail=prior] .trail-passage').first();
    assert(await prior.count(),'Expected prior work in '+path.basename(file));
    const priorPage=await verifySource(prior.locator('.trail-actions button').first());
    const refs=page.locator('[data-trail=prior] .trail-references').first();
    await refs.locator('summary').click();
    const referencePage=await verifySource(refs.locator('button').first());
    const fig=page.locator('[data-trail=contribution] .trail-actions').filter({has:page.locator('button').filter({hasText:/Open figure|打开图/})}).first();
    const passagePage=await verifySource(fig.locator('button').filter({hasText:/p\./}).first());
    const figButton=fig.locator('button').first(),figName=await figButton.innerText();
    await figButton.click();
    assert.match(await page.locator('.lens-cell[aria-current=true]').first().getAttribute('data-figure'),new RegExp('^F:'+figName.match(/\d+/)[0]+'@'));
    await mapAgain();
    assert.equal(requests.length,0,'Local reading sent a citation request before the reader asked');
    const later=page.locator('[data-trail=citing]'),lookup=later.locator(':scope > button');
    await lookup.click();
    if(!live){
      await later.getByRole('button',{name:/Retry lookup|重试查询/}).waitFor();
      assert.equal(await prior.locator('.trail-actions button').first().isEnabled(),true);
      fail=false;await lookup.click();
    }
    await page.waitForFunction(()=>document.querySelector('.trail-status')?.textContent&&
      !document.querySelector('[data-trail=citing]').hasAttribute('aria-busy'),{},{timeout:70000});
    const result=await later.locator('.trail-status').innerText();
    if(!live){
      assert.equal(await later.locator('li').count(),1);
      assert.match(await later.locator('li').innerText(),/An article citing the selected paper/);
    }else{
      assert(await later.locator('.trail-choices a').count(),'Index did not identify the uploaded work: '+result);
      assert(!/unavailable|暂时无法访问/i.test(result),result);
    }
    const records=await later.locator('li').count();
    assert.equal(await page.locator('.research-trail').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
    await page.locator(toggle).click();
    await page.locator('.mm-view:visible').waitFor();
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({file:path.basename(file),mobile,chinese,priorPage,referencePage,passagePage,figName,index:result,records}));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
