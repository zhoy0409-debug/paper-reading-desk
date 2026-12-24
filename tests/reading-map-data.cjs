const assert=require('node:assert/strict');
globalThis.PaperOutline=require('../dist/paper-outline.js');
const D=require('../dist/reading-map-data.js');
const dated=[
  'Surveying distant astronomical sources', 'A. Author and the Survey Collaboration',
  '(Received 21 January 2016; published 11 February 2016)',
  'Multiple observatories collected independent astronomical measurements of this event.',
  'I. INTRODUCTION','Previous optical measurements provided the first independent source positions.',
  'II. RESULTS','The new observations resolved the differences between earlier measurements.'
].map(text=>({text,page:1}));
const datedSentences=D.sentences(dated);
assert(datedSentences.some(s=>s.text.startsWith('Multiple observatories')&&!s.text.includes('Received')));
assert(datedSentences.some(s=>s.section==='introduction'&&s.text.startsWith('Previous optical')));
assert(!datedSentences.some(s=>/Received|Survey Collaboration/.test(s.text)));
const observational=[...dated.slice(0,6),{text:'In this report, we report the first direct observation of a distant astronomical event.',page:1}];
const observed=D.local({rows:observational,figures:[],sections:[],title:''});
assert(observed.unresolved);
assert(!observed.children.some(b=>b.key==='aim'));
assert.equal(observed.children.find(b=>b.key==='finding').children[0].page,1);
const figs=[{id:'f2',matchKey:'F:2',label:'Figure 2',caption:'Figure 2: Mouse model. (a) Survival curves of mice. (b) Lung burden after treatment.',page:4,authorPassages:[],questionAims:[]}];
const md=`# 脑图
- **研究背景** ⟦p.1｜Infections caused by this pathogen are difficult to treat⟧
  - 可选药少
- 结果
  - 模块：小鼠模型 ⟦Fig2⟧
    - 明显减轻损伤 ⟦p.9｜the drug reduced lung injury in every treated animal⟧
    - 编造的一条 ⟦p.3｜words that the authors never actually wrote here⟧`;
const tree=D.parse(md,figs);
assert.deepEqual(tree.children.map(c=>c.text),['**研究背景**','结果']);
assert.equal(tree.children[1].children[0].fig,'f2');
const rows=[{text:'Infections caused by this pathogen are diffi-',page:1},{text:'cult to treat in hospitals.',page:1},{text:'We saw that the drug reduced lung injury in every treated animal.',page:4}];
const s=D.verify(tree,rows);
assert.equal(s.ok,2);assert.equal(s.miss,1);
const leaf=tree.children[1].children[0].children;
assert.equal(leaf[0].page,4,'the real page replaces the claimed one');
assert.equal(leaf[1].check,'miss');
globalThis.window=globalThis;
require('../dist/literature-reader.js');
const optical=[
 {id:'first',matchKey:'F:1',caption:'Figure 1. The detector efficiency increases under strong illumination.',panels:[{id:'a'},{id:'b'}]},
 {id:'second',matchKey:'F:2',caption:'Figure 2. The signal decays after the lamp turns off.'}
];
const repeat='The calibration used a constant reference voltage.';
const sourceRows=[{page:1,text:repeat},{page:2,text:'The signal decays after the lamp turns off.'},{page:3,text:repeat},{page:4,text:'Figure 1B shows the control trace for the calibration.'}];
const checked=(md)=>{const tree=D.parse('- '+md,optical);D.verify(tree,sourceRows,optical);return tree.children[0]};
assert.equal(checked('Both sites ⟦p.3｜'+repeat+'⟧').page,3);
assert.equal(checked('Both sites ⟦p.9｜'+repeat+'⟧').check,'miss');
assert.equal(checked('Bad join ⟦p.2｜after the lamp turns off. The calibration used⟧').check,'miss');
assert.equal(checked('Claim ⟦Fig1⟧ ⟦p.2｜The signal decays after the lamp turns off⟧').check,'scope');
assert.equal(checked('Claim ⟦Fig1A⟧ ⟦p.4｜Figure 1B shows the control trace⟧').check,'scope');
assert.equal(checked('Claim ⟦Fig1B⟧ ⟦p.4｜Figure 1B shows the control trace⟧').panel,'B');
assert.equal(checked('Claim ⟦Fig99⟧ ⟦p.1｜'+repeat+'⟧').check,'scope');
optical[0].panels[1].captionPart='The detector efficiency increases under strong illumination.';
sourceRows.push({page:6,text:optical[0].caption});
const sibling=checked('Claim ⟦Fig1A⟧ ⟦p.6｜efficiency increases under strong illumination⟧');
assert.equal(sibling.check,'scope');assert.equal(sibling.page,6);assert.equal(sibling.panel,undefined);
assert.equal(checked('Claim ⟦Fig1B⟧ ⟦p.6｜efficiency increases under strong illumination⟧').check,'ok');
assert.equal(checked('Plain note ⟦p.4｜Figure 1B shows the control trace⟧').fig,undefined);
sourceRows.push({page:5,text:'The two readings differed by −0.5 units (P < 0.05).'});
assert.equal(checked('Threshold ⟦p.5｜differed by -0.5 units (P < 0.05)⟧').check,'ok');
assert.equal(checked('Threshold ⟦p.5｜differed by 0.5 units (P > 0.05)⟧').check,'miss');
const plain=D.parse('## 研究目的\n- 验证疗效\n  - 体内\n## 结果\n1. Fig2 药效',figs);
assert.deepEqual(plain.children.map(c=>c.text),['研究目的','结果']);
assert.equal(plain.children[0].children[0].children[0].text,'体内');
assert.equal(plain.children[1].children[0].fig,'f2');
const body=[{text:'Introduction',page:1},{text:'The mechanism of this drug remains unclear in clinical isolates from hospitals.',page:1},{text:'Here we investigated how the drug acts on resistant bacteria in infected mice.',page:1},
 {text:'Discussion',page:8},{text:'A limitation of this study is that only one mouse model of infection was used.',page:8},{text:'References',page:9}];
const local=D.local({rows:body,figures:figs,title:'Q',sections:[{title:'',figures:figs}]});
assert.deepEqual(local.children.map(c=>c.key),['background','aim','results','limits','talk']);
assert.equal(local.children[2].children[0].children.filter(c=>c.panel).length,2);
const rawFigure={id:'sensors',label:'Figure 3',printedTitle:'Figure 3: Light detector sensitivity. The values are averaged across sensors.',page:3};
const headings=D.local({rows:[],sections:[],figures:[rawFigure],title:'Light'}).children;
for(const branch of headings)assert.equal(branch.children[0].text,'Light detector sensitivity');
assert.ok(local.children[0].children[0].quote.startsWith('The mechanism'));
assert.ok(D.prompt({rows:body,title:'T',figures:figs}).includes('[p.8]'));
console.log('PASS local outline from source sentences, Markdown import and quotation checks.');

assert.equal(leaf[1].page,undefined,'unverified quotes have no source link');
assert.match(D.prompt({rows:body,title:'T',figures:figs,lang:'en'}),/English reading map/);
const longPaper=Array.from({length:95},(_,i)=>({page:i+1,text:'Public source material. '.repeat(250)}));
const excerpt=D.excerpt(longPaper);
assert.ok(excerpt.includes('[p.1]')&&excerpt.includes('[p.95]')&&excerpt.length<19500);
const zh=D.local({rows:[{page:1,text:'引言'},{page:1,text:'邻域嵌入是一类用于展示高维数据结构的降维方法。'}],figures:[],sections:[],title:'问题'});
assert.equal(zh.children[0].key,'background');

const context=[
  {page:1,text:'Previous measurements are summarized in the database of published observations.'},
  {page:1,text:'Optical sensors provide a common means of recording light across many wavelengths.'},
  {page:2,text:'A recent study identified a new sensor for measuring short pulses of light.'},
  {page:2,text:'However, its performance and calibration remain insufficiently characterized.'},
  {page:2,text:'In this study, we evaluated the sensor against a calibrated optical reference.'}
];
const outline=D.local({rows:context,figures:[],sections:[],title:'Sensors'});
const bg=outline.children.find(n=>n.key==='background').children,aims=outline.children.find(n=>n.key==='aim').children;
assert.deepEqual(bg.map(n=>n.role),['context','prior','gap']);
assert.deepEqual(aims.map(n=>n.role),['aim']);
for(const n of [...bg,...aims])assert(context.some(s=>s.page===n.page&&s.text===n.quote));

const reporting=[{text:'Introduction',page:2},
 {text:'We hypothesized that the detector would respond differently to the two light sources.',page:2},
 {text:'Here we find that the detector responds strongly under both experimental conditions.',page:2}];
const goals=D.local({rows:reporting,figures:[],sections:[],title:'Light'}).children.find(n=>n.key==='aim');
assert.deepEqual(goals.children.map(n=>n.quote),[reporting[1].text]);

const spectrumTitle='Attraction-Repulsion Spectrum in Neighbor Embeddings';
const roleRows=[
  {page:1,text:'Abstract'},
  {page:1,text:'Here we empirically show that stronger attraction changes the spectrum of embeddings.'},
  {page:2,text:'1. Introduction'},
  {page:2,text:'Here we provide a unifying account of NE algorithms.'},
  {page:2,text:'We study how different attractive forces affect embeddings of the same data.'},
  {page:3,text:'2. Evaluation'},
  {page:3,text:'We compared two runs as an additional calibration check on our plotting code.'}
];
const spectrum=D.local({rows:roleRows,figures:[],sections:[],title:spectrumTitle,question:roleRows[1].text});
assert.equal(spectrum.text,'How do different attractive forces affect embeddings of the same data?');
assert.deepEqual(spectrum.children.find(n=>n.key==='aim').children.map(n=>[n.quote,n.page]),roleRows.slice(3,5).map(s=>[s.text,2]));
assert(!spectrum.children.find(n=>n.key==='background')?.children.some(n=>n.quote===roleRows[1].text));
const mixed='We assessed the competing light sources and found that the blue source was brighter.';
const mixedTree=D.local({rows:[{page:1,text:'Abstract'},{page:1,text:mixed}],figures:[],sections:[],title:'Light sources'});
const mixedAim=mixedTree.children.find(b=>b.key==='aim').children[0];
assert.equal(mixedAim.text,'We assessed the competing light sources.');
assert.equal(mixedAim.quote,mixed);
const Q=require('../dist/reading-question.js');
function central(title,aim){return Q.resolve({title,rows:[{page:1,text:title}],aims:aim?[{text:aim,quote:aim,page:2}]:[]})}
assert.equal(central(spectrumTitle).text,'How does the balance between attraction and repulsion shape neighbor embeddings?');
assert.equal(central('The effect of daylight on sleep duration').text,'What effect does daylight have on sleep duration?');
assert.equal(central('Association between daylight exposure and sleep duration').text,'What is the association between daylight exposure and sleep duration?');
assert.equal(central('Optical detection','We compared red sensors with blue sensors under low light.').text,'How do red sensors and blue sensors compare under low light?');
assert.equal(central('Sensitivity to light','We investigate why light affects silicon but not glass.').text,'Why does light affect silicon but not glass?');
assert.equal(central('Optical mechanisms governing colour perception').text,'What optical mechanisms govern colour perception?');
assert.equal(central('Image sensors underestimate peak intensity compared to photon counters').text,'How do image sensors and photon counters compare when estimating peak intensity?');
assert.equal(central('物理学实验','本研究旨在探讨光照对材料电阻的作用机制。').text,'光照通过什么机制作用于材料电阻？');
assert.equal(central('积分法研究光束的近场分布').text,'用积分法能怎样描述光束的近场分布？');
assert.equal(central('Predicting electricity demand using temperature readings').text,'Can temperature readings predict electricity demand?');
assert.equal(central('两种材料的光学性质','本研究探讨光照对聚合物薄膜的影响。').text,'光照对聚合物薄膜有何影响？');
assert(Q.resolve({title:'Report 032',rows:[]}).unresolved);
// A section heading with a question mark must not outrank a concrete objective.
const reviewAim='The aim of this review was to evaluate the effects (benefits and harms) of aerobic exercise in adults with limited mobility.';
const genericHeading='WHAT ARE THE MAIN RESULTS OF THE COCHRANE REVIEW?';
const reviewCore=Q.resolve({title:'Exercise programs: a Cochrane review',titleConfirmed:true,aims:[
  {text:genericHeading,quote:genericHeading,page:2,role:'question'},
  {text:reviewAim,quote:reviewAim,page:1,role:'reviewAim'}
]});
assert.equal(reviewCore.text,'What are the benefits and harms of aerobic exercise in adults with limited mobility?');
assert.equal(reviewCore.quote,reviewAim);
assert.equal(reviewCore.page,1);
assert(central('Summary of the Cochrane review',genericHeading).unresolved);
assert(central('报告编号 182','本文的主要研究结果是什么？').unresolved);
assert.equal(central('Effects of rainfall and irrigation on crop yields: a computational study using a simulation model').text,
  'What is the effect of rainfall and irrigation on crop yields?');
assert.equal(central('An optical filter suppresses noise and improves contrast in depth maps').text,
  'How does an optical filter suppress noise and improve contrast in depth maps?');
assert.equal(central('The response of plants','We investigated the effect of sunlight on water loss and looked for alternative explanations.').text,
  'What effect does sunlight have on water loss?');
assert.equal(central('Plant adaptations','The purpose of our study was to compare root growth and water loss between tolerant and sensitive cultivars.').text,
  'How do tolerant and sensitive cultivars differ in root growth and water loss?');
assert.equal(central('Image sensors','We aimed to assess the difference patterns of sensor noise between group A and group B, and between group A and group C.').text,
  'How does sensor noise in group A differ from that in group B and group C?');
assert(central('Session notes','We examined the material to understand how it affects our device.').unresolved);
assert.equal(central('The detector was calibrated','We compared optical sensors to mechanical sensors.').text,
  'How do optical sensors and mechanical sensors compare?');
assert.equal(central('A dataset profiling the structure of porous ceramics').text,'How does the dataset characterize the structure of porous ceramics?');
assert.equal(central('Rehabilitation techniques for older adults: a protocol for a systematic review').text,'How will the review assess rehabilitation techniques for older adults?');
assert.equal(central('方法比较','本研究旨在比较两组学生在数学成绩方面的差异。').text,'两组学生在数学成绩方面有何差异？');
assert.equal(central('影像学指标对术后复发的预测价值').text,'影像学指标对术后复发的预测能力如何？');
assert.equal(central('温度对元件寿命的影响及其机制研究').text,'温度对元件寿命有何影响，作用机制是什么？');
assert.equal(central('设备故障预测模型的构建与外部验证').text,'如何构建设备故障预测模型，外部验证表现如何？');
assert.equal(central('Mechanisms of wave propagation in porous media').text,'What mechanisms explain wave propagation in porous media?');
assert.equal(central('Multi-omic characterization of variations in leaf color').text,'What does multi-omic analysis reveal about variations in leaf color?');
assert.equal(central('Synthesis and characterization of a polymer coating').text,'How was a polymer coating synthesized and characterized?');
assert(central('Annual review','Why is this important?').unresolved);
assert.match(central('Sensor drift','We aimed to assess the patterns of drift between group A and controls (B1), and between group A and controls (B2).').text,
  /controls \(B1\) and controls \(B2\)\?$/);
assert.equal(central('两种方法比较','本研究旨在比较两种校准方法与标准方法在精度方面的差异。').text,'两种校准方法与标准方法在精度方面有何差异？');
const secondAbstract='Objective: This research was designed to investigate the use of wind speed to predict wave height.';
const multilingual=Q.resolve({title:'Notice 462',rows:[{page:2,text:secondAbstract}]});
assert.equal(multilingual.text,'Can wind speed predict wave height?');
assert.equal(multilingual.quote,secondAbstract);
assert.equal(multilingual.page,2);
assert(Q.resolve({title:'Notice 462',rows:[{page:9,text:secondAbstract}]}).unresolved);
const splitStart='Implementation of model based';
const splitEnd='feature selection approach to predict system failures';
const joined=Q.resolve({title:splitStart,rows:[{page:1,text:splitStart},{page:1,text:splitEnd}]});
assert.match(joined.text,/predict system failures\?$/);
assert.equal(joined.quote,splitStart+' '+splitEnd);
assert(Q.resolve({title:splitStart,rows:[{page:1,text:splitStart},{page:2,text:splitEnd}]}).unresolved);
assert.equal(D.parse('# Supplied heading\n- Findings\n  - Observations',[]).children[0].text,'Findings');
assert.equal(D.parse('- Findings\n  - First result\n  - Second result',[]).children[0].text,'Findings');
assert.match(D.outlineExcerpt({rows:roleRows,title:spectrumTitle,figures:[]}),/\[p\.2\] We study how/);

const reviewRows=[
  {page:1,text:'Downloaded from: https://example.org'},
  {page:1,text:'(article starts on next page)'},
  {page:2,text:'Department of Engineering, Example University'},
  {page:2,text:'Optical sensors measure illumination across a broad range of wavelengths.'},
  {page:2,text:'Recent evidence demonstrates that the sensors respond to weak light.'},
  {page:2,text:'This review examines how detector materials govern the light response.'},
  {page:2,text:'Furthermore, it discusses possible uses in machine vision, while addressing technical barriers including drift and noise.'},
  {page:2,text:'KEYWORDS'},
  {page:2,text:'COPYRIGHT'},
  {page:2,text:'No use, distribution or reproduction is permitted which does not comply with these terms.'},
  {page:3,text:'However, when a sensor is damaged, its reported output decreases significantly.'}
];
const review=D.local({rows:reviewRows,figures:[],sections:[],title:'Sensors',review:true});
const background=review.children.find(n=>n.key==='background').children;
const scope=review.children.find(n=>n.key==='aim').children;
assert.deepEqual(background.map(n=>n.role),['context','prior','challenge']);
assert.deepEqual(scope.map(n=>n.role),['reviewAim','scope']);
assert.equal(scope[1].text,'This review discusses possible uses in machine vision.');
assert.equal(background[2].text,'Technical barriers include drift and noise.');
for(const n of [...background,...scope])assert(reviewRows.some(r=>r.text===n.quote&&r.page===n.page));
assert.doesNotMatch(D.excerpt(reviewRows),/permitted|these terms|Downloaded from/);
const observation={page:1,text:'However, a sensor exposed to more daylight produces a larger signal.'};
for(const review of [true,false]){
  const tree=D.local({review,rows:[...body.slice(0,1),reviewRows[3],observation],figures:[],sections:[],title:'Daylight'});
  assert(!tree.children.flatMap(n=>n.children).some(n=>n.role==='gap'&&n.quote===observation.text));
}

// Central questions should retain the comparison, endpoint and design. These
// examples deliberately use different topics from the journal-layout fixtures.
const protocolTest=central('Effects of outdoor breaks on attention in pupils: a study protocol for a randomized trial',
  'Our aim is to determine whether outdoor breaks improve attention in pupils compared with indoor breaks.');
assert.equal(protocolTest.text,'How will the trial compare outdoor breaks with indoor breaks in terms of attention in pupils?');
assert.equal(protocolTest.page,2);
assert.equal(protocolTest.sources[0].page,1);
assert.equal(central('Reading programmes for children: a protocol for a systematic review',
  'The objective is to compare the effectiveness of different reading programmes in improving vocabulary and fluency in this population.').text,
  'How will the review compare reading programmes for children in terms of vocabulary and fluency?');
assert.equal(central('Effect of travel time on attendance: a prospective cohort study').text,
  'What is the association between travel time and attendance?');
const uncertainTitle='Thermal stress reduces signal strength and increases background noise';
assert.equal(Q.resolve({title:uncertainTitle,titleConfirmed:true,gaps:[{role:'gap',text:'The effects of temperature remain unclear.'}]}).text,
  'Does thermal stress reduce signal strength and increase background noise?');
assert.equal(central('Rehabilitation and sleep: a commentary').text,'How does the commentary relate rehabilitation to sleep?');
const caseTitle='Bracing in the treatment of hand injuries: a case report';
const caseGap={page:1,role:'gap',text:'For hand injuries it is unclear whether bracing affects dexterity.'};
const caseQuestion=Q.resolve({title:caseTitle,rows:[{page:1,text:caseTitle}],gaps:[{...caseGap,quote:caseGap.text}]});
assert.match(caseQuestion.text,/case report show about dexterity with bracing/i);
assert.equal(caseQuestion.sources[0].quote,caseGap.text);
assert.doesNotMatch(caseQuestion.text,/effective|prevent|improve/);
const detailedTest=central('Does insulation affect house temperature?',
  'The purpose of this pilot study was to analyze the effects of insulation on house temperature during winter compared with single and double glazing.');
assert.match(detailedTest.text,/single and double glazing.+insulation during winter.+house temperature/i);
assert.equal(detailedTest.page,2);
const measurement=central('Ultrasound monitoring of water filtration in alpine stations',
  'We evaluated the ability of ultrasound to measure salinity and detect contaminants during water filtration.');
assert.match(measurement.text,/measure salinity and detect contaminants during water filtration in alpine stations/);
assert.equal(measurement.sources[0].page,1);
const forecasting=central('Predicting changes in wind speed using weather records',
  'Our objective was to evaluate the use of data from inland stations vs. coastal stations to improve prediction models for changes in wind speed during a 12-month period.');
assert.match(forecasting.text,/inland stations and coastal stations.+changes in wind speed during a 12-month period/);
const abbreviationTitle='Predicting crop yields using DRI';
const abbreviationRows=[{page:1,text:abbreviationTitle},{page:2,text:'We used the drought risk index (DRI) to describe local conditions.'}];
const expandedQuestion=Q.resolve({title:abbreviationTitle,rows:abbreviationRows});
assert.match(expandedQuestion.text,/drought risk index/);
assert.deepEqual(expandedQuestion.sources,[{page:2,quote:'drought risk index (DRI)',check:'source'}]);
assert.equal(Q.resolve({title:abbreviationTitle,rows:[...abbreviationRows,{page:2,text:'The daily rainfall index (DRI) was also measured.'}]}).text,
  'Can DRI predict crop yields?');
assert.equal(central('A wireless testbench for low power radios','This paper describes the setup and calibration of the radios.').text,
  'How is a wireless testbench designed and calibrated for low power radios?');
assert.match(central('ABC v2.0: a toolkit to support mapping',
  'This paper describes ABC and illustrates its capabilities using examples, including the analysis of roads and rivers.').text,/ABC v2.0.+analysis of roads and rivers/);
const scopeTitle='Imaging findings after exposure: changes in leaves and roots';
const scopeSentence='This review describes early and late changes seen on imaging in leaves, stems, and roots.';
const scopedQuestion=Q.resolve({title:scopeTitle,rows:[{page:1,text:scopeTitle},{page:2,text:scopeSentence}]});
assert.equal(scopedQuestion.quote,scopeSentence);
assert.equal(scopedQuestion.sources[0].quote,scopeTitle);
assert.match(scopedQuestion.text,/leaves, stems, and roots/);
assert.doesNotMatch(Q.resolve({title:scopeTitle,rows:[{page:1,text:scopeTitle},{page:8,text:scopeSentence}]}).text,/stems/);
const simulated=central('Effects of wind and solar radiation on failures: a computational study',
  'We used a weather model to examine the effects of wind and solar radiation on heat- and stress-induced failures.');
assert.match(simulated.text,/In the model.+heat- and stress-induced failures/);
const approved=Q.resolve({title:uncertainTitle,rows:abbreviationRows,checked:{en:'Can DRI predict crop yields?',zh:'该指标能否预测作物产量？'}});
assert.equal(approved.text,'Can DRI predict crop yields?');
assert.equal(approved.zh,'该指标能否预测作物产量？');
console.log('PASS study design, context, comparator, measurement and source-based abbreviation handling.');

const interventionTitle='Effects of Morning Exercise on Blood Pressure in Older Adults';
const interventionGoal='The purpose of this study was to test if morning exercise affects blood pressure measured over 24 hours.';
const trialQuestion=Q.resolve({title:interventionTitle,rows:[{page:1,text:interventionTitle}],aims:[{role:'aim',text:interventionGoal,quote:interventionGoal,page:2}]});
assert.match(trialQuestion.text,/^Does morning exercise affect blood pressure measured over 24 hours in older adults\?/i);
assert.equal(trialQuestion.page,2);
assert.equal(trialQuestion.sources[0].page,1);
const modelTitle='Pruning: A Simple Way to Prevent Decision Trees from Overfitting';
assert.match(Q.resolve({title:modelTitle,rows:[{page:1,text:modelTitle}]}).text,/^How can Pruning prevent decision trees from overfitting\?$/i);
const paired='We systematically compare sampling and integration for estimating variance.';
assert.match(Q.resolve({rows:[],aims:[{text:paired,quote:paired,page:2}]}).text,/^How do sampling and integration compare for estimating variance\?/i);
const pilot='A pilot trial of physiotherapy for adults after surgery: a case series';
const sessions={page:1,text:'The intervention included supervised sessions for 3 months.'};
const endPoints={page:1,text:'Researchers noted positive changes in mobility (walking speed) and balance (stance time).'};
const observations=Q.resolve({title:pilot,rows:[{page:1,text:pilot},sessions,endPoints]});
assert.match(observations.text,/changes in mobility and balance.*3 months/i);
assert.doesNotMatch(observations.text,/positive/);
assert.equal(observations.sources.length,2);
assert.doesNotMatch(Q.resolve({title:pilot,rows:[{page:1,text:pilot},sessions,{...endPoints,page:5}]}).text,/mobility/);
const mechanism='The underlying mechanisms in stressed materials remain to be elucidated.';
const directional='Thermal stress reduces signal strength and increases background noise';
const inquiry=Q.resolve({title:directional,rows:[{page:1,text:directional}],
  gaps:[{role:'gap',page:2,text:'Thermal stress affects signal measurements. '+mechanism,quote:mechanism}]});
assert.match(inquiry.text,/How does thermal stress affect signal strength and background noise, and what mechanisms are involved/i);
assert.equal(inquiry.sources[0].page,2);
const measureGoal='We examined the utility of temperature as a population-level surrogate endpoint for recovery in a pooled analysis using data from adult patients receiving therapy.';
const measuredTime='The week 6 temperature value was the primary surrogate endpoint.';
const measuredQ=Q.resolve({rows:[{page:1,text:measuredTime}],aims:[{text:measureGoal,quote:measureGoal,role:'aim',page:2}]});
assert.match(measuredQ.text,/week 6 temperature value/);
assert.equal(measuredQ.sources[0].quote,measuredTime.slice(0,-1));
const objectiveWith=(text,extras=[],title='')=>Q.resolve({title,
  rows:[{text:title,page:1},{text,page:1},...extras.map(text=>({text,page:2}))],
  aims:[{text,quote:text,page:1,role:'aim'}]});
const surgicalAim='This research was designed to investigate the use of DRI to predict recovery in patients undergoing surgery.';
const timing=['The disease risk index (DRI) was assessed. High preoperative DRI scores predicted recovery.'];
const timed=objectiveWith(surgicalAim,timing);
assert.match(timed.text,/Can the preoperative disease risk index predict/);
assert.equal(timed.sources[0].quote,'preoperative DRI scores');
assert.doesNotMatch(objectiveWith(surgicalAim,[...timing,'Postoperative DRI was also measured.']).text,/preoperative|postoperative/i);
const trialObjective='The study aimed to evaluate the effectiveness of the exercise program, implemented among adolescents, in reducing back pain and discomfort.';
const trialHeading='Effects of exercise on chronic back pain among adolescents: a randomized controlled trial';
assert.match(objectiveWith(trialObjective,[],trialHeading).text,/reducing chronic back pain/);
assert.doesNotMatch(objectiveWith(trialObjective,[],trialHeading.replace('adolescents','adults')).text,/reducing chronic/);
const pairObjective='The purpose of our study was to compare the effectiveness of RE and Senso in reducing errors during data collection.';
const variants=['Le dispositif sensoriel (Senso).','Remote equipment (RE) and sensorium (Senso) were compared.'];
assert.match(objectiveWith(pairObjective,variants).text,/and sensorium compare/);
assert.match(objectiveWith(pairObjective,[...variants,'Remote equipment (RE) and sensometry (Senso)']).text,/and Senso compare/);

// Independent layouts and vocabulary. A source match alone would also pass
// for the wrong endpoint, an author affiliation, or a cited study's objective.
const intent=require('../dist/research-intent.js');
const study=(title,lines)=>{
  const rows=lines.map(text=>({text,page:1}));
  const passages=D.sentences(rows);
  const data=D.local({title,rows,passages,figures:[],sections:[]});
  return {passages,aim:data.children.find(n=>n.key==='aim')?.children||[],q:D.paperQuestion({rows,title,titleConfirmed:true})};
};
const survey=study('Perceptions of flooding in coastal towns',[
  'Department of Geography, University of Example',
  'This paper examines how people respond to flooding in coastal communities.',
  'Specifically, we explore whether access to transport influences evacuation decisions among local households.'
]);
assert(survey.passages[0].text.startsWith('This paper'));
assert.match(survey.aim[0].text,/access to transport/);
assert.match(survey.q.text,/access to transport influences evacuation decisions/);
const endpoint='The primary objective of this pilot randomized trial was to determine the preliminary effectiveness of home visits on daily activity compared with usual care.';
const studyTrial=study('Home visits improve quality of life: A randomized trial',[
  'Abstract',endpoint,'Secondary aims were to assess whether effects were modified by gender or employment.'
]);
assert.match(studyTrial.q.text,/usual care.*home visits.*daily activity/i);
assert.doesNotMatch(studyTrial.q.text,/quality of life/);
assert.equal(studyTrial.aim[0].quote,endpoint);
const previous='A new algorithm was proposed by Chen et al. 31 The two main objectives of this study were speed and safety.';
const own={text:'We evaluated a navigation system in ocean currents.',role:'aim',quote:'We evaluated a navigation system in ocean currents.',page:1};
const base={aims:[own],background:[]};
intent.refine(base,{rows:[],passages:[{text:previous,page:2,section:'introduction'}],title:'Evaluating navigation systems'});
assert.equal(base.aims[0],own);
const tool=study('Orbits: A numerical tool for dynamics',['Abstract','Statement of Need Orbits is a Julia package designed for fast modeling of planetary orbits.']);
assert.match(tool.q.text,/planetary orbits be modeled efficiently/);
assert.equal(tool.aim[0].role,'scope');
assert.match(study('How winds affect coastal erosion',['Introduction']).q.text,/How do winds affect coastal erosion/);
console.log('PASS independent aims, trial endpoints, author attribution and software questions');
const rq1='How do winter rainfall and groundwater levels vary across regions?';
const rq2='Does urban development affect rainfall patterns?';
const rq3='What explains the observed groundwater levels?';
const listed={aims:[],background:[]},surveyTitle='Winter rainfall and groundwater levels';
const listedRows=[
  {page:2,text:'We address the following research questions.'},
  {page:2,text:'1. '+rq1+' 2. '+rq2},
  {page:3,text:'3. '+rq3}
];
intent.refine(listed,{title:surveyTitle,rows:listedRows,passages:[]});
assert.deepEqual(listed.aims.map(n=>[n.page,n.quote]),[[2,rq1],[2,rq2],[3,rq3]]);
assert.equal(D.paperQuestion({title:surveyTitle,titleConfirmed:true,rows:listedRows}).text,rq1);
for(const prefix of ['In a previous study we posed the following research questions:', 'Survey questions:']){
  const old={aims:[],background:[]};
  intent.refine(old,{title:surveyTitle,rows:[{page:1,text:prefix+' (1) '+rq1}],passages:[]});
  assert.equal(old.aims.length,0);
}
assert(intent.negativeResult('Analysis of survey responses revealed 16 challenges faced by learners.'));
const audience=study('Effect of packaging on purchases for children',['Abstract',
  'This study aimed to assess the impact of packaging on caregivers’ purchases of fruit for children.']);
assert.match(audience.q.text,/on caregivers’ purchases of fruit for children/);
console.log('PASS question lists, page continuation, cited studies, buyer and beneficiary');
const comparison='What differences in drought exposure (wet vs. dry seasons) are observed across regions?';
const set={aims:[],background:[]};
intent.refine(set,{title:surveyTitle,rows:[{page:1,text:'Our research questions are: RQ1: '+rq1+' RQ2: '+comparison}],passages:[]});
assert.equal(set.aims[1].quote,comparison);
const limited='Only few of these longitudinal studies were performed in coastal communities.';
const evidence={aims:[],background:[]};
const gapRows=[{text:'Introduction',page:1},{text:limited,page:1}];
intent.refine(evidence,{title:surveyTitle,rows:gapRows,passages:D.sentences(gapRows)});
assert(evidence.background.some(n=>n.role==='gap'&&n.quote===limited&&n.page===1));
const dualTask=study('A unified framework for multispectral mapping',[
  'Abstract',
  'In this paper, we propose a unified framework for elevation mapping and land mapping, under the assumption that only data for the latter are available.'
]);
assert.match(dualTask.q.text,/using only data for land mapping\?$/);
const inline=study('Variation in song rate across bird populations',[
  'Introduction',
  'The objective of this study was to identify factors that explain variation in song rate across bird populations.',
  'We aimed to answer the following questions: Are food supplies related to i) song rate and ii) migration timing?',
  'Further, iii) are those patterns seasonal, and iv) are they influenced by habitat?'
]);
assert.match(inline.q.text,/Which factors are associated with variation in song rate/);
assert.equal(inline.aim.filter(a=>a.listed&&a.quote.includes(')')).length,2);
const marine=study('Habitat structure and movement',[
  'Introduction',
  'Against this background, we aim to examine the relationship between local rainfall and movement patterns in coastal communities.',
  'We address the following questions: (i) How does rainfall vary across study sites? (ii) Is distance associated with elevation?'
]);
assert.equal(marine.aim.filter(a=>a.listed).length,2);
assert.match(marine.q.text,/relationship between local rainfall and movement patterns/);
const population=study('Correlates of participation among older adults',[
  'The purpose of this study was to identify the behavioral and environmental correlates of participation among older adults.'
]);
assert.match(population.q.text,/associated with participation among older adults/);
const factorsStudy=study('Economic trends across regions',[
  'The aim of this study was to assess the association between regional income and education, debt and savings, to understand how these variables are related.'
]);
assert.equal(factorsStudy.q.text,'What is the relationship between regional income and education, debt and savings?');
const brokenRows=[{page:1,text:'Introduction'},{page:1,text:'Regional data on seasonal rainfall'},
  {page:2,text:'across highland communities are limited in northern countries. Other evidence follows.'}];
const crossPage={aims:[],background:[]};
intent.refine(crossPage,{title:'Regional rainfall in highland communities',rows:brokenRows,passages:D.sentences(brokenRows)});
assert.equal(crossPage.background[0].sources[0].page,2);
assert.equal(crossPage.background[0].quote,brokenRows[1].text);
const separated=study('Development of reading and vocabulary',[
  'Introduction',
  'We aim to assess whether home reading affects language development in school.',
  'Our study aimed to address this research gap.',
  'Two research questions were presented below. Q1: How do books at home affect reading? Q2: Do scores vary with age?'
]);
assert.equal(separated.aim.filter(a=>a.listed).length,2);
assert(!separated.aim.some(a=>a.text.includes('address this research gap')));
const weatherData=study('Measurement quality',[
  'The objective of this paper is to extract relevant information from rainfall data and identify problems that can arise when fitting seasonal models.'
]);
assert.equal(weatherData.q.text,'What relevant information can be extracted from rainfall data, and what problems can arise when fitting seasonal models?');
const languageTask=study('Rule-Based Entity Detection and Classification',[
  'Rule-Based Entity Detection and Classification',
  'Introduction',
  'We focus on the detection and classification of named entities.'
]);
assert.equal(languageTask.q.text,'How can a rule-based approach detect and classify named entities?');
assert.equal(languageTask.q.sources[0].quote,'Rule-Based Entity Detection and Classification');
const frequent='The aim of this study was to determine whether daily walking is associated with increased activity in adults.';
assert(!/same individual/.test(study('Walking and activity',[frequent]).q.text));
const pairedActivity=study('Walking and activity',[frequent,'Daily walking and activity were recorded on different days for the same participant.']);
assert.match(pairedActivity.q.text,/^Within the same individual, is daily walking associated/);
assert.match(pairedActivity.q.sources[0].quote,/same participant/);
assert.match(pairedActivity.q.sources[0].quote,/participant\.$/);
require('./research-intent-contrast.cjs');
