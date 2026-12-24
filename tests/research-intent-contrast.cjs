const assert=require('node:assert/strict');
const intent=require('../dist/research-intent.js');
const passage=(text,page=2)=>({text,page,section:'introduction'});
const evidence=(p,role)=>({...p,quote:p.text,role,check:'source'});
function run(title,passages,background=[],aims=[]){
  return intent.refine({background,aims},{rows:passages,passages,title,review:false});
}

const broad=passage('It is unknown whether longer daylight is associated with faster growth.');
const detailed=passage('It is unclear whether the daylight effect reflects between-group differences in nutrition or whether within-group growth changes during longer days.');
const contrast=run('Daylight and growth',[broad,detailed],[broad,detailed].map(p=>evidence(p,'gap')));
assert.deepEqual(contrast.background.map(x=>x.quote),[detailed.text,broad.text]);
assert.equal(contrast.background[0].page,2);

const validation={text:'Existing approaches are widespread, but independent validation is not routinely conducted beforehand.',page:1,section:''};
const poll=passage('There is no consensus on which standards apply. Most workshop attendees agreed that new standards are needed.');
const outside=passage('An earlier report raised several open questions about regional conditions.');
const other=passage('How do changing conditions affect the availability of fresh water?');
const transition=passage('These questions illustrate the importance of long observation records.');
const own=passage('How reliable are estimates of water availability in rural regions?');
const sample=run('Assessing water availability',[validation,poll,outside,other,transition,own],
  [evidence(poll,'gap')],[evidence(other,'question'),evidence(own,'question')]);
assert.deepEqual(sample.background.map(x=>x.quote),[validation.text]);
assert.deepEqual(sample.aims.map(a=>a.quote),[own.text]);
assert.equal(intent.negativeResult('A simple example is a game in which the outcome is unknown at first.'),true);
assert.equal(intent.negativeResult('There is no consensus on which regional indicators are appropriate.'),false);
assert.equal(intent.negativeResult('It is unknown whether the results apply to children.'),false);

const scope=passage('The coverage of a hand-built dictionary is often limited and includes only a small subset of dialects.');
const explanation=passage('Dialect frequency data are not readily available in the hand-built dictionary.');
const core=run('Dialect classification',[scope,explanation]);
assert.equal(core.background[0].quote,scope.text);
assert.equal(core.background[1].quote,explanation.text);
assert.equal(run('Dialect classification',[{...scope,section:'results'}]).background.length,0);
console.log('Research intent contrast checks passed.');
