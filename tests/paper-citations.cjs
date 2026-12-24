const assert=require('node:assert/strict');
const C=require('../dist/paper-citations.js');
const row=(text,page=9,extra={})=>({text,page,...extra});
const style=[
  row('We follow Kobak and Berens (2019) as shown in Figure 2.',3,{mentions:['F:2']}),
  row('References'),
  row('Dmitry Kobak and Philipp Berens. The art of using t-SNE for single-cell transcriptomics. Nature'),
  row('Communications, 10:5416, 2019.'),
  row('Dmitry Kobak and George Linderman. Initialization is critical for preserving global data structure. Nature Biotechnology, 2021.'),
  row('Sabina Kanton, Michael Boyle, Zhisong He, et al. Organoid single-cell genomic atlas uncovers human-specific features. Nature, 574:418–422, 2019.'),
  row('Laurens van der Maaten and Geoffrey Hinton. Visualizing data using t-SNE. Journal of Machine Learning Research, 9:2579–2605, 2008.'),
  row('Appendix A'),
  row('Not a reference at all, though it is long enough. 2019.')
];
const p=C.build(style);
assert.equal(p.entries.length,4);
assert.equal(p.entries[0].title,'The art of using t-SNE for single-cell transcriptomics');
assert.match(p.entries[0].text,/Nature Communications/);
const titles=t=>p.find(t).map(h=>h.entry.title.split(' ')[0]);
assert.deepEqual(titles('as before (Kobak and Berens, 2019; Kanton et al., 2019).'),['The','Organoid']);
assert.deepEqual(titles('van der Maaten and Hinton (2008) showed this'),['Visualizing']);
assert.deepEqual(titles('Kobak and Linderman (2021)'),['Initialization']);
assert.deepEqual(titles('Nobody et al. (2019) and Kanton et al. (2015)'),[],'unknown names and years stay unlinked');
assert.deepEqual(p.find('Sampled at p.10 (Figure 2019)'),[]);
const fig=p.forFigure({matchKey:'F:2',caption:'Cells (Kanton et al., 2019). Next sentence.',page:2});
assert.equal(fig.length,2);
assert.equal(fig[0].uses[0].quote,'Cells (Kanton et al., 2019).');
assert.equal(fig[1].uses[0].where,'near');

const n=C.build([row('Body'),row('REFERENCES'),row('1. Smith J, Lee K. A very long first title here. J Test. 2001;1:2.'),row('continued line'),row('2. Wu X. Second paper about something. Cell 2010. doi:10.1016/j.cell.2010.01.001.'),row('[3] Zed A. Third paper in the list now. Nature 2011.')]);
assert.equal(n.entries.length,3);
assert.deepEqual(n.find('known [1, 3] and [2–3]').map(h=>h.entry.number),[1,3,2,3]);
assert.equal(n.entries[1].url,'https://doi.org/10.1016/j.cell.2010.01.001');
const twin=C.build([row('References'),row('A Kim and B Roe. First same-year title goes here. X, 2020.'),row('A Kim and B Roe. Second same-year title goes here. Y, 2020.')]);
assert.equal(twin.find('Kim and Roe (2020)').length,0,'two candidates are not guessed');
assert.deepEqual(C.build([]).entries,[]);
// Real publishers can detach the number column, interrupt the list with a
// table, place its heading after it, or include a separately numbered review.
const order=require('../dist/pdf-reading-order.js');
const O=require('../dist/paper-outline.js');
const item=(str,x,y,size=10,w=12)=>({str,transform:[size,0,0,size,x,y],width:w,height:size});
const view={width:600,transform:[1,0,0,-1,0,800],convertToViewportPoint:(x,y)=>[x,800-y]};
const detached=[item('参考文献',300,750)];
for(let i=1;i<=3;i++){
  detached.push(item('Chen J 20'+(10+i)+' Optics Letters 34 105',320,750-i*20),item('['+i+']',300,750-i*20));
}
const joined=order.lines(detached,view);
assert.deepEqual(joined.slice(1).map(s=>s.slice(0,3)),['[1]','[2]','[3]']);
assert.equal(C.list(joined.map(s=>row(s))).length,3);
assert.ok(order.lines(detached.slice(0,-2),view).every(s=>!/^\[\d\] Chen/.test(s)));
const numbered=[
  row('References'),
  row('(1) Li, M.; Wu, X. Design of a pressure monitor. J. Appl. Phys. 2020, 1, 23.'),
  row('(2) Wang, X.; Mehta, K. Precision of a temperature probe. Opt. Eng. 2019, 2, 55.'),
  row('Table 1. Sample sizes',9,{fig:'T:1'}),
  row('Temperature (K)'),
  row('(3) Wong, J.; Doherty, M. Changes in optical sensing. J. Eng. 2021, 3, 717–',10),
  row('734. https://doi.org/10.1234/jeng.21',10),
  row('(4) Liu, Y.; Rao, P. Developing a new optical device. J. Appl. Phys. 2023, 4, 72.',10),
  row('Open Peer Review',11),
  row('References',11),
  row('1. Reviewer T. A different source. J Test. 2025.',11)
];
const ordered=C.list(numbered);
assert.deepEqual(ordered.map(v=>v.number),[1,2,3,4]);
assert.equal(ordered[0].title,'Design of a pressure monitor');
assert.equal(ordered[2].url,'https://doi.org/10.1234/jeng.21');
assert.ok(!ordered[1].text.includes('Sample sizes'));
assert.equal(ordered[3].page,10);
const collision=C.build([...numbered.slice(0,3),numbered[1]]);
assert.equal(collision.find('Past work [1].').length,0);
assert.equal(collision.find('Past work [2].').length,1);
const bare=C.list(['References','1 Smith A, Huang B. A useful paper. J Test 2010;20:411.',
  '2 Calvo-Flores Guzman, B. et al. Systems in context. J Test. (2020).',
  '3 Farias Quipildor, G. E. et al. Mechanisms of sensing. J Test. (2024).'].map(t=>row(t)));
assert.deepEqual(bare.map(v=>v.number),[1,2,3]);
assert.match(bare[1].authors,/Calvo-Flores Guzman/);
const dated=C.build(['References','Ahn JE, Chen Y, Amrein H. 2017. Analysis of various signals. J Test. 2:5.',
  'DOI: https://doi.org/10.1234/aaa, PMID: 23804096',
  'Smith B, Green J. 2021. The next generation of systems. J Test. 21:4.',
  'DOI: https://doi.org/10.1234/bbb',
  'Lee C, Baker A. 2023. New instruments for optical measurements. J Test. 23:9.'].map(t=>row(t)));
assert.equal(dated.entries.length,3);
assert.equal(dated.find('Ahn et al. (2017) reported this.')[0].entry.title,'Analysis of various signals');
const delayed=['1. M. Lim, “Changes in shape,” Optica 2020, 6, 5.', '2. J. Yu, “Field imaging in depth,” Light 2022, 1, 6.',
  '3. A. Hill, “Two calibrated devices,” Light 2023, 1, 7.', 'Referências','A different column of body text.'].map(t=>row(t));
delayed.push(row('4. Yu Z. Changes in temperature. J Test. 2024.',10));
assert.equal(O.matter(delayed).body[0].text,'A different column of body text.');
assert.equal(C.list(delayed).length,4);
assert.equal(C.list(delayed)[0].title,'Changes in shape');
const sentence='This example considers earlier work on optical sensing.';
const marks=[];
const readings=order.lines([item(sentence,10,600,10,200),item('1',210,604,7,4),
  item('−',214,604,7,4),item('3',218,604,7,4),item('A new sentence begins.',10,580,10,180)],view,marks);
const b=C.build([...readings.map((text,i)=>row(text,2,{printedCitations:marks[i]})),...numbered]);
assert.deepEqual(b.find(sentence,2).map(h=>h.entry.number),[1,2,3]);
assert.deepEqual(b.find(sentence,3),[]);
assert.deepEqual(b.find('A different fact on optical sensing.',2),[]);
const repeated=C.build([row(sentence+' 1',2,{printedCitations:[{prefix:'sensing.',number:'1'}]}),
  row(sentence+' 2',2,{printedCitations:[{prefix:'sensing.',number:'2'}]}),...numbered]);
assert.deepEqual(repeated.find(sentence,2),[],'identical sentence suffixes on the page do not guess a source');
const numericDoi=C.list([row('References'),row('1. Smith A. Another useful study. J Test. 2022. DOI: 10.1234/2345')]);
assert.equal(numericDoi[0].url,'https://doi.org/10.1234/2345');
const high=[];
order.lines([item('Earlier papers used alginate',10,600,10,100),item('1,2',110,604,7),
  item('or mucilage',10,582,10,55),item('3,4',65,586,7),item('to test this.',77,582)],view,high);
const mid='Earlier papers used alginate 1,2 or mucilage 3,4 to test this.';
assert.deepEqual(C.build([row(mid,3,{printedCitations:high.flat()}),...numbered]).find(mid,3).map(h=>h.entry.number),[1,2,3,4]);
console.log('PASS author–year and numbered citations, sentence context, and no link when ambiguous.');
