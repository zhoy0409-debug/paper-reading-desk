const assert=require('node:assert/strict');
const index=require('../dist/citation-index.js');
const bibliography=require('../dist/paper-citations.js');
const order=require('../dist/pdf-reading-order.js');
const {collect}=require('../dist/research-trail.js');
globalThis.PaperOutline=require('../dist/paper-outline.js');
const map=require('../dist/reading-map-data.js');
{
  const summary='Collectively, the analyses suggest that both methods underestimate the magnitude of change.';
  const past={text:'We reported a method to measure the magnitude of change.',page:3,section:'introduction'};
  const input={passages:[past],overview:[],figures:[]};
  assert.equal(collect(input).core,null);
  input.passages.push({text:summary,page:2,section:'abstract'});
  assert.equal(collect(input).core.quote,summary);
}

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

const unassessed='Although several studies report useful measurements, there has been no comprehensive assessment of optical drift. [2–3]';
const previous='Earlier work suggests that fiber geometry affects optical readings. [1]';
const crossSentence=collect({passages:[
  'For this purpose, this study uses widely used calibration methods [1].',
  'Implementation This paper describes a package for analyzing optical measurements [2].',
  'Optical J. 2021; 41(2):e202132 Original Article Gray et al. Introduction Light levels vary [1].',
  previous+' We selected a calibration procedure based on these observations.',
  unassessed+' We conducted this analysis to evaluate drift in optical instruments.'
].map(text=>({text,page:2,section:'introduction'})),citations:book,overview:[],figures:[]});
assert.deepEqual(crossSentence.prior.map(p=>p.quote),[previous]);
assert.deepEqual(crossSentence.prior[0].refs.map(r=>r.number),[1]);
assert.deepEqual(crossSentence.gaps.map(p=>p.quote),[unassessed]);
assert.deepEqual(crossSentence.gaps[0].refs.map(r=>r.number),[2,3]);

function read(title,source,review=false){
  const rows=source.map(s=>typeof s==='string'?{text:s,page:1}:s);
  const passages=map.sentences(rows);
  const tree=map.local({rows,title,passages,figures:[],sections:[],review});
  const data=collect({passages,overview:tree.children,review,figures:[],citations:book});
  return {tree,data,passages};
}
const purpose='This work analyzes the effect of ambient heat on the response of optical fibers.';
const open='How to correct the drift remains an open question because there are no established methods for cold rooms [3].';
const problem='A range of temperatures can be measured with high accuracy using fiber optic sensors.';
const result='Conclusions: The new approach did not reduce drift at ambient temperature.';
const {data:study,passages:lines}=read('Temperature and sensor drift',[
  'Title and authors', 'ABSTRACT: '+purpose, result,
  '1 | Introduction', problem, {text:'1',page:1,printedCitations:[{number:'1',prefix:'sensors.'}]},
  open, {text:'2 | Materials and Methods',page:2},
  {text:'We examined the marginal probabilities in external software to estimate effective sample size.',page:2},
  {text:'We compared the two algorithms in an additional calibration check.',page:2}
]);
assert.equal(lines[0].text,purpose);
assert.equal(lines.at(-1).section,'materials and methods');
assert.deepEqual(study.aims.map(n=>n.quote),[purpose]);
assert.equal(study.core.quote,result);
assert.deepEqual(study.gaps.map(n=>n.quote),[open]);
assert.equal(study.gaps[0].refs[0].number,3);
assert(!study.prior.some(n=>n.quote===open));
assert(lines.some(n=>n.text===problem));
const objective='Objective: This research was designed to investigate the effect of rain on sensor reliability.';
const {data:labels}=read('Sensor performance',[
  'Abstract',objective,'Methods: We measured the response at different humidity levels.',
  'Results: No change was observed in the optical signal.',
  'Conclusions: Further studies are required to assess the performance under extreme conditions.'
]);
assert.equal(labels.aims[0].quote,objective);
assert.match(labels.core.quote,/No change/);
assert.equal(labels.gaps.length,0);
const {data:futureReview,tree:planned}=read('A protocol for a systematic review of sensor drift',[
  'Abstract','This study intends to compare two competing methods of sensing heat.',
  'We expect the new sensors to work well in clinical settings.'
],true);
assert.equal(futureReview.genre,'protocol');
assert.match(futureReview.core.quote,/intends/);
assert.equal(planned.children.find(b=>b.key==='aim').en,'Planned objectives');
assert(!planned.children.some(b=>b.key==='finding'));
const {data:survey}=read('A systematic review of devices',[
  'Abstract', 'Objective: This paper aims to review the use of medical sensors in older adults.',
  'WHAT ARE THE MAIN RESULTS OF THE REVIEW?'
]);
assert.equal(survey.genre,'review');
assert.match(survey.core.quote,/aims to review/);
assert(!survey.aims.length);
const {data:chinese}=read('角度与波长',[
  '摘要', '目的：分析不同角度下反射光波长的变化趋势。',
  '结果显示，两组材料的反射光波长变化趋势不同。',
  '引言','目前尚不清楚不同介质是否会改变反射光的波长。'
]);
assert.equal(chinese.aims[0].quote,'目的：分析不同角度下反射光波长的变化趋势。');
assert.match(chinese.core.quote,/结果显示/);
assert.equal(chinese.gaps.length,1);
const {data:cnPrint,tree:cnMap}=read('光束与能量',[
  '(2024 年 1 月 1 日收到)', '为深入理解光束能量在近场范围内的分布, 本',
  '文建立了新的传输模型.', '关键词：光束','1 引 言',
  '此前研究已比较两种模型在短距离的预测结果 [1].',
  '长距离下的能量传播规律较为复杂, 过去对它的研究相对较少.',
  '2 | Methods','We investigated a separate calibration procedure using a secondary sensor.'
]);
assert.match(cnMap.children.find(b=>b.key==='aim').children[0].text,/^深入理解/);
assert.equal(cnPrint.aims.length,0,'the same quote is already on the contribution card');
assert.match(cnPrint.core.quote,/本文建立/);
assert.equal(cnPrint.prior[0].refs[0].number,1);
assert.equal(cnPrint.gaps.length,1);
const {data:oldAim,passages:untagged}=read('Light levels',[
  'At exposure, Gray and colleagues observed output at','150','different wavelengths in total.',
  'Introduction','The goal of previous studies was to compare heat with ambient light [1].'
]);
assert.match(untagged[0].text,/150 different/);
assert.equal(oldAim.aims.length,0);

// A contextual rationale, a future question, and an empirical null result
// should not be presented as the same kind of gap.
const gapsOnly=read('Optical response of monitoring devices',[
  'Introduction','Earlier algorithms for estimating current have not yet been properly validated in independent laboratories.',
  'Results','In conclusion, there is no direct connection between the color of the device and its sensitivity.'
]).data;
assert.equal(gapsOnly.gaps.length,1);
assert.match(gapsOnly.gaps[0].text,/not yet been properly validated/);
const unknown=read('Optical response of monitoring devices',[
  'Abstract','In conclusion, there is no direct connection between the measurement location and the error.',
  'There were no adverse events in the observation period.'
]).data;
assert.deepEqual(unknown.gaps,[]);
const qualified=read('Projection techniques for optical sensors',[
  'Introduction','Although studies have investigated the two signals, the signals were measured in isolation.',
  'Results',{page:4,text:'To examine the role of optical sensors in projection accuracy, we changed the measurement location.'}
]).data;
assert.equal(qualified.gaps[0]?.role,'rationale');
assert.equal(qualified.aims[0]?.role,'subAim');
assert.equal(qualified.aims[0]?.page,4);
assert.doesNotMatch(qualified.aims[0].text,/we changed/);
assert.match(qualified.aims[0].quote,/we changed/);
const note=read('A review summary with commentary',[
  'Abstract','The aim of this review was to test a method of optical measurement.',
  'The aim of this commentary is to discuss the implications for safety and reliability.'
],true).data;
assert.match(note.core.quote,/this commentary/);
assert(!note.aims.some(a=>a.quote.includes('this review')));
const objectives=read('Analysis of optical signals in star clusters',[
  'Abstract','Preliminary studies are neither fast nor accurate relative to numerical calculations.',
  'We aim to accelerate numerical approximations by removing the need to solve equations.',
  'We also wish to make such approximations more accurate by refining the numerical coefficients.',
  'Introduction','The aim of this work is to solve both of these problems, in three steps: 1.'
]).data;
assert.match(objectives.aims[0].text,/accelerate/);
assert.match(objectives.aims[1].text,/more accurate/);
assert(!objectives.aims.some(a=>/both of these/.test(a.text)));
const concrete=read('Lightweight filters for measuring water quality',[
  'Abstract','Herein, we introduce a lightweight filter that limits the influence of ambient heat to address these issues.'
]).data;
assert.match(concrete.aims[0]?.text||concrete.core?.text,/lightweight filter/);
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
