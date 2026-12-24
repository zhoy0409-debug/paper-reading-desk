// A generated paper goes through the same file input as a reader's upload.
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright-core');
const base=process.argv[2];
const line=(x,y,s)=>`BT /R 10 Tf ${x} ${y} Td (${s}) Tj ET`;
const left=['Left A. Light reached the prism.','Left B. The beam changed direction.','Left C. The screen recorded its position.'];
const right=['Right A. The pressure was recorded.','Right B. The gauge stayed level.','Right C. The reading was repeated.'];

function paper(metadataTitle='Gauge response at 3Ã— magnification',coverOnly=false,heading=[]){
  const pages=[[line(45,754,'Gauge response at 3\\327 magnification'),line(45,735,'1. Introduction'),
    line(440,765,'References'),line(45,710,'Two instruments were compared.')]];
  for(const interleaved of [true,false]){
    const column=(col,i)=>line(col?328:48,712-18*i,(col?right:left)[i]);
    pages.push(interleaved?left.flatMap((_,i)=>[column(0,i),column(1,i)]):
      [...left.map((_,i)=>column(0,i)),...right.map((_,i)=>column(1,i))]);
  }
  const filler=[];
  for(let n=4;n<=81;n++){
    const page=[];
    for(let i=0;i<30;i++){
      const text=`Observation ${n}-${i}. Both instruments recorded the direction and intensity of the light beam.`;
      filler.push(text);page.push(line(42,735-19*i,text));
    }
    pages.push(page);
  }
  pages.push([line(45,735,'2. Calibration'),line(45,706,'The first gauge recorded a shift in Figure 1.'),
    'q 2 w 45 490 220 120 re S Q',line(45,470,'Figure 1. First gauge reading.')]);
  pages.push([line(45,735,'4. Sensor recovery'),line(45,706,'Figure 2 shows the response of the second gauge after calibration.'),
    'q 2 w 45 490 220 120 re S Q',line(45,470,'Figure 2. Second gauge reading.'),
    line(45,425,'5. Measurement precision'),line(45,400,'Both meters recorded the same shift.')]);
  if(coverOnly)pages.splice(1);
  if(heading.length)pages[0]=[...heading,line(45,602,'1. Introduction'),line(45,574,'Two instruments were compared.')];
  const objects=['<< /Type /Catalog /Pages 2 0 R >>','','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'];
  const kids=[];
  for(const page of pages){
    const n=objects.length+1,s=page.join('\n');
    kids.push(n+' 0 R');
    objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 780] /Resources << /Font << /R 3 0 R >> >> /Contents '+(n+1)+' 0 R >>',
      '<< /Length '+s.length+' >>\nstream\n'+s+'\nendstream');
  }
  objects[1]='<< /Type /Pages /Kids ['+kids.join(' ')+'] /Count '+pages.length+' >>';
  const titleHex=Array.from(metadataTitle,c=>c.charCodeAt(0).toString(16).padStart(4,'0')).join('');
  const info=objects.push('<< /Title <FEFF'+titleHex+'> >>');
  let pdf='%PDF-1.4\n';const offsets=[];
  for(const [i,obj] of objects.entries()){offsets.push(pdf.length);pdf+=(i+1)+' 0 obj\n'+obj+'\nendobj\n'}
  const xref=pdf.length;
  pdf+='xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n'+offsets.map(v=>String(v).padStart(10,'0')+' 00000 n \n').join('')+
    'trailer\n<< /Size '+(objects.length+1)+' /Root 1 0 R /Info '+info+' 0 R >>\nstartxref\n'+xref+'\n%%EOF';
  return {file:{name:'gauges.pdf',mimeType:'application/pdf',buffer:Buffer.from(pdf)},filler};
}

(async()=>{
  const browser=process.env.READER_BROWSER==='webkit'?await webkit.launch():
    await chromium.launch({channel:process.env.READER_BROWSER_CHANNEL||(process.platform==='win32'?'msedge':'chromium')});
  try{
    const page=await browser.newPage();
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(new URL('?lang=en',base).href);
    await page.addLocatorHandler(page.locator('.gd-skip:visible'),b=>b.click());
    await page.evaluate(()=>{
      const create=HistogramReader.create;
      HistogramReader.create=(...args)=>(window.figureReader=create(...args));
      const api=PaperReadingEvidence;
      window.PaperReadingEvidence={...api,enrich(item,paper,session){
        const result=api.enrich(item,paper,session);
        const {rows,cap}=item.model;
        window.uploadedSession=session;
        window.indexResult={rows:rows.map(r=>[r.page,r.text]),cap,title:session.documentTitle,
          headings:PaperOutline.headings(rows).map(h=>h.number),
          body:paper.figures.map(f=>[f.matchKey,f.page,f.captionPage,f.authorPassages])};
        return result;
      }};
    });
    const {file,filler}=paper();
    await page.locator('input[id$="-main"]').first().setInputFiles(file);
    await page.waitForFunction(()=>window.indexResult,null,{timeout:90000});
    const result=await page.evaluate(()=>indexResult);
    assert.equal(result.title,'Gauge response at 3× magnification');
    assert.equal(result.cap,false);
    for(const n of [2,3])assert.deepEqual(result.rows.filter(([p])=>p===n).map(([,s])=>s),[...left,...right]);
    assert.deepEqual(result.rows.filter(([p])=>p>=4&&p<=81).map(([,s])=>s),filler);
    assert.deepEqual(result.headings,['1','2','4','5']);
    assert.deepEqual(result.body.map(r=>r.slice(0,3)),[['F:1',82,82],['F:2',83,83]]);
    assert(result.body[1][3].some(h=>h.page===83&&h.text==='Figure 2 shows the response of the second gauge after calibration.'));
    await page.locator('.lens-cell[data-figure^="F:2@"]').first().click();
    await page.locator('.st-explain').first().click();
    await page.waitForFunction(()=>document.querySelector('.frw-plate img')?.naturalWidth>0);
    assert.match(await page.locator('.frw-notes').first().innerText(),/Second gauge reading/i);
    const crops=await page.evaluate(async()=>{
      const region={x:.06,y:.18,width:.42,height:.23};
      let selected;
      const requests=Array.from({length:12},(_,i)=>{
        selected=i;
        return uploadedSession.renderRegion(83,region,{isCurrent:()=>selected===i});
      });
      const images=await Promise.all(requests);
      return images.map(img=>img?{page:img.page,valid:img.blob.size>0}:null);
    });
    assert.deepEqual(crops,[...Array(11).fill(null),{page:83,valid:true}]);
    // Pause a real OCR request between canvas encoding and its worker message.
    // Replacing the paper must settle the old job without publishing stale labels.
    await page.evaluate(()=>{
      const canvas=document.createElement('canvas');
      canvas.getContext('2d').fillText('Gauge',10,20);
      const encode=canvas.toBlob.bind(canvas);
      canvas.toBlob=(...args)=>{window.resumeEncoding=()=>encode(...args)};
      figureReader.panelLabels(83,{x:0,y:0,width:1,height:1},()=>true,
        {canvas,onLabels:()=>{window.staleLabels=true}}).then(labels=>{window.oldLabelCount=labels.length});
    });
    await page.waitForFunction(()=>!!window.resumeEncoding);
    const unconfirmed='A different sample at 3Ã— magnification';
    await page.evaluate(()=>{window.indexResult=null;});
    await page.locator('input[id$="-main"]').first().setInputFiles(paper(unconfirmed,true).file);
    await page.waitForFunction(()=>window.indexResult,null,{timeout:30000});
    assert.equal(await page.evaluate(()=>indexResult.title),unconfirmed);
    await page.evaluate(()=>resumeEncoding());
    // Neither a publisher's article category nor a production filename
    // should obscure the printed heading. A symbol can enlarge line two.
    const titleLines=['BT /R 16 Tf 45 695 Td (A new design for the) Tj ET',
      'BT /R 16.7 Tf 45 676 Td (Measurement of Light Intensity) Tj ET'];
    for(const metadata of ['Research article, J Instrument Design','sample052.dvi','']){
      await page.evaluate(()=>{window.indexResult=null;});
      await page.locator('input[id$="-main"]').first().setInputFiles(paper(metadata,true,titleLines).file);
      await page.waitForFunction(()=>window.indexResult,null,{timeout:30000});
      assert.equal(await page.evaluate(()=>indexResult.title),'A new design for the Measurement of Light Intensity');
    }
    assert.deepEqual(errors,[]);
    await page.waitForFunction(()=>window.oldLabelCount!==undefined);
    assert.deepEqual(await page.evaluate(()=>[oldLabelCount,!!window.staleLabels]),[0,false]);
    assert.deepEqual(errors,[]);
    console.log('83 PDF pages, 2340 consecutive observations, both column encodings, skipped numbering and a linked final figure passed.');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
