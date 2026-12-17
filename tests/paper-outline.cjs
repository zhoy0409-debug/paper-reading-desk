const assert=require('node:assert/strict');
const O=require('../dist/paper-outline.js');
const get=(c,l)=>O.panelText(c).get(l)?.text;
const c1='Figure 2: The role of affinities in t-SNE. MNIST data set. (a) Default t-SNE, Gaussian affinities, perplexity 30. (b) t-SNE with binary kNN affinities: all nonzero pij are the same.';
assert.equal(get(c1,'a'),'Default t-SNE, Gaussian affinities, perplexity 30');
assert.equal(get(c1,'b'),'t-SNE with binary kNN affinities: all nonzero pij are the same');
assert.equal(O.title(c1,'Figure 2'),'The role of affinities in t-SNE');
assert.equal(O.title('Figure 11: Barnes–Hut UMAP without negative sampling. (a–c) Embeddings with γ ∈ {0.0001, 0.01, 1}. (d–e) Embeddings with gamma values.','Figure 11'),'Barnes–Hut UMAP without negative sampling');
assert.equal(O.title('Fig. 3. Growth under stress (A and B) Cells were imaged. (C) Counts.','Fig. 3'),'Growth under stress');
const c2='Figure 5: Simulated data. Panels (b–f) used a shared random initialization. Panels (b–d) did not.';
assert.equal(get(c2,'a'),undefined,'no description is invented');
assert.equal(get(c2,'b'),undefined,'a fragment of "Panels (b–f) used…" is not a description');
assert.deepEqual(O.panelText('Figure 1: Data. (a–c) Three groups of mice.').get('b').shared,['a','b','c']);
const c3='Fig. 1 | Overview. a, Study design for mice. b, Survival curves over time. c, d, e';
assert.equal(get(c3,'a'),'Study design for mice');
assert.equal(get(c3,'c'),undefined);
assert.equal(get('Figure 9: Values shown in (a) and (b) are means.','a'),undefined);
assert.equal(O.claim('Here we empirically show that changing the balance yields a spectrum.'),'Changing the balance yields a spectrum.');
const r=(text,mentions=[])=>({text,mentions});
const rows=[r('1. Introduction'),r('See Figure 1.',['F:1']),r('2. Methods'),r('12 Mice were used.'),r('3. Results'),r('3.1 First result'),r('Figure 1 and Figure 2 show it.',['F:1','F:2']),r('4. Discussion of limits'),r('Figure 3 is discussed.',['F:3']),r('References'),r('5. Smith A. Title')];
const figs=['F:1','F:2','F:3'].map(matchKey=>({matchKey}));
assert.deepEqual(O.sections(rows,figs).map(s=>[s.number,s.figures.length]),[['3',2],['4',1]]);
assert.equal(O.sections([r('Plain text')],figs).length,1);
const mixed=[
 r('1. Introduction'),r('References'),r('The meters were compared at two locations.'),
 r('2. Calibration'),r('The first gauge is shown in Figure 1.',['F:1']),
 r('4. Sensor recovery'),r('Figure 2 shows the second gauge.',['F:2']),
 r('5. Measurement precision'),r('References'),
 r('1. Smith J. A useful study on pressure. J Sci. 2020.'),
 r('Appendix A'),r('Figure 3 shows the archived readings.',['F:3'])
];
assert.deepEqual(O.headings(mixed).map(h=>h.title),['Introduction','Calibration','Sensor recovery','Measurement precision','Appendix A']);
assert.deepEqual(O.sections(mixed,figs).map(s=>[s.title,s.figures.map(f=>f.matchKey)]),
 [['Calibration',['F:1']],['Sensor recovery',['F:2']],['Appendix A',['F:3']]]);
assert.deepEqual(O.matter(mixed).references,[mixed[9]]);
const sidebar=['References','The authors followed World Health Organization guidance in 2019.',
  '2. Sample collection','The printed chart is described in Figure 2.','4. Data quality','5. Further checks'].map(s=>r(s));
assert.deepEqual(O.headings(sidebar).map(h=>h.number),['2','4','5']);
assert.deepEqual(O.matter(sidebar).references,[]);
assert(!O.matter(mixed).body.includes(mixed[9]));
assert.deepEqual(O.headings([r('1. Background'),r('Acknowledgments'),r('2. Results')]).map(h=>h.number),['1','2']);
assert.deepEqual(O.headings(['1 Introduction','2 Apparatus','99. Sensor counts','4 Calibrated response','5 Model precision'].map(s=>r(s))).map(h=>h.number),['1','2','4','5']);
console.log('PASS sections, caption titles and panel sentences without fragments.');
