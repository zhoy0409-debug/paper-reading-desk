const assert=require('node:assert/strict');
const {collect}=require('../dist/research-trail.js');
globalThis.PaperOutline=require('../dist/paper-outline.js');
const {sentences}=require('../dist/reading-map-data.js');

function core(passages,citations){
  passages=passages.map(p=>typeof p==='string'?{text:p,page:1,section:'abstract'}:p);
  return collect({passages,citations,overview:[],figures:[],review:false}).core;
}
function check(passages,quote,kind='finding',page=1){
  const item=core(passages);
  assert.equal(item?.quote,quote);
  assert.equal(item.text,quote);
  assert.equal(item.kind,kind);
  assert.equal(item.page,page);
}
const tool='We introduce a new optical instrument for measuring changes in brightness.';
const data='This open data resource includes raw images and measurements for each sample.';
const negative='The results of the blinded comparison showed that neither device improved accuracy.';
check([tool],tool,'contribution');
check([data],data,'contribution');
check([tool,negative],negative);
check([negative,tool],negative);
check([tool,{text:negative,section:'results',page:6}],negative,'finding',6);
const late='We demonstrated that the new instrument preserved the original signal.';
check([tool,{text:late,section:'introduction',page:4}],late,'finding',4);
const mixed='We developed a new comparison method and found that it reduced calibration error.';
check([mixed],mixed);
const nullEffect='We did not observe a significant difference in the two measurements.';
check([tool,nullEffect],nullEffect);
const signal='Spectroscopy data demonstrated that the signal was strongest at the lower temperature.';
check([tool,signal],signal);
const performance='Detection was accurate at both acquisition speeds.';
check(['In this study, we validated our method on independent measurements.',performance],performance);
const change='For both devices, greater distance induced a smaller shift than predicted.';
check([tool,change],change);
const conclusions='Collectively, the analyses suggest that precision depends on ambient temperature.';
check([tool,negative,conclusions],conclusions);
const zh='结果显示，两种装置的响应时间无显著差异。';
check(sentences(['摘要','目的：比较两种装置在室温下的响应时间。',zh].map(text=>({page:1,text}))),zh);
const zhMethod='本文建立了一种用于描述低照度条件下像素响应的理论模型。';
check([zhMethod],zhMethod,'contribution');

// Neither a hypothesis, a method nor a result attributed to another study
// establishes that the authors obtained the predicted outcome.
for(const s of [
  'Previous experiments demonstrated that the new sensor was sensitive to heat.',
  'The analysis by Lee et al. showed that both devices improved accuracy.',
  'We aimed to determine whether the same difference was observed at higher temperatures.',
  'Recent studies showed better accuracy at the lower temperature.',
  'We hypothesized that the revised model reduced instrument drift.',
  'We expect the detector to have improved sensitivity in low light.',
  'We propose that lower contrast is responsible for the difference.',
  'A new experiment should produce an increased signal at both wavelengths.',
  'The aim of this study was to test whether greater exposure improved sensitivity.',
  'We tested whether longer exposure reduced the number of missing values.',
  'An increase in noise would lead to slower decisions in this model.'
])assert.equal(core([tool,s])?.quote,tool,s);
assert.equal(core([{text:negative,page:1,section:'abstract',part:'methods'}]),null);
assert.equal(core([{text:negative,page:1,section:'introduction'}]),null);
assert.equal(core([negative],{find:()=>[{entry:{id:'prior-paper'}}]}),null);
assert.equal(core([{text:'We reported that one instrument was less reliable.',page:2,section:'introduction'}]),null);
console.log('PASS article findings, resource contributions, attribution, context and null results.');
