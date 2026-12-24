import assert from 'node:assert/strict';
import {mapChinese,translatePassage} from '../dist/scientific-translation.js';
const title='Attraction–Repulsion Spectrum in Neighbor Embeddings';
assert.equal(await mapChinese(title,async()=>{throw Error('Exact terms already known')}),'邻域嵌入中的吸引力与排斥力谱');
const known=async()=>{throw Error('Phrase must be grounded in the supplied terms')};
assert.equal(await mapChinese('We provide a unifying account of neighbor embedding (NE) algorithms.',known),'用统一框架解释邻域嵌入（NE）算法。');
assert.equal(await mapChinese('We study how changing the attractive forces between kNN graph neighbors affects the spectrum of t-SNE embeddings.',known),'考察 t-SNE 的一系列嵌入结果如何随 kNN 图上的近邻点之间的吸引力变化。');
assert.equal(await mapChinese('We examined the role of ILC2s in immune adaptation during the recovery phase post-stroke.',known),'考察 ILC2s 在卒中恢复期免疫适应中的作用。');

const sentence='Intensity increased by 25% in ROI.';
const output=await mapChinese(sentence,async text=>{
  if(text===sentence)return '区域内的强度增加了 52%。';
  if(text==='Intensity increased by')return '强度增加了';
  if(text==='in')return '在';
  throw Error('Unexpected test input '+text);
});
assert.match(output,/强度增加了/);assert.match(output,/25%/);assert.match(output,/ROI/);assert.doesNotMatch(output,/52/);
await assert.rejects(mapChinese('A comparison of two methods.',async value=>value));
console.log('PASS Chinese map text, preserved quantities and identifiers, untranslated prose rejected');

const collapsed=async()=>'比较了骨质疏松症和骨质疏松症。';
collapsed.withTerms=async parts=>parts.filter(p=>typeof p!=='string').map(p=>p.value).join('、')+'。';
assert.match(await mapChinese('Osteoclastogenesis and osteogenesis were evaluated in osteoporosis.',collapsed),/^破骨细胞形成、成骨作用、骨质疏松症/);
const nervous='The two canonical pathways intersect with each other to coordinate cellular communication.';
const translated=await mapChinese(nervous,async()=>'两条佳能通路相交，以协调细胞通信。');
assert.match(translated,/经典通路发生交叉作用，以协调细胞间通讯/);
assert.match(await mapChinese('The review identified limited in vivo validation.',async()=>'该综述指出了有限的体内验证。'),/体内验证有限/);
assert.match(await mapChinese('Conformational hijacking of lipoprotein transporter LolDF enables precision antimicrobial activity against Acinetobacter baumannii',known),/劫持脂蛋白转运蛋白 LolDF 的构象.*鲍曼不动杆菌.*精准抗菌作用/);
const scope='This review examines how chemokine-mediated signaling cascades intersect with canonical pathways such as JAK/STAT3, NF-kB, PI3K/Akt, and Wnt/b-catenin to coordinate cellular communication within the bone microenvironment.';
assert.match(await mapChinese(scope,known),/趋化因子介导的信号级联.*JAK\/STAT3、NF-κB、PI3K\/Akt、Wnt\/β-catenin.*经典通路.*骨微环境中的细胞间通讯/);
assert.match(await mapChinese('This review highlights recent progress in therapeutic strategies targeting chemokine axes to mitigate inflammatory bone loss and promote tissue regeneration.',known),/靶向趋化因子轴.*减轻炎症性骨丢失.*促进组织再生/);
assert.equal(await mapChinese('What pharyngeal neuronal mechanisms govern sour taste perception in Drosophila melanogaster?',known),'黑腹果蝇的酸味感知受哪些咽部神经元机制调控？');
assert.match(await mapChinese('How do single-cell RNA sequencing algorithms and single-molecule RNA imaging compare when estimating changes in transcriptional noise?',known),/估计转录噪声的变化.*单细胞 RNA 测序算法.*单分子 RNA 成像.*差异/);
assert.match(await mapChinese('Previous interventions reported higher scores, but not change in anxiety.',async()=>'既往干预报告了评分提高，但焦虑没有变化。'),/但未报告焦虑的变化/);
assert.equal(await mapChinese('There was no change in anxiety.',async()=>'焦虑没有变化。'),'焦虑没有变化。');
assert.equal(await mapChinese('Model errors may expose vulnerabilities.',async()=>'模型错误可能暴露漏洞。'),'模型错误可能暴露漏洞。');
const names={rainfall:'降水量',yield:'产量'};
for(const [x,y,expected] of [['increases','decreases','降水量增加与产量减少'],['decreases','increases','降水量减少与产量增加']]){
  const question='How are '+x+' in rainfall related to '+y+' in yield?';
  assert.equal(await mapChinese(question,async s=>names[s]||'产量决定降水量。'),expected+'有何关联？');
}
console.log('PASS unreported outcomes, literal control cases and opposing directions');
const mockNoun=async s=>({Iran:'伊朗','ceramic bowls':'陶碗',walking:'步行',sleep:'睡眠'})[s]||s;
assert.equal(await mapChinese('What is the function of ceramic bowls of the 4th-3rd centuries BC in the Fars Province (Iran)?',mockNoun),'伊朗 Fars 地区公元前（BC）第4-3世纪的陶碗有何用途？');
assert.equal(await mapChinese('What is the association between walking and sleep in adults aged 24–58 years?',mockNoun),'在24～58岁的成年人中，步行与睡眠有何关联？');
assert.match(await mapChinese('Few field studies on epiphytes have used sensors.',async()=>'很少有表观生物的实地研究使用传感器。'),/附生植物/);
assert.match(await mapChinese('Changes in solute concentrations were observed.',async()=>'观察到舒尔特浓度的变化。'),/溶质浓度/);
console.log('PASS era, range, age, ecological and hydrological terminology');
const portal='We evaluated reports on the website Example.no.';
const clean='我们评估了 Example.no 网站上的报告。';
assert.equal((await translatePassage(portal,'en',async()=>clean)).text,clean);
assert.deepEqual((await translatePassage(portal,'en',async()=>clean.replace('Example.no',''))).issues,['facts']);
assert.deepEqual((await translatePassage(portal.replace('reports','no reports'),'en',async()=>clean)).issues,['facts']);
assert.match(await mapChinese('From what age is mental rotation training effective?',async()=>'心理轮班训练从几岁开始有效？'),/心理旋转训练/);
assert.match(await mapChinese('The transfer of treadmill-induced aftereffects is incomplete.',async()=>'跑步机诱导的后遗症转移是不完整的。'),/后效应/);
assert.match(await mapChinese('We compared canopy temperature before and after leaf-set.',async()=>'我们比较了叶子设置之前和之后的树冠温度。'),/展叶前后/);
assert.match(await mapChinese('To address this problem, we create and release TEST, a contrastive multilingual benchmark encompassing 120 variants from five languages.',async()=>'评测'),/TEST，覆盖五种语言的120种变体/);
