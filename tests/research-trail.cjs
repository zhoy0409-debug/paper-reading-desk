const assert=require('node:assert/strict');
const index=require('../dist/citation-index.js');
const bibliography=require('../dist/paper-citations.js');
const order=require('../dist/pdf-reading-order.js');
const {collect}=require('../dist/research-trail.js');

const ref='1 Gray, S. C. A published description of compact optical sensors. Optical J (2018).';
const rows=['Introduction','References',ref,
  '2 Finch, J. K. Alternative calibration of optical sensors. Optical J (2021).',
  '3 Knox, G. F. A third approach to optical sensing. Optical J (2022).'].map(text=>({text,page:7}));
const citationRows=[{text:'Temperature affects optical sensing 1–2 .',page:1,printedCitations:[{prefix:'sensing',number:'1–2'}]},...rows];
const book=bibliography.build(citationRows);
assert.equal(book.entries.length,3);
assert.equal(book.entries[0].sourceLine,ref);
const numbers=(text,page)=>book.find(text,page).map(h=>h.entry.number);
assert.deepEqual(numbers('Temperature affects optical sensing 1–2 .',1),[1,2]);
assert.deepEqual(numbers('Temperature affects optical sensing 1–2 .',4),[]);
assert.deepEqual(book.forFigure({caption:'Temperature affects optical sensing 1–2 .',captionPage:1}).map(g=>g.entry.number),[1,2]);
assert.deepEqual(numbers('The distance was 1–2 .',1),[]);
assert.deepEqual(numbers('The authors described the sensor design (1, 2).',1),[1,2]);
assert.deepEqual(numbers('The sensor is shown in Figure (1).',1),[]);
const item=(str,x,y,size,w)=>({str,transform:[size,0,0,size,x,y],width:w,height:size});
const viewport={width:600,transform:[1,0,0,-1,0,800],convertToViewportPoint:(x,y)=>[x,800-y]};
function marks(word,y,size){
  const found=[];
  order.lines([item(word,80,700,12,75),item('1',155,y,size,4),item('.',159,700,12,3)],viewport,found);
  return found.flat();
}
assert.deepEqual(marks('optical sensing',704,8),[{prefix:'sensing',number:'1'}]);
assert.deepEqual(marks('optical sensing',700,12),[]);
assert.deepEqual(marks('square meters',704,8),[]);
const quote='Earlier work described an optical sensing mechanism [1].';
const gap='Further studies are therefore required to explain the optical changes [3].';
const earlier='We previously described a calibration for optical fibers [2].';
const test=collect({passages:[quote,gap,earlier,'We use the term optical sensing for this measurement [1].','It changes the response at longer wavelengths [2].','The resolution was k \x1c n in this experiment [3].'].map(text=>({text,page:2,section:'introduction'})),citations:book,overview:[],review:false,
  figures:[{id:'F:3@6',label:'Fig. 3',page:6,captionPage:7,caption:'Figure 3. Signals measured under different illumination.'}]});
assert.equal(test.prior[0].refs[0].number,1);
assert.deepEqual(test.prior.map(n=>n.text),[quote,earlier]);
assert.deepEqual(test.gaps.map(n=>n.quote),[gap]);
assert.equal(test.figures[0].page,7);
assert.equal(test.figures[0].kind,'caption');
const target={title:'Optical response to patterned light',identifier:'doi:10.1234/study.9'};
const work={id:'https://openalex.org/W123',title:target.title,doi:'https://doi.org/10.1234/study.9',publication_year:2020};
(async()=>{
  const [verified]=await index.resolve(target,async()=>work);
  assert.equal(verified.id,'W123');
  const missing=await index.resolve(target,async url=>url.host==='api.openalex.org'?{...work,title:'Optical responses in a different system'}:{resultList:{result:[]}});
  assert.deepEqual(missing,[]);
  const ambiguous=await index.resolve({title:target.title},async()=>({results:[work,{...work,id:'https://openalex.org/W124',doi:'https://doi.org/10.1234/preprint'}]}));
  assert.equal(ambiguous.length,2);
  const fail=()=>Promise.reject(Error('network interrupted'));
  await assert.rejects(()=>index.resolve(target,fail));
  const fallback=await index.resolve(target,async u=>{
    if(u.host==='api.openalex.org')throw Error('network interrupted');
    return {resultList:{result:[{source:'MED',id:'12345678',doi:'10.1234/study.9',title:target.title}]}};
  });
  assert.equal(fallback[0].id,'MED/12345678');
  const result=await index.citing(verified,1,async u=>{
    assert.equal(u.searchParams.get('filter'),'cites:W123');
    const actual={...work,id:'https://openalex.org/W200',title:'A citing paper',referenced_works:[work.id]};
    return {meta:{count:2},results:[actual,{...actual,id:'https://openalex.org/W201',title:'A similar paper',referenced_works:['https://openalex.org/W124']}]};
  });
  assert.deepEqual(result.records.map(p=>p.title),['A citing paper']);
  const recovered=await index.citing(verified,1,async url=>{
    if(url.host==='api.openalex.org')throw Error('index interrupted');
    if(url.pathname.endsWith('/search'))return {resultList:{result:[{source:'MED',id:'12345',doi:verified.doi,title:verified.title}]}};
    assert(url.pathname.endsWith('/MED/12345/citations'));
    return {hitCount:1,citationList:{citation:[{source:'MED',id:'20000',title:'Verified citing article'}]}};
  });
  assert.equal(recovered.work.provider,'Europe PMC');
  assert.equal(recovered.records[0].id,'MED/20000');
  assert.deepEqual(await index.citing(fallback[0],1,async()=>({hitCount:0})),{total:0,records:[],hasMore:false});
  await assert.rejects(()=>index.citing(verified,1,async()=>({})));
  console.log('PASS research trail passages, printed citations, edition identity, incoming edges and index recovery.');
})().catch(e=>{console.error(e);process.exitCode=1});
