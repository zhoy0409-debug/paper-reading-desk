const assert = require('node:assert/strict');
global.window = global;
global.CaptionFlow = require('../dist/caption-flow.js');
require('../dist/figure-elements.js');
const {explain, labels} = FigureElements;
require('../dist/literature-reader.js');

const caption='Exaggeration values ρ were distributed on a log-scale. Dots mark the maximum of each curve.';
const source=method=>({kind:'小图图注',en:'Panel caption',text:'Distance correlation between '+method+' and t-SNE',page:12});
const ctx={caption,page:12,reading:{sources:[source('UMAP')]}};
const part={text:'Exaggeration factor (',x0:.31,x1:.60,y0:.70,y1:.76};
const end={text:')',x0:.63,x1:.66,y0:.70,y1:.76};
const other={...end,y0:.84,y1:.90};
const joined=labels([part,end,other],caption);
assert.deepEqual(joined.map(w=>w.text),['Exaggeration factor (ρ)',')']);
assert.equal(joined[0].x1,end.x1);
assert.equal(labels([part,end],'No mathematical symbol in the caption')[0].text,'Exaggeration factor');
assert.equal(labels([part,other],caption).length,2);
assert.match(explain(joined[0], ctx)[2],/横轴按对数排列/);
assert.match(explain(joined[0],{...ctx,reading:{sources:[source('FA2')]}})[2],/ForceAtlas2/);
assert.equal(explain({text:'ForceAtlas2'},ctx),null);
assert.match(explain({text:'Distance correlation',rotate:true},ctx)[2],/同一批样本/);
assert.match(explain({text:'Fashion MNIST'},{...ctx,series:true,peak:true,estimate:{x:6.7,y:.99}})[2],/Fashion MNIST.*6\.7.*0\.99/);
assert.equal(explain({text:'Fashion MNIST'},ctx),null);

const tableWords=[
 {text:'MIC (μg/mL)',x0:.6,x1:.98,y0:.1,y1:.15},
 {text:'DrugA',x0:.63,x1:.74,y0:.16,y1:.2},{text:'DrugB',x0:.82,x1:.95,y0:.16,y1:.2}
];
const table={page:2,reading:{sources:[]},caption:'Clinical isolates',row:'Row: Isolate-7 | species | 1 | 8',words:tableWords};
for(const [x,value,drug] of [[.68,'1','DrugA'],[.87,'8','DrugB']]){
 const card=explain({text:value,x0:x,x1:x+.01,y0:.32,y1:.36},table);
 assert.match(card[2],new RegExp(drug+' 对 Isolate-7'));assert.match(card[2],new RegExp(value+' μg/mL'));
}
const terms=[{kind:'小图图注',text:'The treatment effect was estimated. Sample entropy measures the irregularity of a time series.',page:4}];
assert.equal(explain({text:'Sample entropy'},{page:2,caption:'',reading:{sources:terms}}).quote,'Sample entropy measures the irregularity of a time series.');
assert.equal(explain({text:'sample size'},{page:2,caption:'',reading:{sources:terms}}),null);
assert.equal(explain({text:'Time (min)'},{page:2,caption:''})[2].includes('分钟'),true);
assert.match(explain({text:'20 µm'},{page:2,caption:'Micrograph with a scale bar.'})[2],/40 µm/);
assert.equal(explain({text:'20 µm'},{page:2,caption:'Applied displacement.'}),null);
const lookup=FigureElements.paperPassages([
 {key:'results',rows:[{page:2,text:'We recorded travel time for each visit.'},{page:6,text:'Travel time is the interval between departure and arrival.'}]},
 {key:'references',rows:[{page:1,text:'Novel label denotes a citation title.'}]}
]);
assert.equal(lookup('travel time',2)[4],6);
assert.match(lookup('travel time',2).quote,/between departure and arrival/);
assert.equal(lookup('novel label',1),null);
const localReading={id:'a',reading:{sources:[{kind:'小图图注',page:4,text:'Arm B represents the calibrated detector.'}]}};
const experiment={caption:'(A) Arm B represents the calibrated detector. (B) Arm B represents a reference.',
 page:3,captionPage:4,matchKey:'F:3',panels:[localReading,{id:'b'}],
 authorPassages:[{page:2,text:'The reference reading is highest in Fig. 3B.'}]};
const sources=FigureElements.panelSources(experiment,localReading);
assert(!sources.some(s=>s.text.includes('reference')));
const key=explain({text:'Arm B'},{caption:experiment.caption,page:3,sources,series:true});
assert.deepEqual([key[1],key[4],key.quote],['Legend · Arm B',4,'Arm B represents the calibrated detector.']);
assert.equal(FigureElements.labelPassage('Arm B',sources,()=>{throw Error('nearer page overrode local evidence')},3).quote,key.quote);
const different=[{key:'results',rows:[{page:4,text:'Arm B represents a reference sensor in Fig. 3B.'}]}];
const sharedLookup=FigureElements.paperPassages(different);
assert.match(sharedLookup('Arm B',4,'F:3').quote,/reference sensor/);
assert.equal(sharedLookup('Arm B',4,'F:3',null),null);
assert.equal(sharedLookup('Arm B',4,'F:3','a'),null);
assert.match(sharedLookup('Arm B',4,'F:3','b').quote,/reference sensor/);
const between=FigureElements.paperPassages([{key:'methods',rows:[
  {page:1,text:'Detector overview A B Probe Probe'},
  {page:2,text:'Time lag denotes the delay between successive measurements.'},
  {page:3,text:'Signal denotes a change in the voltage.'},
  {page:4,text:'Signal denotes the instantaneous current.'}]}]);
assert.equal(between('Probe',1,'F:1',null),null);
assert.equal(between('Signal',3,'F:1',null),null);
assert.match(between('Time lag',2,'F:1',null).quote,/delay/);
assert(!FigureElements.panelSources(experiment,null).some(s=>s.text.includes('reference')));
assert.equal(FigureElements.labelPassage('High dose cell density',[{page:1,text:'The low dose increases cell density.'}],null,1),null);
const sharedCaption={kind:'组内共用图注 · B–D',page:8,text:'Group comparisons. Total distance (B) and center time (C) were measured. The survival endpoint (D) differed vs. Ctrl.'};
const bPanel={id:'b',reading:{sources:[sharedCaption]}};
const panelB=FigureElements.panelSources({matchKey:'F:7',panels:[bPanel,{id:'c'},{id:'d'}]},bPanel);
assert.match(panelB[0].text,/Total distance \(B\)/);
assert.doesNotMatch(panelB[0].text,/survival/);
assert.equal(FigureElements.paperPassages([{key:'results',rows:[{page:2,text:'The up-regulated signal was higher among controls.'}]}])('upregulated signal',2,'F:7','b'),null);
assert.equal(FigureElements.printedLabel({text:'@ Ctrl',ocr:true},sharedCaption.text).text,'Ctrl');
assert.equal(FigureElements.printedLabel({text:'@ Ctrl'},sharedCaption.text).text,'@ Ctrl');
assert.equal(FigureElements.printedLabel({text:'@ Ctrl',ocr:true},'Other groups').text,'@ Ctrl');
assert.equal(FigureElements.labelPassage({text:'AB,',ocr:true},[],()=>{throw Error('searched another figure for an incomplete OCR label')},8),null);
assert(FigureElements.unresolved({text:'AB,',ocr:true},8,panelB).uncertainLabel);
const localQuote=FigureElements.labelPassage('binding',[{page:8,text:'The binding rate decreased vs. Ctrl in both experiments.'}],null,8);
assert.match(localQuote.quote,/vs\. Ctrl in both experiments\./);
assert.equal(explain({text:'Scratch'},{caption:'Wound closure in a scratch assay.',page:1}),null);
const proteinCaption={kind:'小图图注',page:6,text:'Micrographs of wild-type and variant cells in control and treatment conditions.'};
const words=['Wild Type','Enz_Q27R','Enz_R28Q'].map((text,i)=>({text,x0:.2+i*.28,x1:.4+i*.28,y0:.09,y1:.12}));
words.push({text:'control',x0:.03,x1:.16,y0:.26,y1:.3},{text:'treatment',x0:.03,x1:.16,y0:.62,y1:.67});
const panel={page:5,reading:{sources:[proteinCaption]},caption:proteinCaption.text,words};
const second=explain(words[1],panel),third=explain(words[2],panel);
assert.match(second[2],/第 27 位.*谷氨酰胺.*精氨酸.*第 2 列/);
assert.match(second.point.comparison[1],/control.*treatment.*Wild Type/);
assert.equal(second[4],6);assert.equal(second.quote,proteinCaption.text);
assert.match(third[2],/第 28 位.*精氨酸.*谷氨酰胺.*第 3 列/);
assert.equal(explain({text:'R28Q'},{page:3,caption:'Temperatures from sensor R28Q.'}),null);
assert.match(explain({text:'p.G24G'},{page:3,caption:'Protein variants.'})[2],/仍是甘氨酸/);
assert.equal(explain(words[2],{...panel,words:[words[2]]}).point.comparison,undefined);
console.log('PASS element-specific cards, label geometry, method roles, matched evidence, units and table columns.');
