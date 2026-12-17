import assert from 'node:assert/strict';
import {mapChinese} from '../dist/scientific-translation.js';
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
// Figure titles follow fixed patterns. Each part is translated on its own and composed in Chinese order.
const parts={'MNIST data':'MNIST 数据','affinities':'亲和力','UMAP embeddings':'UMAP 嵌入','effective repulsion':'有效排斥力','single-cell RNA-seq developmental data':'单细胞 RNA-seq 发育数据'};
const partwise=async text=>{if(!(text in parts))throw Error('Unexpected whole-title request: '+text);return parts[text]};
assert.equal(await mapChinese('Attraction-repulsion spectrum for the MNIST data',partwise),'MNIST 数据的吸引力与排斥力谱');
assert.equal(await mapChinese('The role of affinities in t-SNE',partwise),'亲和力在 t-SNE 中的作用');
assert.equal(await mapChinese('The effect of edge repulsion in ForceAtlas2',partwise),'ForceAtlas2 中边排斥力的影响');
assert.equal(await mapChinese('The effect of negative sampling rate on UMAP embeddings',partwise),'负采样率对 UMAP 嵌入的影响');
assert.equal(await mapChinese('Nearest neighbors recall as a function of ρ',partwise),'最近邻召回率随 ρ 的变化');
assert.equal(await mapChinese('Barnes–Hut UMAP without negative sampling',partwise),'不使用负采样的 Barnes–Hut UMAP');
assert.equal(await mapChinese('Estimating the effective repulsion in UMAP',partwise),'估计 UMAP 中的有效排斥力');
assert.equal(await mapChinese('Neighbor embeddings of the single-cell RNA-seq developmental data',partwise),'单细胞 RNA-seq 发育数据的邻域嵌入');
parts['various simplifications']='各种简化';
assert.equal(await mapChinese('UMAP with various simplifications',partwise),'带有各种简化的 UMAP');
assert.equal(await mapChinese('Simulated data emulating a developmental trajectory',partwise),'模拟发育轨迹的仿真数据');
// A variable named a is not an article, and a relation stays one unit when the translator drops part of it.
const relationSource='Default UMAP with a ≈ 1.6 and b ≈ 0.9 and LE initialization';
const pieces={'Default':'默认','with':'，其中','and':'和','initialization':'初始化'};
const lossy=async text=>text===relationSource?'默认 UMAP 为 ≈ 1.6 和 b ≈ 0.9 和 LE 初始化':pieces[text.trim()]??(()=>{throw Error('Unexpected fragment: '+text)})();
const kept=await mapChinese(relationSource,lossy);
assert.match(kept,/a ≈ 1\.6/);assert.match(kept,/b ≈ 0\.9/);
assert.match(await mapChinese('The value is positive iff point i is a neighbor of point j.',async()=>'当点 I 是点 j 的邻居时，如果并且只如果该值为正。'),/当且仅当.*点 i |点 i .*当且仅当/);
assert.equal(await mapChinese('The same as in (c), but with \uFFFD = 1',async()=>'与 (c) 相同，但与 = 1 相同'),'与 (c) 相同，但 \uFFFD = 1');
// A sentence with a verb is not a title pattern, and Han text is spaced from Latin names.
assert.equal(await mapChinese('The role of ILC2s in recovery is unknown.',async()=>'ILC2s在恢复中的作用尚不清楚。'),'ILC2s 在恢复中的作用尚不清楚。');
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
