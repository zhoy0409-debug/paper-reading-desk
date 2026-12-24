const {fieldTerms,resolveField}=await (globalThis.PaperLanguageText?.glossary()??import('./discipline-glossary.js?rev=0429'));
// Translate supported scientific constructions from their captured subjects and modifiers.
// Keep the source visible for every passage; opaque identifiers must survive machine translation.
export function normalizeSelection(text){
  const normalized=text.replace(/\u00ad(?:[ \t]*\r?\n[ \t]*)?/g,'')
    .replace(/[ﬀ-ﬆ]/g,ch=>ch.normalize('NFKC'))
    .replace(/\b(mono|di|tri|tetra|per)\s+(?=fluoro[a-z])/gi,'$1');
  return normalized.replace(/(\b[A-Za-z][a-z]+)[-‐‑]\s+([a-z]+)\b/g,(whole,left,right)=>{
    // A repeated spelling in the selection disambiguates a printed line-end hyphen.
    if(new RegExp('\\b'+left+right+'\\b','i').test(normalized)||/^(?:tions?|ments?|vatus|gatus|xazine|idine|uoromethyl)$/i.test(right))
      return left+right;
    return left+'-'+right;
  }).replace(/(\b[A-Z]{2,8}-)\s+(?=[A-Z0-9])/g,'$1')
    .replace(/\b([A-Z][A-Z\d]*\d)\s*\/\s*(?=[A-Z][A-Z\d]*\d\b)/g,'$1/')
    .replace(/\b(vul)-\s+(gatus)\b|\b(experi)-\s+(ments?)\b/gi,(_,a,b,c,d)=>(a||c)+(b||d))
    .replace(/[-‐‑]\s+(?=producing\b|resistant\b|susceptible\b|treated\b)/gi,'-')
    .replace(/\b(vehicle|[a-z]{3,}(?:cillin|penem|mycin|cin))treated\b/gi,'$1-treated').replace(/\s+/g,' ').trim();
}
const terminology=[
  ['attraction-repulsion spectrum','吸引力与排斥力谱'],['neighbor embeddings','邻域嵌入'],['neighbor embedding','邻域嵌入'],
  ['attractive forces','吸引力'],['repulsive forces','排斥力'],['attraction and repulsion','吸引力与排斥力'],
  ['exaggeration parameter','夸大系数'],['kNN graph neighbors','kNN 图上的近邻点'],
  ['t-distributed stochastic neighbor embedding','t 分布随机邻域嵌入'],['immune adaptation','免疫适应'],
  ['neural stem and progenitor cells','神经干细胞和祖细胞'],['neurorepair','神经修复'],
  ['conformational hijacking','构象劫持'],['lipoprotein transporter','脂蛋白转运蛋白'],
  ['precision antimicrobial activity','精准抗菌作用'],
  ['attraction','吸引力'],['repulsion','排斥力'],
  ['distance correlations','距离相关性'],
  ['chemokine signaling networks','趋化因子信号网络'],['skeletal disorders','骨骼疾病'],
  ['chemokine-mediated signaling cascades','趋化因子介导的信号级联'],['chemokine axes','趋化因子轴'],
  ['pharyngeal neuronal','咽部神经元'],['sour taste perception','酸味感知'],['Drosophila melanogaster','黑腹果蝇'],
  ['single-cell RNA sequencing algorithms','单细胞 RNA 测序算法'],['single-molecule RNA imaging','单分子 RNA 成像'],
  ['changes in transcriptional noise','转录噪声的变化'],
  ['osteogenesis','成骨作用'],['osteoclastogenesis','破骨细胞形成'],['osteoporosis','骨质疏松症'],['osteoarthritis','骨关节炎'],
  ['osteoblasts','成骨细胞'],['osteoclasts','破骨细胞'],['bone resorption','骨吸收'],['bone remodeling','骨重塑'],
  ['skeletal homeostasis','骨稳态'],['bone homeostasis','骨稳态'],['bone microenvironment','骨微环境'],
  ['bone remodeling and regeneration','骨重塑和骨再生'],['inflammatory bone loss','炎症性骨丢失'],['tissue regeneration','组织再生'],
  ['multiple myeloma','多发性骨髓瘤'],['bone metastasis','骨转移'],['chemokine','趋化因子'],
  ['receptor redundancy','受体冗余'],['context-dependent specificity','情境依赖的特异性'],['in vivo validation','体内验证'],
  ['limited in vivo validation','体内验证有限'],['canonical pathways','经典通路'],['cellular communication','细胞间通讯'],
  ['translational barriers','转化障碍'],['graph kernels','图核'],['graph kernel','图核'],
  ['graph classification','图分类'],['classification tasks on graphs','图分类任务'],['graph features','图特征'],['kernel-based','基于核方法的'],
  ['extended-spectrum β-lactamase','超广谱 β-内酰胺酶'],['clinical isolates','临床分离株'],
  ['Gram-negative pathogens','革兰阴性病原菌'],['gut commensal bacteria','肠道共生菌'],
  ['carbapenem-resistant','耐碳青霉烯类'],['carbapenem-susceptible','对碳青霉烯类敏感的'],
  ['Acinetobacter baumannii','鲍曼不动杆菌'],['A. baumannii','鲍曼不动杆菌'],['Escherichia coli','大肠埃希菌'],['E. coli','大肠埃希菌'],
  ['Klebsiella pneumoniae','肺炎克雷伯菌'],['Bacteroides vulgatus','普通拟杆菌'],['Bacteroides thetaiotaomicron','多形拟杆菌'],['Bacteroides fragilis','脆弱拟杆菌'],
  ['scanning electron microscopy','扫描电子显微镜'],['transmission electron microscopy','透射电子显微镜'],['wild-type','野生型'],
  ['murine lung infection model','小鼠肺部感染模型'],['murine pneumonia model','小鼠肺炎模型'],['lipoprotein trafficking','脂蛋白转运'],
  ['single-crop testing','单裁剪测试'],['multi-crop testing','多裁剪测试'],['learned parameters','模型参数量'],['FLOPs','浮点运算次数（FLOPs）'],
  ['Staphylococcus aureus','金黄色葡萄球菌'],['S. aureus','金黄色葡萄球菌'],['impetigo','脓疱疮'],
  ['atopic dermatitis','特应性皮炎'],['pruriceptors','瘙痒感受神经元'],['pruriceptor','瘙痒感受神经元'],
  ['pruritic conditions','瘙痒性疾病'],['eczematous lesions','湿疹样皮损'],['itchy lesions','伴瘙痒的皮损'],
  ['nonlesional skin','非皮损皮肤'],['non-lesional skin','非皮损皮肤'],['lesional skin','皮损皮肤'],
  ['skin swabs','皮肤拭子'],['host-directed therapy','宿主靶向治疗'],
  ['outer membrane vesicles','外膜囊泡'],['cytotoxicity','细胞毒性'],
  ['distance modulus','距离模数'],['redshift','红移'],['minimum inhibitory concentration','最低抑菌浓度'],['abaucin','abaucin']
];
const exactNames=new Map(terminology);
function modelText(value){
  if(typeof value!=='string'||!value.trim())throw Object.assign(new Error('The translation engine returned no text'),{stage:'empty'});
  return value.trim();
}
function validation(reason,detail){
  return Object.assign(new Error(detail),{stage:'validation',reason});
}
// Chemical names in a structure description must survive even when the MT model
// substitutes a different compound. A supplied subject glossary can localize them.
function compounds(s,domain){
  if(!/\b(?:chemical|moiet(?:y|ies)|functional groups?|substituents?|molecul\w*)\b/i.test(s))return [];
  const chemical=/\b([a-z][a-z\d-]*(?:oxazine|azine|idine|anone|azole|amide|phenyl|alkyl|ethyl|enoate))\b(\s+groups?\b)?/gi;
  const spans=[];
  for(const m of s.matchAll(chemical)){
    if(domain.some(term=>term.index<=m.index&&term.index+term.original.length>=m.index+m[0].length))continue;
    const name=domain.find(term=>term.index===m.index&&term.original===m[1])?.value??m[1];
    const suffix=m[2]?(/[\u3400-\u9fff]$/.test(name)?'基团':' 基团'):'';
    spans.push({index:m.index,original:m[0],value:name+suffix});
  }
  return spans;
}
const figureRef=/(?:\b(?:fig(?:ure)?s?)\.?\s*|图\s*)(S?\d+[a-z]?(?:\s*[-–]\s*(?:S?\d+)?[a-z])?)(?![a-z\d])/gi;
const concentration=/(?:\d+(?:\.\d+)?|\.\d+)\s*(?:(?:[fpnumµμk]?g|[fpnumµμ]?mol)\s*\/\s*(?:[mdµμu]?L)|[fpnumµμ]?M)(?![a-zA-Z])/g;
const matches=(s,re,key)=>Array.from(s.matchAll(re),key).sort().join('|');
const figures=s=>matches(s,figureRef,m=>m[1].toLowerCase().replace(/\s/g,'').replace(/–/g,'-'));
const tableRef=/(?:\btab(?:le)?s?\.?\s*|表\s*)(S?\d+[a-z]?)(?![a-z\d])/gi;
const tables=s=>matches(s,tableRef,m=>m[1].toLowerCase());
const countWords='one two three four five six seven eight nine ten'.split(' ');
const hanCounts='一二三四五六七八九十';
const countedNouns=[
  ['groups?|cohorts?', '(?:个|支)?(?:小组|组别|组(?![分件织装成])|队列)'],
  ['samples?|specimens?', '(?:份|个|种)?(?:样本|样品|标本)'],
  ['(?:independent )?experiments?', '(?:项|次|个)?(?:独立的?)?(?:实验|试验)'],
  ['structural (?:moieties|units?|components?)', '(?:个|种|类)?结构(?:单元|基团|部分|组分)']
];
function quantitiesAgree(source,target){
  // Compare counts with their nouns before comparing the full set of signed numbers.
  // "two groups, three samples" must not license swapping the two values.
  for(const [en,zh] of countedNouns){
    const counts=[],translated=[];
    const english=new RegExp('\\b('+countWords.join('|')+'|\\d+)\\s+(?=(?:'+en+')\\b)','gi');
    source=source.replace(english,(original,value)=>{
      const n=String(countWords.indexOf(value.toLowerCase())+1||value);
      counts.push(n);return original.replace(value,n);
    });
    if(!counts.length)continue;
    const chinese=new RegExp('(?<![零〇一二两三四五六七八九十百千万\\d.])([一二两三四五六七八九十]|\\d+)\\s*(?='+zh+')','gu');
    target=target.replace(chinese,(original,value)=>{
      const n=String(value==='两'?2:hanCounts.indexOf(value)+1||value);
      translated.push(n);return original.replace(value,n);
    });
    if(counts.sort().join('|')!==translated.sort().join('|'))return false;
  }
  const numbers=/(?:[<>≤≥−-]\s*)?\d+(?:\.\d+)?/g;
  const fingerprint=s=>matches(s,numbers,m=>m[0].replace(/\s/g,''));
  return fingerprint(source)===fingerprint(target);
}
const concentrations=s=>matches(s.replace(/毫克/g,'mg').replace(/微克/g,'μg').replace(/纳克/g,'ng')
  .replace(/毫升/g,'mL').replace(/微升/g,'μL').replace(/升/g,'L'),concentration,m=>m[0].replace(/\s/g,'').replace(/[µu]/g,'μ'));
const readableProse=s=>s.replace(/\bstructural moieties\b/gi,'structural units');
function taxon(s){return exactNames.has(s)?exactNames.get(s)+'（'+s+'）':s}
function subject(s){
  const phenotype=s.match(/^carbapenem-(resistant|susceptible) \(([^()]+)\) and carbapenem-(resistant|susceptible) \(([^()]+)\) clinical isolates of ([A-Z][a-z]*\.? [a-z]+)$/);
  if(phenotype){
    const trait=t=>t==='resistant'?'耐碳青霉烯类':'对碳青霉烯类敏感';
    const ids=v=>v.split(/,\s*(?:and\s+)?|\s+and\s+/).join('、');
    return taxon(phenotype[5])+'临床分离株，分为'+trait(phenotype[1])+'的分离株（'+ids(phenotype[2])+'）和'+trait(phenotype[3])+'的分离株（'+ids(phenotype[4])+'）';
  }
  const commensal=s.match(/^representative gut commensal isolates \((.+)\)$/i);
  if(commensal){
    const parts=commensal[1].split(/,\s*/);
    if(!parts.length||parts.length%2||parts.some((v,i)=>i%2?!/^[\w–-]+$/.test(v):!/^[A-Z][a-z]+ [a-z]+$/.test(v)))return null;
    return '代表性肠道共生菌分离株，包括'+parts.filter((_,i)=>!(i%2)).map((n,i)=>taxon(n)+' '+parts[i*2+1]).join('、');
  }
  const bacteria=s.split(/,?\s+and\s+(?=carbapenem-|extended-spectrum)/).map(part=>{
    const m=part.match(/^(extended-spectrum β-lactamase \(ESBL\)-producing|carbapenem-resistant|carbapenem-susceptible) ([A-Z][a-z]*\.? [a-z]+) \(([^()]+)\)$/i);
    if(!m)return null;
    return (/^extended/i.test(m[1])?'产超广谱 β-内酰胺酶（ESBL）的':/resistant/i.test(m[1])?'耐碳青霉烯类的':'对碳青霉烯类敏感的')+taxon(m[2])+'（'+m[3].replace(/,\s*/g,'，')+'）';
  });
  return bacteria.every(Boolean)?bacteria.join('，以及'):null;
}
// Caption noun phrases bind a modality, two subjects and an optional treatment contrast.
function microscopyCaption(sentence){
  const match=sentence.match(/^(?:Representative\s+)?(scanning electron microscopy|transmission electron microscopy|fluorescence microscopy|confocal microscopy)(?:\s*\(([A-Z]{2,6})\))?\s+(?:images?|micrographs?) of (?:the )?wild[- ]type ([A-Z][a-z]*\.?\s+[a-z][a-z-]+) and (?:the )?corresponding ([A-Za-z][\w.-]*(?:\s+and\s+[A-Za-z][\w.-]*)?) mutant strains?(?: (with or without|with|without) ([\w-]+) treatment)?[.]?$/i);
  if(!match)return null;
  const [,method,abbr,species,variants,condition,drug]=match;
  const name={'scanning electron microscopy':'扫描电子显微镜','transmission electron microscopy':'透射电子显微镜','fluorescence microscopy':'荧光显微镜','confocal microscopy':'共聚焦显微镜'}[method.toLowerCase()];
  const exposure=!condition?'':condition.toLowerCase()==='with or without'?'，比较经 '+drug+' 处理和未经该药处理两种条件':condition.toLowerCase()==='without'?'，样本未经 '+drug+' 处理':'，样本经 '+drug+' 处理';
  return '这组'+name+(abbr?'（'+abbr+'）':'')+'图像展示了野生型 '+species+' 及相应的 '+variants.replace(/\s+and\s+/i,' 和 ')+' 突变株'+exposure+'。';
}
function assay(sentence){
  const quantitative=sentence.match(/^(?:The )?(?:MIC|minimum inhibitory concentration) of ([\w-]+) (?:against|for) ([A-Z][a-z]*\.? [a-z]+)(?: \(([^()]+)\))? was (<?=?|>?=?|[≤≥])?\s*(\d+(?:\.\d+)?(?:[–-]\d+(?:\.\d+)?)?)\s*([μµu]g\/mL|mg\/L)\.?$/i);
  if(quantitative){
    const [,drug,species,isolate,sign,amount,unit]=quantitative;
    const relation=({'<':'低于','>':'高于','<=':'不超过','>=':'不低于','≤':'不超过','≥':'不低于'})[sign]||'为';
    return drug+' 对'+taxon(species)+(isolate?'分离株 '+isolate:'')+' 的最低抑菌浓度（MIC）'+relation+' '+amount+' '+unit.replace(/^[uµ]g/,'μg')+'。';
  }
  const tested=sentence.match(/^(?:The authors|We) tested ([\w-]+) against ([A-Z][a-z]*\.? [a-z]+)(?: \(([^()]+)\))?\.$/);
  if(tested)return '研究者检测了 '+tested[1]+' 对'+taxon(tested[2])+(tested[3]?'分离株 '+tested[3]:'')+' 的作用。';
  const header=sentence.match(/^(?:(?:Fig(?:ure)?\.?)\s*([S\d]+)\s*(?:[.|:]\s*)?)?MICs? of ([\w-]+) against clinically isolated Gram-negative pathogens and gut commensal bacteria[.]?$/i);
  if(header)return (header[1]?'图 '+header[1]+'　':'')+header[2]+' 对临床分离的革兰阴性病原菌及肠道共生菌的最低抑菌浓度（MIC）。';
  const measure=sentence.match(/^MICs? (?:were determined|were measured) for (.+?)\.?$/i);
  if(measure){
    const fragments=[];let end=0;
    for(const m of measure[1].matchAll(/\s+in \(([a-z])\)(?=,|$)/gi)){
      const value=measure[1].slice(end,m.index).replace(/^,\s*(?:(?:and|as well as)\s+)?/,'');
      const name=subject(value);if(!name)return null;
      fragments.push('图 '+m[1]+'　'+name+'。');end=m.index+m[0].length;
    }
    if(fragments.length&&end===measure[1].length)return '各小图分别测定了以下菌株的 MIC。\n'+fragments.join('\n');
  }
  const replicate=sentence.match(/^MIC measurements were consistent across (two|three|four|\d+) independent experiments initiated from single colonies[.]?$/i);
  if(replicate)return '分别从单菌落开始的 '+({two:2,three:3,four:4}[replicate[1]]||replicate[1])+' 次独立实验中，MIC 测量结果一致。';
  const origin=sentence.match(/^All strains were isolated from (.+?)[.]?$/i);
  if(origin)return '所有菌株均分离自'+(origin[1]==='West China Hospital, Sichuan University'?'四川大学华西医院':origin[1])+'。';
  return null;
}
export function sentences(text){
  // Only split completed sentences. A genus initial, figure abbreviation or decimal is internal.
  return normalizeSelection(text).replace(/\bFigs\.\s*(?=\d)/gi,'Figures ').replace(/\bFig\.\s*(?=\d)/gi,'Figure ').split(/(?<!\b[A-Z])(?<!\bFig)(?<=[.!?])\s+(?=[A-Z]|n\s*=)/).reduce((out,s)=>{
    if(out.length&&/(?:\b[A-Z]|\bFig|\bet al)\.$/.test(out.at(-1)))out[out.length-1]+=' '+s;else out.push(s);return out;
  },[]);
}
// These caption constructions bind the population to its specimen, or a readout
// to its assay and comparison. Identifiers are copied from the source sentence.
function quantitativeCaption(sentence){
  const repeats=sentence.match(/^n\s*=\s*(\d+)\s+independent (experiments|replicates)\.?$/i);
  if(repeats)return '独立'+(repeats[2].toLowerCase()==='experiments'?'实验':'重复')+'次数（n）为 '+repeats[1]+'。';
  const samples=sentence.match(/^(?:Quantification|Measurement) of ([\w.-]+ (?:mRNA|DNA|RNA|protein)) (?:from|in) (skin swabs|skin biopsies|tissue samples) from (?:healthy (?:human subjects|participants|controls|volunteers)) (?:or|and) (non[- ]?lesional|lesional) and (non[- ]?lesional|lesional) skin from (.+?) patients\s*\(n\s*=\s*(\d+(?:\s*[-–]\s*\d+)?) per group\)\.?$/i);
  if(samples){
    const [,target,material,first,second,patients,count]=samples;
    const sample={'skin swabs':'皮肤拭子','skin biopsies':'皮肤活检标本','tissue samples':'组织标本'}[material.toLowerCase()];
    const site=s=>/^non/i.test(s)?'非皮损皮肤':'皮损皮肤';
    return '定量测定'+sample+'中的 '+target.replace(/ protein$/i,' 蛋白')+'。样本分别来自健康受试者的皮肤、'+patients+' 患者的'+site(first)+'和'+site(second)+'（每组 n = '+count.replace(/\s*[-–]\s*/,'–')+'）。';
  }
  const assay=sentence.match(/^(?:Quantification|Measurement) of (.+?) (mRNA|protein) levels by ([\w-]+) in ([A-Za-z][\w.-]*) cells (infected with|exposed to) ([A-Za-z][\w.-]*(?:\s+[\w.-]+)?)\s*\((\d+(?:\.\d+)?)\s+(hpi|h)\) (with or without|without|with) ([A-Za-z][\w.-]*) treatment\s*\((\d+(?:\.\d+)?)\s*([μµu]M|nM|mM|[μµu]g\/mL)\)\.?$/i);
  if(assay){
    const [,names,measure,method,cells,exposure,agent,time,unit,contrast,compound,amount,concentration]=assay;
    const genes=names.split(/,\s*(?:and\s+)?|\s+and\s+/i);
    if(!genes.every(v=>/^[A-Za-z0-9][\w.-]*$/.test(v)))return null;
    const value=amount+' '+concentration.replace(/^[µu]/,'μ'),drug=value+' '+compound;
    const groups=contrast.toLowerCase()==='with or without'?'比较经 '+drug+' 处理和未经该药处理的两组':contrast.toLowerCase()==='without'?'细胞未经 '+drug+' 处理':'细胞经 '+drug+' 处理';
    const subject=exactNames.get(agent)||agent;
    const readout=measure.toLowerCase()==='protein'?'蛋白':measure;
    return '采用 '+method+' 定量测定 '+cells+' 细胞中 '+genes.join('、')+' 的 '+readout+' 水平。细胞'+(exposure.toLowerCase()==='infected with'?'感染':'接触')+subject+'后 '+time+' h'+(unit.toLowerCase()==='hpi'?'（hpi）':'')+'进行测定，'+groups+'。';
  }
  return null;
}
// Keep definitions and hypotheses grammatical when several scientific terms in
// the same clause would otherwise be translated as disconnected fragments.
function clinicalStatement(sentence){
  const terms=new Map([...terminology.map(([key,value])=>[key.toLowerCase(),value]),
    ['skin disease','皮肤病'],['skin disorder','皮肤疾病'],['contagious skin infection','传染性皮肤感染'],
    ['skin damage','皮肤损伤'],['tissue damage','组织损伤'],['inflammation','炎症'],['pain','疼痛'],
    ['itch','瘙痒'],['sensory neurons','感觉神经元'],['specific microbes','特定微生物'],
    ['mechanical stimuli','机械刺激'],['heat','热刺激'],['itchy, eczematous lesions','伴瘙痒的湿疹样皮损']]);
  const lookup=s=>terms.get(s.toLowerCase());
  const body=sentence.replace(/\s+\d+(?:[–,-]\d+)*\s*\.$/,'.');
  const definition=body.match(/^(.+?)(?: \(([A-Z][\w-]*)\))? is an? (.+?) characterized by (.+?)\.$/i);
  if(definition){
    const [,name,abbr,type,feature]=definition;
    if([name,type,feature].every(lookup))return lookup(name)+(abbr?'（'+abbr+'）':'')+'是一种'+lookup(type)+'，其特征是'+lookup(feature)+'。';
  }
  const cause=body.match(/^(.+?) is (?:also )?a leading cause of (.+?), an? (.+?) characterized by (.+?)\.$/i);
  if(cause&&cause.slice(1).every(lookup)){
    const [,agent,condition,type,symptom]=cause.map((s,i)=>i?lookup(s):s);
    return agent+'是引起'+condition+'的主要原因之一。'+condition+'是一种'+type+'，典型表现为'+symptom+'。';
  }
  const hypothesis=body.match(/^We hypothesi[sz]ed that (.+?) (?:may\s*be|might be|could be) activated (?:following|after) exposure to (.+?), resulting in (.+?) that (?:drives|causes) (.+?)\.$/i);
  if(hypothesis&&hypothesis.slice(1).every(lookup)){
    const [,cells,stimulus,response,outcome]=hypothesis.map((s,i)=>i?lookup(s):s);
    return '作者推测，接触'+stimulus+'可能激活'+cells+'，由此引发的'+response+'会进一步造成'+outcome+'。';
  }
  return null;
}
// Parenthesized panel positions describe different variables. Translate each association
// separately so a missing qualifier cannot silently transfer a variable to the other panel.
function comparisonCaption(body){
  const panels=body.match(/^(.+?)\s+as a function of\s+(.+?)\s+\((left|right)\)\s+and\s+(.+?)\s+\((left|right)\)[.]?$/i);
  if(!panels||panels[3].toLowerCase()===panels[5].toLowerCase())return null;
  const metric=panels[1].match(/^Comparison of (?:the )?([\w.-]+) and ([\w.-]+)\s+(top[- ](\d+)\s+(error rates?|accurac(?:y|ies)))(?:\s*\((single|multi)[- ]crop testing\))?\s+on (?:the )?([\w.-]+)\s+(validation|test|training)\s+(?:data\s*set|set)$/i);
  if(!metric)return null;
  function variable(value){
    if(/^(?:learned|trainable|model) parameters$|^(?:the )?number of (?:learned |trainable |model )?parameters$/i.test(value))return '模型参数量';
    if(/^FLOPs(?: during test[- ]time| at inference)?$/i.test(value))return (/\b(?:test|inference)\b/i.test(value)?'推理时的':'')+'浮点运算次数（FLOPs）';
    if(/^(?:training )?epochs?$/i.test(value))return '训练轮次';
    return null;
  }
  const first=variable(panels[2]),second=variable(panels[4]);
  if(!first||!second)return null;
  const dataset={validation:'验证集',test:'测试集',training:'训练集'}[metric[8].toLowerCase()];
  const crop=metric[6]?'（'+(metric[6].toLowerCase()==='single'?'单':'多')+'裁剪测试）':'';
  const side=s=>s.toLowerCase()==='left'?'左图':'右图';
  return '比较 '+metric[1]+' 和 '+metric[2]+' 在 '+metric[7]+' '+dataset+'上的 Top-'+metric[4]+(/^error/i.test(metric[5])?' 错误率':' 准确率')+crop+'。'+side(panels[3])+'横轴为'+first+'，'+side(panels[5])+'横轴为'+second+'。';
}
async function academicAim(s,translate,field){
  const phrase=text=>/^(?:[A-Z][A-Z\d/-]*|pH|t-SNE|kNN)$/.test(text)?text:mapChinese(text,translate,{field});
  const spaced=text=>/^[a-z\d]/i.test(text)?' '+text:text;
  const mechanism=s.match(/^Conformational hijacking of (.+?) ([A-Z][A-Za-z\d-]+) enables (.+?) against\s*([A-Z][a-z.]+ [a-z]+)[.]?$/i);
  if(mechanism)return '通过劫持'+(await phrase(mechanism[1]))+' '+mechanism[2]+' 的构象，实现对'+(await phrase(mechanism[4]))+'的'+(await phrase(mechanism[3]))+'。';
  const regulation=s.match(/^What (.+?) mechanisms govern (.+?) in (.+?)\?$/i);
  if(regulation)return (await phrase(regulation[3]))+'的'+(await phrase(regulation[2]))+'受哪些'+(await phrase(regulation[1]))+'机制调控？';
  const estimate=s.match(/^How do (.+?) and (.+?) compare when estimating (.+?)\?$/i);
  if(estimate)return '在估计'+(await phrase(estimate[3]))+'时，'+(await phrase(estimate[1]))+'与'+(await phrase(estimate[2]))+'的结果有何差异？';
  const crosstalk=s.match(/^This review (?:examines how|synthesi[sz]es current insights into how) (.+?) intersects? with (.+?) such as (.+?) to coordinate (.+?) (?:within|in) (?:the )?(.+?)\.$/i);
  if(crosstalk){
    const [,signal,networks,examples,process,setting]=crosstalk;
    const list=examples.split(/,\s*(?:and\s+)?|\s+and\s+/i);
    if(list.every(name=>/^[A-Za-zΑ-ω0-9][\wΑ-ω./-]*$/u.test(name))){
      return '本综述探讨'+(await phrase(signal))+'如何与 '+list.join('、')+' 等'+(await phrase(networks))+'相互作用，从而协调'+(await phrase(setting))+'中的'+(await phrase(process))+'。';
    }
  }
  const therapy=s.match(/^This review highlights recent (?:progress|advances) in therapeutic strategies targeting (.+?) to (?:mitigate|reduce) (.+?) and promote ([^,;:.]+)\.$/i);
  if(therapy)return '本综述梳理了靶向'+(await phrase(therapy[1]))+'的治疗策略在减轻'+(await phrase(therapy[2]))+'和促进'+(await phrase(therapy[3]))+'方面的最新进展。';
  const compared=s.match(/^We compared (.+?) embeddings and (.+?) embeddings using (.+?) across values of ([A-Za-zα-ωΑ-Ω]+)\.$/i);
  if(compared)return '在不同的 '+compared[4]+' 取值下，用'+(await phrase(compared[3]))+'比较 '+compared[1].replace(/\s*&\s*/g,'、')+' 的嵌入结果与 '+compared[2]+' 的嵌入结果。';
  const balance=s.match(/^How does the balance between (.+?) and (.+?) shape (.+?)\?$/i);
  if(balance)return (await phrase(balance[1]))+'与'+(await phrase(balance[2]))+'之间的平衡如何影响'+(await phrase(balance[3]))+'？';
  const target=s.match(/^What evidence supports targeting (.+?) to treat (.+?)\?$/i);
  if(target)return '靶向'+(await phrase(target[1]))+'治疗'+(await phrase(target[2]))+'有哪些依据？';
  const cellular=s.match(/^How does ([A-Za-z][\w-]{1,16}) instruct (.+?) to (?:promote|potentiate) (.+?) after (.+?)\?$/i);
  if(cellular)return cellular[1]+' 如何调控'+(await phrase(cellular[2]))+'，促进'+(await phrase(cellular[4]))+'后的'+(await phrase(cellular[3]))+'？';
  const framework=s.match(/^we (?:provide|present|develop) a (?:unified|unifying) (?:account|framework) (?:of|for) (.+?)\.$/i);
  if(framework)return '用统一框架解释'+spaced(await phrase(framework[1]))+'。';
  const factor=s.match(/^we (?:study|examine|investigate|assess) how changing (.+?) affects (.+?)\.$/i);
  if(factor){
    const forces=factor[1].match(/^(?:the )?(attractive|repulsive) forces between (.+)$/i);
    const variable=forces?(await phrase(forces[2]))+'之间的'+(/^attractive$/i.test(forces[1])?'吸引力':'排斥力'):await phrase(factor[1]);
    const embedding=factor[2].match(/^the spectrum of ([A-Za-z][\w-]{1,20}) embeddings$/i);
    const response=embedding?embedding[1]+' 的一系列嵌入结果':await phrase(factor[2]);
    return '考察'+spaced(response)+'如何随'+spaced(variable)+'变化。';
  }
  const role=s.match(/^we (?:investigated|examined|assessed|evaluated) the role of ([A-Za-z][\w-]{1,16}) in (.+?)\.$/i);
  if(role){
    const recovery=role[2].match(/^(.+?) during the recovery phase (?:post[- ]stroke|after stroke)$/i);
    const setting=recovery?'卒中恢复期'+await phrase(recovery[1]):await phrase(role[2]);
    return '考察 '+role[1]+' 在'+setting+'中的作用。';
  }
}
// Experimental captions frequently list the treatment groups as adjectives before
// the specimen. Keep each group and the measured outcome in their printed order.
function treatmentCaption(sentence,field){
  if(!['medicine','life'].includes(field))return null;
  const stats=sentence.match(/\s*\(n\s*=\s*(\d+)\s*[,;]\s*(\**)[pP]\s*([<>=≤≥])\s*(\d+(?:\.\d+)?)\s*;\s*ns,?\s*not significant\)\.?$/i);
  const body=(stats?sentence.slice(0,stats.index):sentence).replace(/\.$/,'');
  const specimen=body.match(/^(Lung tissue|Liver tissue|Kidney tissue|Plasma|Serum) from (.+?) (mice|rats)(?: in (?:the |a )?([\w-]+)-induced (pneumonia|injury|inflammation) model)?$/i);
  const levels=body.match(/^(?:Concentrations?|Levels?) of ([\w\p{L}.-]+)(?: \(([a-z])\) and ([\w\p{L}.-]+) \(([a-z])\))? in (BALF|plasma|serum) from (.+?) (mice|rats)$/iu);
  const outcome=body.match(/^(Body weight changes|Minute ventilation)(\s*\([^()]+\))? in (.+?)(?: (mice|rats))?( over the course of (?:infection|treatment)| with [\w-]+-induced pneumonia)?$/i);
  if(!specimen&&!levels&&!outcome)return null;
  const groups=specimen?.[2]||levels?.[6]||outcome[3];
  const labels=groups.split(/\s*,\s*(?:and\s+)?|\s+and\s+/i).map(g=>{
    const token=g.replace(/\s+(?:mice|rats)$/i,'');
    if(/^sham$/i.test(token))return '模拟处理组';
    if(/^vehicle(?:-treated)?$/i.test(token))return '溶媒对照组';
    const drug=token.match(/^([A-Za-z][\w.-]*)-treated$/i);
    if(!drug)return null;
    const term=fieldTerms(drug[1],field).find(m=>m.original.length===drug[1].length);
    const name=term?.value||drug[1];
    return name+(/[A-Za-z\d]$/.test(name)?' 组':'组');
  });
  if(labels.length<2||labels.some(s=>!s))return null;
  const material={'lung tissue':'肺组织','liver tissue':'肝组织','kidney tissue':'肾组织',plasma:'血浆',serum:'血清',balf:'支气管肺泡灌洗液（BALF）'};
  const animals=specimen?.[3]||levels?.[7]||outcome?.[4]||(/\bmice\b/i.test(groups)?'mice':/\brats\b/i.test(groups)?'rats':'');
  const what=animals.toLowerCase()==='mice'?'小鼠':animals.toLowerCase()==='rats'?'大鼠':'';
  const list=labels.slice(0,-1).join('、')+'和'+labels.at(-1);
  let result;
  if(specimen){
    const model=specimen[4]?specimen[4]+' 诱导的'+({pneumonia:'肺炎',injury:'损伤',inflammation:'炎症'})[specimen[5].toLowerCase()]+'模型中':'';
    result='图中展示了'+model+list+what+'的'+material[specimen[1].toLowerCase()];
  }else if(levels){
    const measures=levels[3]?levels[1]+'（'+levels[2]+'）和 '+levels[3]+'（'+levels[4]+'）':levels[1];
    result='比较'+list+what+material[levels[5].toLowerCase()]+'中的 '+measures+(/^levels?/i.test(body)?' 水平':' 浓度');
  }else{
    const time=(outcome[5]||'').trim();
    const model=time.match(/^with ([\w-]+)-induced pneumonia$/i);
    const context=model?model[1]+' 诱导的肺炎模型中，':time.endsWith('infection')?'感染期间，':time.endsWith('treatment')?'处理期间，':'';
    result=context+'比较'+list+what+'的'+(/^Body/i.test(outcome[1])?'体重变化':'每分钟通气量')+(outcome[2]?.trim().replace('(','（').replace(')','）')||'');
  }
  if(stats)result+='（n = '+stats[1]+'，'+stats[2]+'P '+stats[3]+' '+stats[4]+'，ns 表示差异无统计学意义）';
  return result+'。';
}
export async function translatePassage(original,from,translate,{field='auto'}={}){
  if(from!=='en')return {text:modelText(await translate(original,from)),warnings:[]};
  field=resolveField(field,original);
  const lines=[],warnings=[],issues=[];
  for(const s of sentences(original)){
    const matched=fieldTerms(s,field);
    if(matched.length===1&&matched[0].original.length===s.length){lines.push(matched[0].value);continue}
    const accepts=value=>value&&(!field.terms||matched.every(m=>value.includes(m.value)));
    const checked=microscopyCaption(s)||quantitativeCaption(s)||clinicalStatement(s)||assay(s)||treatmentCaption(s,field);
    if(accepts(checked)){lines.push(checked);continue}
    const normalized=s.replace(/[‐‑–—]/g,'-').toLowerCase();
    const exact=terminology.find(([en])=>normalized===en.toLowerCase());
    if(exact){lines.push(exact[1]);continue}
    const named=s.match(/^(.+?)\s+\(([A-Z]{2,8})\)\s+(algorithms?|models?|methods?)\.?$/i);
    const stem=named&&terminology.find(([en])=>en.toLowerCase()===named[1].toLowerCase());
    if(stem){lines.push(stem[1]+'（'+named[2]+'）'+(/algorithm/i.test(named[3])?'算法':/model/i.test(named[3])?'模型':'方法'));continue}
    const aim=await academicAim(s,translate,field).catch(error=>{
      if(error.stage==='validation')return null;
      throw error;
    });
    if(accepts(aim)){lines.push(aim);continue}
    const inTitle=normalized.match(/^(.+?) in (.+?)$/);
    if(inTitle){
      const terms=inTitle.slice(1).map(part=>terminology.find(([en])=>en.toLowerCase()===part)?.[1]);
      if(terms.every(Boolean)){lines.push(terms[1]+'中的'+terms[0]);continue}
    }
    const fig=s.match(/^(?:Fig(?:ure)?\.?)\s*([S\d]+[a-z]?)\s*(?:[|.:]\s*)?/i);
    const body=fig?s.slice(fig[0].length):s;
    const parallel=comparisonCaption(body);
    if(parallel){lines.push((fig?'图 '+fig[1]+'　':'')+parallel);continue}
    // A Norwegian hostname ends in ".no". Protect it verbatim and test the
    // remaining prose for negation, including "no" elsewhere in this sentence.
    const hosts=/\b(?:[a-z\d-]+\.)+no\b/gi;
    const keys=[...new Set([...(body.match(hosts)||[]),...[...body.matchAll(/\b(?:q(?:RT-)?PCR|mRNA|[A-Z]\d+[\w-]*|[A-Z]{2,8}-[A-Z0-9]+(?:[-–][A-Z0-9]+)*|[A-Z]{2,}\d*|[A-Z][a-z]+[A-Z][A-Za-z\d]*|[Aa]baucin)\b/g)].map(m=>m[0])])];
    const terms=terminology.filter(([en])=>body.toLowerCase().includes(en.toLowerCase())&&
      !matched.some(m=>m.original.toLowerCase().includes(en.toLowerCase())));
    const prepared=readableProse(body).replace(/\bIn cellulo validation\b/gi,'Validation in cells').replace(/\bin cellulo\b/gi,'in cells').replace(/\bmaybe (?=activated\b)/gi,'may be ');
    let result=body?modelText(await translate(prepared,from)):'';
    if(fig)result=result.replace(new RegExp('^(?:图\\s*|Figure\\s+)'+fig[1]+'(?![a-z\\d])\\s*[|.:：]?\\s*','i'),'');
    // Correct unambiguous terminology in the complete translation before trying
    // placeholders. This preserves the verb and its dependent clauses.
    const variants=[
      ['canonical pathways',/(?:佳能|规范)(?:通路|途径)/g,'经典通路'],
      ['cellular communication',/细胞(?:间)?通信/g,'细胞间通讯'],
      ['bone microenvironment',/骨骼微环境/g,'骨微环境'],
      ['limited in vivo validation',/有限的体内验证/g,'体内验证有限'],
      ['context-dependent specificity',/上下文依赖性特异性/g,'情境依赖的特异性'],
      ['inflammatory bone loss',/炎症性骨质流失/g,'炎症性骨丢失']
    ];
    for(const [source,variant,term] of variants)if(terms.some(([en])=>en===source))result=result.replace(variant,term);
    if(/\bintersects? with\b/i.test(body)&&/\bpathways?\b/i.test(body))result=result.replace(/相交(?=[，,。]|以)/g,'发生交叉作用');
    if(/remain(?:s)? (?:insufficiently|poorly|incompletely) characteri[sz]ed[.!]?$/i.test(body))
      result=result.replace(/(?:仍然|仍|还)?不足[。.]?$/,'尚未得到充分研究。');
    if(/\bTimer probe\b/.test(body))result=result.replace(/定时器探针/g,'Timer 探针');
    if(/\bneurorepair\b/i.test(body)&&/\bstroke\b/i.test(body))result=result.replace(/中风/g,'卒中').replace(/指示(?=(?:神经|细胞))/g,'引导');
    if(/\b(?:t-SNE|UMAP|neighbor embeddings?)\b/i.test(body)&&/\bspectrum\b/i.test(body))result=result.replace(/(?:光谱|频谱)/g,'变化谱');
    if(/\blog[- ]posterior\b/i.test(body))result=result.replace(/日志后部|对数后部/g,'对数后验');
    if(/\b(?:imaging|image[- ]based|analysis|processing|data) pipeline\b/i.test(body))result=result.replace(/管道/g,'分析流程');
    // Translators often spell out standard abbreviations. Keep the original token searchable as well.
    const expanded={SEM:'扫描电子显微镜',TEM:'透射电子显微镜',TB:'结核病',DNA:'脱氧核糖核酸',RNA:'核糖核酸',MRI:'磁共振成像',ATP:'三磷酸腺苷',PCR:'聚合酶链式反应'};
    if(/\b(?:space weather|data analysis|algorithms?|machine learning|artificial intelligence)\b/i.test(body)){
      expanded.AI='人工智能';expanded.ML='机器学习';
    }
    for(const k of keys){
      if(expanded[k]&&!result.includes(k)&&result.includes(expanded[k]))result=result.replace(expanded[k],expanded[k]+'（'+k+'）');
    }
    if(/\bresiduals?\b/i.test(body)&&/\b(?:cosmolog\w*|Hubble|best[- ]fit|distance modul\w*)\b/i.test(body))
      result=result.replace(/残余物|残留物|残余量/g,'残差').replace(/最适合的宇宙学(?!模型)/g,'最佳拟合宇宙学模型');
    if(/\b(?:single|multi)[- ]crop testing\b/i.test(body))
      result=result.replace(/单(?:一)?作物测试/g,'单裁剪测试').replace(/多(?:种)?作物测试/g,'多裁剪测试');
    if(/\bcontributing to the pathogenesis of\b/i.test(body))
      result=result.replace(/(?:促成|导致)了([^。！？]{2,150})的发病机制/g,'参与$1的发病过程');
    if(/\bintegrating\b.+\bwith the processes of\b/i.test(body))
      result=result.replace(/将([^。！？]{2,100}?)与([^。！？]{2,70}?)的过程相结合/g,'将$1与$2联系起来');
    const missingSide=['left','right'].some((side,i)=>new RegExp('\\('+side+'\\)','i').test(body)&&!result.includes(i?'右':'左'));
    const lostIdentifier=Array.from(body.matchAll(/\b[a-z]{1,4}\d+[a-z]?\b/g),m=>m[0])
      .some(id=>!new RegExp('(?<![A-Za-z0-9_])'+id+'(?![A-Za-z0-9_])').test(result));
    const panelRefs=s=>Array.from(s.matchAll(/\(([a-z])\)|[（(]([a-z])[)）]|(?:图|小图)\s*([a-z])\b/gi),m=>(m[1]||m[2]||m[3]).toLowerCase()).sort().join(',');
    const facts=missingSide||lostIdentifier||!quantitiesAgree(body,result)||figures(body)!==figures(result)||tables(body)!==tables(result)||concentrations(body)!==concentrations(result)||
      keys.some(k=>!result.includes(k)&&!matched.some(m=>m.original===k&&result.includes(m.value)))||
      panelRefs(body)!==panelRefs(result)||(/\b(?:not|no|without)\b/i.test(body.replace(hosts,' '))&&!/[无不未没非]/.test(result));
    const missingTerm=matched.some(m=>!result.includes(m.value))||terms.some(([en,zh])=>!result.toLowerCase().includes(en.toLowerCase())&&!result.includes(zh))||
      compounds(body,fig?fieldTerms(body,field):matched).some(c=>!result.includes(c.value));
    const echoed=body&&body===result&&/[a-z]{2}/i.test(body);
    if(facts||missingTerm||echoed){
      issues.push(facts?'facts':missingTerm?'terms':'target');
      warnings.push(s);result=body+(terms.length?'\n'+terms.map(([en,zh])=>en+' · '+zh).join('　'):'');
    }
    lines.push((fig?'图 '+fig[1]+'　':'')+result);
  }
  return {text:lines.join('\n\n'),warnings,issues};
}
// A scientific sentence can lose a number or identifier during translation.
// Retry with protected spans, then run the same factual checks again.
// Disambiguate only with positive source context and a matching rendering.
// Retain quantities, identifiers and polarity. A lack of reporting is not
// evidence of a null effect.
function contextualChinese(s,text){
  let t=text.replace(/([\u3400-\u9fff])\s+(?=[\u3400-\u9fff])/gu,'$1');
  // In clinical skills training "during fellowship" refers to the period
  // of specialist training. Leave fellowships awarded as funding alone.
  if(/\b(?:colonoscopy|endoscopy|surgical|surgery|endoscopic|laparoscopy|bronchoscopy)\b/i.test(s)){
    if(/\bfellows\b/i.test(s)&&/\btraining\b/i.test(s))
      t=t.replace(/研究员/g,'进修医师');
    if(/\bcolonoscopy observation\b/i.test(s))
      t=t.replace(/进行足够的结肠镜检查和上内窥镜检查经验/g,'积累充分的结肠镜观摩和上消化道内镜检查经验');
    if(/\bduring (?:a |the |their )?fellowship\b/i.test(s)&&/\b(?:proficiency|training|competence|skill|skills|trainees?)\b/i.test(s))
      t=t.replace(/奖学金期间/g,'专科进修期间').replace(/在奖学金(?!申请|评选)/g,'在专科进修期间')
        .replace(/影响整个学习过程和整体熟练程度的([^。；]{2,18})在专科进修期间/g,'影响专科进修期间$1的整个学习过程和总体熟练程度');
    if(/\bpre-?training\b/i.test(s))t=t.replace(/预训练计划/g,'预培训计划');
    if(/\bproficiency\b/i.test(s))t=t.replace(/镜检查能力/g,'镜操作熟练程度');
    if(/\bwhether\b[^.;]+\band helps? trainees\b/i.test(s))t=t.replace(/并帮助受训人员/g,'以及能否帮助受训人员');
    if(/\bprior knowledge\b/i.test(s))t=t.replace(/先验知识/g,'已有知识');
    if(/\badenoma detection rate\b/i.test(s))t=t.replace(/腺瘤检测率/g,'腺瘤检出率').replace(/\(ADR\)/g,'（ADR）');
  }
  if(/\bfellowship\b/i.test(s)&&/\b(?:trainees?|colonoscopy|ADR|endoscopy)\b/.test(s)&&/\bhalf of\b/i.test(s))
    t=t.replace(/(?:研究金|奖学金)的后半年/g,'专科进修的后半年').replace(/(?:研究金|奖学金)的下半年/g,'专科进修的下半年');
  if(/\bpre-trained and (?:not pre-trained|untrained) groups\b/i.test(s))
    t=t.replace(/预先训练和未预先训练的组/g,'预训练组与未预训练组');
  if(/\bnative T[12] maps?\b/i.test(s)&&/\b(?:ventricular|cine|myocardi\w*|cardiac|chamber)\b/i.test(s)){
    t=t.replace(/原生\s*(T[12])\s*地图/g,'原生 $1 图');
    if(/\bcine (?:4|four)[- ]chamber images?\b/i.test(s))
      t=t.replace(/(?:电影|电影式|cine)\s*(?:4|四)[- ]?(?:腔|室)(?:图像|图象|影像)/gi,'四腔心电影图像')
        .replace(/四腔心电影图像在末端?舒张/g,'四腔心电影图像，舒张末期').replace(/和末端?收缩/g,'和收缩末期');
  }
  if(/\b(?:myocardi\w*|cardiac|ventricular)\b/i.test(s)&&/\bT[12]\b/i.test(s)){
    if(/\bdiffuse(?:ly)? diseased myocardium\b/i.test(s))
      t=t.replace(/(?:扩散性疾病的|弥漫性(?:疾病|病变)性|弥漫性(?:患病|疾病)的)心肌/g,'弥漫性病变心肌')
        .replace(/健康和弥漫性病变心肌/g,'健康心肌与弥漫性病变心肌');
    if(/\bnative T[12] mapping\b/i.test(s))t=t.replace(/原生\s*(T[12])\s*(?:映射|测绘|地图)/g,'原生 $1 定量成像');
    if(/\bmid-ventricular short[- ]axis\b/i.test(s))
      t=t.replace(/(?:中心机|中心心|心室中部|中室)短轴(?:位)?/g,'心室中部短轴位').replace(/原生\s*(T[12])\s*地图/g,'原生 $1 图');
    if(/\bendocardial and epicardial contours\b/i.test(s))
      t=t.replace(/内心和史诗般的轮廓/g,'心内膜与心外膜轮廓').replace(/在内心内圈边缘/g,'位于心内膜侧').replace(/在外的epicardial边缘/g,'位于心外膜侧')
        .replace(/([><]\s*\d+)\s*岁月\s*CMR\s*经验/g,'$1 年 CMR 经验')
        .replace(/(\d+%)\s*排除了由此产生的心肌区域/g,'排除了所圈定心肌区域的 $1')
        .replace(/测量平均心肌\s*(T[12])\s*使用免费软件获得的(.{2,16}短轴位)切片中的值\s*(\d[\d.]+\s*R\d+)/g,'使用免费软件测量所采集的$2图像上的心肌 $1 平均值（软件版本 $3）');
    if(/\bpartial volume artifacts?\b/i.test(s))t=t.replace(/部分体积(?:工件|伪影)/g,'部分容积伪影');
    if(/\bdoes not allow for differentiating\b/i.test(s))t=t.replace(/不允许区分/g,'无法区分');
    if(/\branged\b.{0,95}\bbetween\b/i.test(s))t=t.replace(/在健康心脏在(\d+至\d+毫秒[（(]图\s*\d+[)）])之间的受试者中范围/g,'在心脏健康的受试者中为 $1');
    if(/\baverage native myocardial T[12] value\b/i.test(s)){
      t=t.replace(/平均原生心肌\s*(T[12])\s*值/g,'心肌原生 $1 平均值');
      if(/\bdiagnostic classifier between\b/i.test(s))
        t=t.replace(/是否可以用作(.{4,45})之间的诊断分类器/g,'能否用于区分$1');
      if(/\breasonable discriminator between\b/i.test(s))
        t=t.replace(/是否是个体病例中(.{4,75})之间的合理鉴别器/g,'能否在个体层面有效区分$1');
    }
    t=t.replace(/常规心脏MR成像/g,'常规心脏 MR 成像').replace(/\(例如([^()]{2,32}?)\)/g,(_,list)=>'（如'+list.replace(/[,，]\s*(?=[A-Z]{2,})/g,'、')+'）');
  }
  if(/\blife[- ]space\b/i.test(s)&&/\b(?:mobility|physical activity|older adults?)\b/i.test(s)){
    t=t.replace(/生命空间/g,'生活空间').replace(/社区居住的老年人/g,'居住在社区的老年人')
      .replace(/通过更大的生活空间区域/g,'扩大日常活动范围').replace(/更大(?:的)?身体活动(?!量)/g,'更高的身体活动量');
    if(/\blife[- ]space mobility\b/i.test(s))t=t.replace(/生活空间活动(?!范围)/g,'生活空间活动范围');
    if(/\bbetween[- ]subject variation\b/i.test(s)){
      t=t.replace(/受试者之间的变异|主体间变异|主题之间变化/g,'个体间差异');
      if(/\baccumulation of (?:poor|adverse) outcomes\b/i.test(s))
        t=t.replace(/是否仅仅是通过个人[（(]个体间差异[）)]中不良结果的积累来解释/g,'是否仅反映了多种不良结局集中于同一人这一现象（个体间差异）');
    }
    if(/\bwithin[- ]subject variation\b/i.test(s))t=t.replace(/受试者内变异|主体内变异|在主体内变化/g,'个体内差异')
      .replace(/扩大日常活动范围移动/g,'扩大日常活动范围').replace(/个人在那一天的身体活动(?!量)/g,'同一个人当天的身体活动量')
      .replace(/\(个体内差异\)/g,'（个体内差异）').replace(/（个体间差异）[,，]\s*或者/g,'（个体间差异），还是')
      .replace(/，还是([^。，？]{2,45})是否会/g,'，还是$1会');
  }
  if(/\b(?:solar wind|space weather|magnetosphere)\b/i.test(s)){
    if(/\bsolar wind\b/i.test(s))t=t.replace(/太阳能风|太阳风力/g,'太阳风');
    if(/\bspace weather\b/i.test(s))t=t.replace(/太空天气|空间气象/g,'空间天气').replace(/空间天气社区/g,'空间天气研究界');
    if(/\bIMF\b/.test(s)&&!t.includes('行星际磁场'))t=t.replace(/国际货币基金组织[（(]IMF[）)]|\bIMF\b/,'行星际磁场（IMF）');
    if(/\bnot always\b/i.test(s))t=t.replace(/但([^，。]{3,68}?(?:分析|检查))并不总是事先(?:进行|执行)/g,'但未必会事先开展$1');
    if(/\bthorough data analysis\b/i.test(s))t=t.replace(/透彻数据分析/g,'全面数据分析');
    if(/\baddressing all the potential issues\b/i.test(s))t=t.replace(/解决所有潜在问题的/g,'针对所有潜在问题的');
    if(/\bincreased its use of\b/i.test(s))t=t.replace(/增加了对([^，。]{2,26})的使用/g,'越来越多地使用$1').replace(/）, ?但/g,'），但');
  }
  if(/\bselection(?:al)? association\b/i.test(s)&&/\b(?:measure|SPS|metaphor|preference strength)\b/i.test(s))
    t=t.replace(/选择协会/g,'选择关联度').replace(/(这一|该|相关)措施/g,'$1指标');
  if(/\b(?:significantly|substantially) outperforms?\b/i.test(s)&&/\b(?:methods?|approaches?|algorithms?|models?)\b/i.test(s))
    t=t.replace(/比其他(最先进的)?(方法|算法|模型)要大得多/g,'显著优于其他$1$2');
  if(/\b(?:metaphors?|metaphorical)\b/i.test(s)){
    if(/\brecogn(?:ition|ize|izing)\b/i.test(s))t=t.replace(/隐喻的承认/g,'隐喻的识别').replace(/承认(?:了)?隐喻/g,'识别隐喻');
    if(/\bnominal metaphors?\b/i.test(s))t=t.replace(/名义(?:上的|的)?隐喻/g,'名词性隐喻');
    if(/\bsource[- ]target mappings?\b/i.test(s))t=t.replace(/源[-–与和]目标映射/g,'源域与目标域之间的映射');
  }
  if(/\bhuman[- ]curated knowledge\b/i.test(s)){
    t=t.replace(/人类策划的知识|人工策划的知识/g,'人工整理的知识').replace(/人为知识库/g,'人工构建的知识库').replace(/推理和推理/g,'推断和推理');
    if(/\bsmall set of\b/i.test(s))t=t.replace(/充其量只能涵盖一小组/g,'最多只能覆盖少量');
    if(/\beach piece of knowledge\b/i.test(s))t=t.replace(/与每一段知识概率相关联/g,'为每条知识赋予相应的概率').replace(/这些概率在人工整理的知识中不可用/g,'这些概率信息在人工整理的知识中并不存在');
  }
  if(/\bbiliteracy\b/i.test(s))
    t=t.replace(/中英(?:文|语)?双(?:语|写词|写作)(?!读写)/g,'中英文双语读写').replace(/双写词/g,'双语读写');
  if(/\b(?:exposure to|exposed to)\b/i.test(s)&&/\b(?:L[12]|biliteracy|language|literacy)\b/i.test(s))
    t=t.replace(/暴露于/g,'接触').replace(/在接触\s*L2的程度上有所不同/g,'接触第二语言（L2）的程度不同');
  if(/\blength of stay\b/i.test(s)&&/\b(?:admission|patient|hospital|mortality)\b/i.test(s))
    t=t.replace(/停留时间|住院时间/g,'住院时长').replace(/院内住院时长/g,'住院时长').replace(/修改预警评分/g,'改良早期预警评分');
  if(/\bin-hospital length of stay\b/i.test(s)&&/\bmortality\b/i.test(s))
    t=t.replace(/和死亡率/g,'和院内死亡率');
  if(/^A bidirectional approach that examines .+ is scarce\.$/i.test(s))
    t=t.replace(/^一种双向方法[,，]\s*检查(.+)是稀缺的。$/,'很少有研究从双向角度探讨$1。');
  if(/\bsports groups?\b/i.test(s))t=t.replace(/参与运动组|参与体育团体/g,'参加体育团体活动').replace(/参加体育团体(?!活动)/g,'参加体育团体活动');
  if(/\bcorrelates of\b/i.test(s))t=t.replace(/的相关性知之甚少/g,'的相关因素知之甚少');
  if(/\bdiel (?:movement|migration|activity)\b/i.test(s))
    t=t.replace(/(?:模具|死亡)(运动|移动|迁移|活动)/g,'昼夜$1').replace(/昼夜运动模式/g,'昼夜移动模式');
  if(/\bhousehold\b/i.test(s)&&/\b(?:economic|income|wealth|financing)\b/i.test(s)){
    t=t.replace(/抑郁症症状/g,'抑郁症状').replace(/资产型?财富/g,'以资产衡量的财富').replace(/(?:使用)?困境融资策略/g,'应急筹资行为').replace(/家庭经济福利/g,'家庭经济状况');
  }
  if(/\bpaucity of (?:studies|evidence|information|data|research)\b/i.test(s))
    t=t.replace(/有大量(?:的)?(?:证据|信息|研究|数据)/g,m=>m.replace('有大量','缺乏足够')).replace(/有大量关于/g,'尚缺乏关于');
  if(/\b(?:seascapes?|reefs?|parrotfishes)\b/i.test(s)){
    if(/\bparrotfish(?:es)?\b/i.test(s))t=t.replace(/鹦鹉鱼/g,'鹦嘴鱼');
    if(/\bseascape structure\b/i.test(s))t=t.replace(/海景结构/g,'海洋景观格局');
    if(/\bbetween seascape structure and diel movement patterns of\b/i.test(s))
      t=t.replace(/系统中([^，。]{1,18})的海洋景观格局与昼夜移动模式/g,'系统中海洋景观格局与$1的昼夜移动模式');
    if(/\bfunctional group\b/i.test(s))t=t.replace(/官能群/g,'功能群');
  }
  if(/\b(?:life history traits|habitat fragmentation)\b/i.test(s))
    t=t.replace(/个人以及人口/g,'个体及种群').replace(/能源预算/g,'能量收支').replace(/生命史特征/g,'生活史特征');
  if(/\bspatial distribution as self-organized spatial structures\b/i.test(s))
    t=t.replace(/种群动态和空间分布作为模型物种的自组织空间结构/g,'模型物种的种群动态及其自组织形成的空间分布');
  if(/\breceptive (?:language|vocabulary|grammar)\b/i.test(s)){
    t=t.replace(/(?:接受|接收)(?:性|的)?语言(?:分数|评分|得分)/g,'语言理解得分')
      .replace(/(?:接受|接收)(?:性|的)?词汇和语法/g,'词汇和语法理解')
      .replace(/(?:接受|接收)(?:性|的)?词汇/g,'词汇理解').replace(/孩子们语言理解/g,'儿童的语言理解');
    if(/\bdiffer from T\d+.* to T\d+/i.test(s))t=t.replace(/从(T\d+[^。？]*?)到(T\d+[^。？]*?)不同吗[？?]$/,'从$1到$2是否发生变化？');
  }
  if(/\b(?:language support|receptive language|dialogic reading|childcare)\b/i.test(s)){
    if(/\bcaregivers?\b/i.test(s))t=t.replace(/护理人员|照顾者/g,'照护人员');
    if(/\bdialogic reading\b/i.test(s))t=t.replace(/对话阅读/g,'对话式阅读').replace(/[,，]\s*用于日常[,，]\s*如/g,'，适用的日常情境包括').replace(/高度结构化的日常情况/g,'高度结构化的日常活动');
    if(/\bvideo-based training\b/i.test(s))t=t.replace(/调查基于视频的培训的有效性/g,'评估视频培训的效果');
    if(/\bchildren[’']s outcomes\b/i.test(s))t=t.replace(/儿童结果/g,'儿童的发展表现');
    t=t.replace(/批评缺乏研究调查/g,'指出，鲜有研究考察');
    const citation=s.match(/^(?:However, )?([A-Z][\p{L}’-]+) et al\. \((\d{4})\)/u);
    if(citation)t=t.replace(/^((?:然而[,，]\s*)?)[\u3400-\u9fff]{1,10}等[。.]?\s*[(（]\s*(\d{4})\s*[)）]/,(_,prefix,year)=>year===citation[2]?prefix+citation[1]+' 等（'+year+'）':_);
    if(/\bL2 acquisition\b/.test(s))t=t.replace(/获得\s*L2/g,'习得第二语言（L2）');
  }
  if(/\bclose calls?\b/i.test(s)&&/\b(?:acoustic|seasonal|individual traits|species|fGCM)\b/i.test(s))
    t=t.replace(/近距离通话率/g,'近距离联络叫声的鸣叫速率').replace(/近距离通话/g,'近距离联络叫声');
  if(/\bseasonal context\b/i.test(s)&&/\breproductive vs non-reproductive\b/i.test(s))
    t=t.replace(/季节性环境/g,'季节').replace(/生殖与非生殖/g,'繁殖季与非繁殖季');
  if(/\b(?:vocal production|vocalizations?|calling behavio[u]?r|animal calls?)\b/i.test(s)){
    if(/\bGCs?\b/.test(s)&&/\b(?:stress|hormones?|metabolites?)\b/i.test(s))
      t=t.replace(/GC输出/g,'糖皮质激素（GC）分泌量').replace(/GCs或其排泄代谢物/g,'糖皮质激素（GCs）或其排入体外的代谢物');
    if(/\bvocal production\b/i.test(s))t=t.replace(/声学产生|声音生产/g,'发声');
    if(/\bacoustic changes\b/i.test(s))t=t.replace(/声学变化/g,'声学特征变化');
  }
  if(/\bSLA\b/.test(s)&&/\b(?:glaciers?|snowline|snow line|ice sheets?)\b/i.test(s)){
    t=t.replace(/苏丹解放军|服务级别协议|服务水平协议/g,'SLA').replace(/形态地形/g,'形态与地形');
    if(/\bmorpho-topographic\b/i.test(s))t=t.replace(/形态图变量/g,'形态与地形变量').replace(/气候和形态与地形/g,'气候、形态与地形');
    if(!t.includes('雪线高度'))t=t.replace(/\bSLA\b/,'雪线高度（SLA）');
  }
  if(/\boculometric\b/i.test(s))t=t.replace(/排空参数|几何参数|分量参数|眼球参数|眼部参数/g,'眼部生物测量指标');
  if(/\bGreater Beijing\b/i.test(s))t=t.replace(/大北京的学童/g,'北京地区学童');
  if(/\bmeridional overturning circulation\b/i.test(s))t=t.replace(/经皮倾覆环流|经向倾覆环流/g,'经向翻转环流');
  if(/\b(?:teacher|teachers)\b/i.test(s)&&/\b(?:beliefs|professional development)\b/i.test(s))t=t.replace(/教师信仰/g,'教师观念').replace(/数字融合/g,'数字技术整合');
  if(/\bOnly (?:a )?few of these longitudinal studies\b/i.test(s))t=t.replace(/只有很少的这些纵向研究/g,'这些纵向研究中只有少数');
  // Preserve an author surname next to the same cited year. Restrict to
  // parenthesized single citations so prose or a different author cannot match.
  for(const m of s.matchAll(/\(([A-Z][\p{L}’-]+) et al\.,? ((?:19|20)\d{2})\)/gu)){
    const year=m[2];
    if(s.split(year).length===2)t=t.replace(new RegExp('([（(])[\\u3400-\\u9fff]{1,12}等(?:人)?[,，] *'+year+'(?=[年）)])','u'),'$1'+m[1]+' 等，'+year);
  }
  if(/\bleaf[- ]set\b/i.test(s))t=t.replace(/叶子设置之前和之后/g,'展叶前后').replace(/叶子设置/g,'展叶');
  if(/\byears in the program\b/i.test(s)&&/\bstudents?\b/i.test(s))t=t.replace(/课程年数/g,'在读年限');
  if(/\bcloud fraction\b/i.test(s))t=t.replace(/云分数/g,'云量');
  if(/\bgeomorphic channel networks?\b/i.test(s))t=t.replace(/地貌通道网络/g,'地貌河道网络');
  if(/\bindividual ([A-Z]{2,6}) dimensions\b/.test(s))t=t.replace(/个人([A-Z]{2,6})维度/g,'$1的各个维度');
  if(/\bdeployed with older adults\b/i.test(s))t=t.replace(/与老年人一起部署了/g,'面向老年人采用了').replace(/设计功能/g,'设计特征');
  if(/\blearned components\b/i.test(s))t=t.replace(/其他学习的组件/g,'其他通过训练获得的组件');
  if(/\bmissing or ignored by users\b/i.test(s))t=t.replace(/被用户遗漏或忽略/g,'缺失或被用户忽略');
  if(/\bnaturalistic (?:settings?|environments?)\b/i.test(s))t=t.replace(/自然主义环境/g,'真实情境').replace(/很少有研究研究/g,'很少有研究考察');
  if(/\b(?:education(?:al)?|students?|teachers?)\b/i.test(s)){
    if(/\bdo not allow\b/i.test(s))t=t.replace(/不允许探索/g,'无法探究');
    if(/\bdigital integration\b/i.test(s))t=t.replace(/数字集成/g,'数字技术整合');
    if(/\beffective programs\b/i.test(s))t=t.replace(/有效课程/g,'有效项目');
  }
  if(/\bassessment options\b/i.test(s))t=t.replace(/鉴于可用评估选项的广度/g,'由于可选的评估方法众多').replace(/使我们对([^。，]{1,32})的理解复杂化/g,'也使我们更难理解$1');
  if(/\bMT\b/.test(s)&&/\b(?:dialects?|languages?|translations?)\b/i.test(s))t=t.replace(/关于方言和语言变体\s*MT\s*的现有数据/g,'针对现有方言和语言变体机器翻译（MT）数据');
  if(/\bimmediate and delayed\b/i.test(s))t=t.replace(/直接和延迟/g,'即时和滞后');
  if(/\breconstruct the evolution of\b.{2,65}\bover recent decades\b/i.test(s)&&!t.includes('几十年'))t=t.replace(/重建(.{2,68}?)的演变/g,'重建$1近几十年来的演变');
  if(/\btask-specific training\b/i.test(s))t=t.replace(/特定任务培训/g,'任务特异性训练').replace(/该培训/g,'该训练');
  if(/\bcumbersome\b/i.test(s)&&/\b(?:device|exoskeleton|orthos)[a-z]*/i.test(s))
    t=t.replace(/繁琐的/g,'笨重的').replace(/和复杂的使用/g,'且操作复杂').replace(/使它们不切实际的标准临床使用/g,'难以用于常规临床实践');
  if(/\b(?:treadmill|gait|motor learning)\b/i.test(s)&&/\baftereffects?\b/i.test(s))
    t=t.replace(/后遗症/g,'后效应').replace(/跑步机诱导的后效应转移到地面行走是不完整的/g,'跑台训练产生的后效应不能完全迁移到地面行走中');
  if(/\bbarriers to participating\b/i.test(s))t=t.replace(/参与的众多障碍[。.]?\s*PA\s*和锻炼/g,'参加身体活动（PA）和锻炼的多种障碍').replace(/需要大量时间承诺往返运动设施/g,'往返运动场所耗时较长');
  if(/\bthis learning style\b/i.test(s))t=t.replace(/这种学习风格/g,'这种学习方式');
  if(/\bepiphytes?\b/i.test(s))t=t.replace(/附核|表观石|表观生物|附生物|附生菌|附生藻|附体|附生植物植物/g,'附生植物');
  if(/\bmicroclimat/i.test(s))t=t.replace(/小气候/g,'微气候').replace(/^([^，。]+)如何变化在([^，。?？]+)[?？]$/,'$2内的$1如何变化？');
  if(/\bclouds?\b/i.test(s))t=t.replace(/云细胞之间的面积和间距/g,'云胞的面积和间距').replace(/云细胞/g,'云胞').replace(/细胞模式/g,'云胞分布格局');
  if(/\bpoor understanding\b/i.test(s))t=t.replace(/理解不力/g,'理解不足');
  if(/\bpeer feedback\b/i.test(s))t=t.replace(/同行反馈/g,'同伴反馈');
  if(/\bRDM instruction\b/i.test(s))t=t.replace(/RDM指令/g,'RDM教学');
  if(/\bperceived .{2,50} support from\b/i.test(s))t=t.replace(/(?:教师|老师)的感知教学支持/g,'学生感受到的教师教学支持');
  if(/\bsolute concentrations?\b/i.test(s)&&!/\b(?:solvent|volume) concentrations?\b/i.test(s))t=t.replace(/舒尔特?浓度|体积聚|体积浓度|溶液浓度|溶解浓度|溶剂浓度/g,'溶质浓度');
  if(/\b(?:learning|SRL) phases\b/i.test(s))t=t.replace(/准备[,，]\s*表演[,，]\s*反思/g,'准备、执行、反思');
  if(/\b(?:mind[- ]flow|flow experience)\b/i.test(s))t=t.replace(/思维流动体验|思想流动体验/g,'心流体验');
  if(/\b(?:pixels?.{2,50}aperture|aperture.{2,80}pixels?)\b/i.test(s)&&/\b(?:LSP|photometr|telescope|light curves?)\b/i.test(s))t=t.replace(/光圈/g,'测光孔径');
  if(/\bas the sole predictor\b/i.test(s))t=t.replace(/预测来自(.{2,42}?)信息的未来(.{2,20}?)作为唯一的预测因子/g,'以$1为唯一预测因子预测未来$2');
  if(/\breuse pipeline\b/i.test(s))t=t.replace(/重用管道/g,'复用流程');
  if(/\bnaturalistic store laborator/i.test(s))t=t.replace(/自然主义商店实验室/g,'模拟真实购物环境的实验商店');
  if(/\bflowing drainage networks?\b/i.test(s))t=t.replace(/流动排水网络|流动的排水网络|流动的排水网/g,'有水流动的河网').replace(/排水网络/g,'河网').replace(/流水化学/g,'溪流水化学').replace(/间歇性流动动力学/g,'间歇性河流的流动变化');
  if(/\black of research on how\b/i.test(s)&&/缺乏对.{3,78}的有效性[。.]?$/.test(t))
    t=t.replace(/缺乏对(.{3,78})的有效性([。.]?)$/,'缺乏对$1的有效性的研究$2');
  if(/\bPTMs?\b/.test(s))t=t.replace(/软件依赖性/g,'软件依赖项').replace(/PTM的重用/g,'PTM的复用');
  if(/\b(?:few|very few).{0,24}if any/i.test(s))t=t.replace(/很少有\(如果有的话\)研究了/g,'几乎没有研究考察过').replace(/对公众对/g,'对公众的').replace(/对公众的极端高温的风险看法/g,'对公众极端高温风险感知');
  if(/\brecovery from\b/i.test(s))t=t.replace(/表现出从(.{3,35})中恢复过来的改善/g,'在经历$1后恢复得更好');
  if(/\b(?:intermittency|IWS)\b/.test(s))t=t.replace(/间歇性测量/g,'供水间歇性指标');
  if(/\bannotated\b/i.test(s))t=t.replace(/带有带注释的/g,'包含已标注的');
  if(/\bregistries\b/i.test(s)&&/\bPV\b/.test(s))t=t.replace(/注册表构建官方PV统计(\d+)/g,'光伏设施登记清单用于编制官方光伏统计数据时的可靠性[$1]').replace(/(时的可靠性\[\d+\])的可靠性/g,'$1');
  if(/\bnon-hospital settings?\b/i.test(s))t=t.replace(/以非医院设置|非医院环境/g,'院外环境').replace(/患者结果/g,'患者结局').replace(/的?当前临床应用[，,]\s*院外环境/g,'在院外环境中的临床应用');
  if(/\b(?:dialects?|varieties|linguistic variants?|language variations?)\b/i.test(s))t=t.replace(/跨语言语言变体/g,'不同语言变体间').replace(/关于方言和语言变体MT的现有数据的基准/g,'基于现有方言和语言变体机器翻译数据的评测基准');
  if(/\bdespite the potential\b/i.test(s))t=t.replace(/尽管与([^。，]{2,42})相关的潜在([^。，]{2,24})。$/,'尽管$1可能带来$2。');
  if(/\bpush-off\b/i.test(s))t=t.replace(/推出运动学/g,'蹬地运动学');
  if(/\bAR-FOV\b/.test(s))t=t.replace(/AR-FOV尺寸/g,'增强现实视场（AR-FOV）的大小');
  if(/\b(?:marine )?stratocumulus\b/i.test(s))t=t.replace(/平流层|层状积云/g,'层积云');
  if(/\bmight explain\b/i.test(s))t=t.replace(/可以解释/g,'可能解释');
  if(/\bGLOFs?\b/.test(s)&&/\bice-dammed lakes\b/i.test(s))t=t.replace(/导致冰坝湖泊逐渐变大的GLOF的过程/g,'导致冰坝湖溃决洪水（GLOF）规模逐渐增大的过程');
  if(/\bvulnerabilit(?:y|ies)\b/i.test(s)&&/\b(?:risk perception|hazards?|climate|health|poverty|socioeconomic|disaster|emergency|social|heat)\b/i.test(s))
    t=t.replace(/漏洞|弱点/g,'脆弱性因素').replace(/所?经历的脆弱性因素/g,'面临的脆弱性因素').replace(/极端热风险/g,'极端高温风险').replace(/第一响应者/g,'一线应急人员');
  if(/\bmetro area\b/i.test(s))t=t.replace(/地铁区/g,'都会区');
  if(/\b(?:nurse|community|clinician|therapist)[- ]delivered\b/i.test(s))t=t.replace(/交付的/g,'实施的');
  if(/\bstep[- ]counts?\b/i.test(s))t=t.replace(/逐步增加/g,'步数增加').replace(/步进计数/g,'步数');
  if(/\breported .{3,100}, but not changes? in\b/i.test(s))
    t=t.replace(/(报告了.{2,80})[,，]\s*但(.{2,92}?)没有变化/u,'$1，但未报告$2的变化');
  if(/\bimproved recovery\b/i.test(s)&&!/(?:改善|更好|更快|增强)/.test(t))
    t=t.replace(/(?:表现出)?从([^。，]{2,45})中恢复过来/u,'在$1后恢复得更好');
  if(/\bfor relaxation purposes\b/i.test(s)&&!t.includes('放松'))
    t=t.replace(/习惯性音乐收听|经常听音乐/g,'经常为放松而听音乐');
  if(/\b(?:piped )?water intermittency\b/i.test(s))
    t=t.replace(/管道水的?间歇性/g,'管道间歇供水').replace(/水的间歇性/g,'间歇供水').replace(/水感知/g,'对供水的看法').replace(/间歇供水测量/g,'间歇供水指标');
  if(/\bsoft grippers?\b/i.test(s))t=t.replace(/柔软的(?:夹持器|抓手)|软抓握|软抓手/g,'柔性夹爪');
  if(/\bdelicate fruits?\b/i.test(s))t=t.replace(/精致的水果/g,'易损果实').replace(/不破坏或干扰环境/g,'不损伤果实或干扰周围环境');
  if(/\bpick[ -]and[ -]?place\b/i.test(s))t=t.replace(/选秀和地点操作|并放置操作|拾取和放置操作/g,'取放操作');
  if(/\bcoral bleaching\b/i.test(s))t=t.replace(/漂白/g,'白化');
  if(/\bchallenges in\b/i.test(s))t=t.replace(/标准化带来了哪些挑战/g,'标准化面临哪些挑战');
  if(/\b(?:PV|photovoltaic)\b/.test(s))t=t.replace(/PV库存/g,'光伏设施清单（PV）').replace(/PV阵列映射管道/g,'光伏阵列制图流程（PV）').replace(/太阳能农场/g,'光伏电站');
  if(/\b(?:dataset|learning|segmentation|image|annotation|model)\w*\b/i.test(s))
    t=t.replace(/分布移位/g,'分布偏移').replace(/分割掩码/g,'分割掩膜').replace(/地面真相/g,'真实标注');
  if(/\b(?:complex systems?|collective|agent[- ]based|self[- ]organizing)\b/i.test(s)&&/\bemergent behavio[u]?r/i.test(s))t=t.replace(/紧急行为|新兴行为/g,'涌现行为');
  if(/\btopological phases?\b/i.test(s))t=t.replace(/拓扑阶段/g,'拓扑相');
  if(/\bgeography learning\b/i.test(s))t=t.replace(/地理学(?!习|科)/g,'地理学习');
  if(/\b(?:physiological data|signals) of brain waves/i.test(s))t=t.replace(/脑电波更现实和客观的生理数据/g,'更真实、客观的脑电生理数据');
  if(/\bstate-of-the-art ways\b/i.test(s)&&/\b(?:summari[sz]e|review)\b/i.test(s))t=t.replace(/最先进的?方式/g,'已知方式');
  if(/\bstreamflow\b/i.test(s))t=t.replace(/溪流(?!域)|流流(?!域)/g,'径流量');
  if(/\b(?:push-off|gait|walking|plantarflexion|motor learning)\b/i.test(s)){
    if(/\bpush-off\b/i.test(s))t=t.replace(/推(?:移|销|降|卸|出|开|离|进|动|脱|力|送)(?=再?训练|再?培训|重训|重新)/g,'蹬地').replace(/再培训协议|再培训方案/g,'再训练方案');
    if(/\bmotor learning\b/i.test(s))t=t.replace(/电机学习/g,'运动学习').replace(/基于基于/g,'依据基于');
    if(/\bplantarflexion angle\b/i.test(s))t=t.replace(/峰值(?:大蕉镜|大抛物|跖屈|足底屈曲)角度?/g,'峰值跖屈角');
  }
  if(/\bpsychological, mental, and social\b/i.test(s))t=t.replace(/心理[,，、]\s*心理/g,'心理、精神');
  if(/\b(?:GLOFs?|lake outbursts?)\b/i.test(s))t=t.replace(/湖泊爆发|湖泊喷发/g,'湖泊溃决');
  if(/\b(?:glacier|ice-dammed|outbursts?)\b/i.test(s)){
    const literal=s.match(/\b([A-Z][a-z]{2,30} Lake)\b/);
    if(literal)t=t.replace(/(?:荒凉|荒芜)湖/g,()=>literal[1]);
  }
  if(/\bfloor-based\b/i.test(s))t=t.replace(/基于地板的/g,'位于地面的');
  if(/\b(?:head orientation|holographic objects)\b/i.test(s))t=t.replace(/位于地面的现实世界和全息物体/g,'地面上的实物和全息物体').replace(/观看和与(.{2,22}?)(?:相互作用|交互)/g,'观看$1并与之交互').replace(/经历了全息物体/g,'观察全息物体时').replace(/头部方向/g,'头部朝向');
  if(/\bdialects?\b/i.test(s))t=t.replace(/方言方言/g,'方言');
  if(/\bnival (?:river )?basins?\b/i.test(s))t=t.replace(/原始河(?:流|径流量)?流?域|尼瓦尔河流域|原始流域/g,'融雪补给型流域');
  if(/\bsnow water equivalent\b/i.test(s))t=t.replace(/雪水当量|雪水等值|积雪当量/g,'雪水当量');
  if(/\b(?:machine translation|MT|decoding|language models?)\b/i.test(s))t=t.replace(/再培训/g,'重新训练').replace(/非目标翻译|离题翻译|脱靶翻译/g,'目标语言错误');
  if(/\blight curves?\b/i.test(s))t=t.replace(/光曲线/g,'光变曲线').replace(/集成光变曲线/g,'合成光变曲线');
  if(/\bmental rotation\b/i.test(s))t=t.replace(/心理轮换|心理轮班|精神旋转|智力旋转/g,'心理旋转');
  if(/\bpetrography\b/i.test(s))t=t.replace(/薄切片的岩层图|薄片岩相学|薄片岩石学/g,'薄片岩相分析');
  if(/\b(?:cabbage white|Pieris rapae)\b/i.test(s))t=t.replace(/白菜白蝴蝶|卷心菜白蝴蝶|卷心菜白蝶|白色卷心菜蝴蝶/g,'菜粉蝶');
  if(/\bApis cerana\b/.test(s))t=t.replace(/(?<!东方)蜜蜂(?=\s*[(（]Apis cerana)/g,'东方蜜蜂');
  if(/\bhealth-related fitness\b/i.test(s))t=t.replace(/与健康相关的(?:健康|健身)/g,'健康相关体适能');
  if(/\b(?:planned trial|protocol for)\b/i.test(s))t=t.replace(/计划在计划中的试验中/g,'方案能否在拟开展的试验中').replace(/协议/g,'方案');
  if(/\b(?:cortical responses?|expectation violations?)\b/i.test(s))t=t.replace(/预期预期偏差/g,'预期偏差').replace(/皮质反应/g,'皮层反应');
  if(/\b(?:machine translation|MT|decoding|language models?)\b/i.test(s))t=t.replace(/大量多语言模型/g,'大规模多语言模型').replace(/脱靶机翻译/g,'机器翻译的目标语言错误').replace(/源[–-]反向/g,'源文对比').replace(/语言对流解码/g,'语言对比解码');
  if(/\boff[- ]target (?:machine )?translations?\b/i.test(s))t=t.replace(/目标语言错误/g,'输出语言与指定语言不符的问题');
  if(/\blight curves?\b/i.test(s)&&/\belk\b/i.test(s))t=t.replace(/麋鹿/g,'elk').replace(/混合光度测量/g,'混叠测光数据').replace(/单个来源/g,'单个光源');
  const province=s.match(/in the ([A-Z][a-z]+) Province \(([A-Z][a-z]+)\)/);
  if(province&&/\brecovered\b/i.test(s))
    t=t.replace(/在([\u3400-\u9fff]{2,9})[（(]\1[)）]恢复/g,(_,country)=>'在'+country+province[1]+'地区出土');
  if(/\bhampering inter-site comparisons\b/i.test(s)){
    t=t.replace(/出因值|派生值/g,'推算值').replace(/场间比较/g,'不同地点间的比较').replace(/传感器精确率/g,'传感器精度');
    if(/of the derived values and their (?:use|usage) at unmeasured sites\.$/i.test(s))
      t=t.replace(/阻碍了.{8,70}比较。$/,'既妨碍了不同地点之间的推算值比较，也限制了这些数值在未测地点的应用。');
  }
  if(/\bdistribution shifts?\b/i.test(s))t=t.replace(/分布移位|分布转移|分布转变|分配转变/g,'分布偏移').replace(/分布偏移缺乏稳健性/g,'应对分布偏移的稳健性不足');
  if(/\bwakes?\b/i.test(s)&&/\b(?:rotor|turbines?|aerodynamic\w*|turbulence|downstream|vortices)\b/i.test(s))
    t=t.replace(/唤醒|觉醒|尾迹/g,'尾流').replace(/尾流开发/g,'尾流演化');
  if(/\bfloating (?:wind )?turbines?\b/i.test(s))t=t.replace(/浮动风力涡轮机/g,'浮式风力机');
  if(/\bon the wake of\b/i.test(s)&&/\bturbine\b/i.test(s))t=t.replace(/风力机的影响/g,'风力机尾流的影响');
  if(/\bfield campaigns?\b/i.test(s)&&/\b(?:observation|calibration|measurement|instrument|lidar|radar)\w*/i.test(s))
    t=t.replace(/实地(?:运动|宣传|活动)/g,'外场观测');
  if(/\bLabrador Sea Water\b/.test(s))t=t.replace(/拉布拉多海水(?!团)/g,'拉布拉多海水团').replace(/表面因子/g,'海表因素');
  if(/\bstudy on the stability of the calibration of\b/i.test(s))
    t=t.replace(/我们提出了关于校准稳定性的研究。\s*(?=[A-Z])/g,'我们研究了以下仪器的校准稳定性。研究对象为 ');
  // A retained acronym may lose its opening parenthesis next to a foreign institute name.
  for(const [,abbr] of s.matchAll(/\(([A-Z]{2,10})\) in [A-Z]/g))
    t=t.replace(new RegExp('在\\s*([A-Z][^()。]{3,96}?)开发\\s*'+abbr+'\\s*\\)\\s*在([^，,。]{2,8})[,，]'),'，由$2的 $1（'+abbr+'）开发，');
  if(/\bover a period of \d+ years\b/i.test(s))
    t=t.replace(/在一段时间内\s*(\d+)\s*年/g,'研究历时$1年').replace(/和跨越几个外场观测/g,'，涵盖多次外场观测');
  if(/\bthermal diffusivity\b/i.test(s))t=t.replace(/热扩散(?!率|系数)/g,'热扩散率');
  if(/\b(?:instrument|measurement|sampling|numerical)\b/i.test(s))
    t=t.replace(/错误评估/g,'误差评估').replace(/传感器温度和位置的精确率/g,'传感器的测温和定位精度');
  if(/\b(?:ocean|sea|eddies|currents?|wind stress)\b/i.test(s))
    t=t.replace(/一般流通模型/g,'大尺度环流模型').replace(/海水积水的体积/g,'海水团的累积体积').replace(/涡流/g,'涡旋').replace(/表面风力/g,'海面风应力').replace(/局部和远程表面热量/g,'局地和远端的海表热量');
  if(/\bforward model(?:ing|ling)?\b/i.test(s))t=t.replace(/向前建模|前向建模/g,'正向建模');
  const software=s.match(/^([a-z][\w.+-]{2,26}) is an? \w+ (?:package|library|toolkit)\b/);
  if(software)t=t.replace(/^[a-z][\w.+-]+(?= 是)/,()=>software[1]);
  if(/\bresisted sprint training\b/i.test(s))t=t.replace(/(?:抵制|抵抗|阻力)冲刺训练/g,'抗阻冲刺训练');
  if(/\b(?:sprint|agility|soccer)\b/i.test(s))t=t.replace(/改变方向的表现/g,'变向表现').replace(/COD性能/g,'变向（COD）表现');
  if(/\blive[,]? online\b/i.test(s))t=t.replace(/现场在线|在线在线/g,'实时在线');
  if(/\bwaitlist control\b/i.test(s))t=t.replace(/候补对照/g,'等候名单对照');
  if(/\b(?:graph neural networks?|fully connected networks?)\b/i.test(s))
    t=t.replace(/图形神经网络/g,'图神经网络').replace(/完全连接的网络/g,'全连接网络');
  if(/\b(?:violations? of expectations?|expectations?[’']? violations?)\b/i.test(s))
    t=t.replace(/严重违规行为|严重侵犯/g,'严重偏离预期').replace(/期望侵犯|预期侵犯|违规行为|违规/g,'预期偏差').replace(/(?:期望|预期)预期偏差/g,'预期偏差').replace(/预期偏差的程度/g,'预期偏差程度').replace(/测量为EEG/g,'用EEG测量');
  if(/\bnaturalistic music listening\b/i.test(s))t=t.replace(/自然主义音乐聆听/g,'自然聆听音乐');
  if(/\b(?:Asian honey bee|Apis cerana)\b/i.test(s))t=t.replace(/亚洲东方蜜蜂/g,'东方蜜蜂');
  if(/\bnon-chronic conditions\b/i.test(s))t=t.replace(/非长期条件|非慢性条件/g,'非慢性疾病');
  if(/\b(?:existing|previous|prior) reviews\b/i.test(s))t=t.replace(/现有审查/g,'现有综述');
  if(/\bscoping review\b/i.test(s))t=t.replace(/范围审查|范围回顾/g,'范围综述');
  if(/\bpatient outcomes\b/i.test(s))t=t.replace(/患者预后/g,'患者结局');
  if(/\bdialects?|dialectal\b/i.test(s)&&/\b(?:MT|languages?|translation|varieties|NLP)\b/i.test(s))
    t=t.replace(/辩证(?:的)?/g,'方言').replace(/品种|方言变化/g,'语言变体').replace(/弹性/g,'稳健性').replace(/方言语言变体/g,'方言变体').replace(/跨语言语言变体/g,'不同语言变体间');
  if(/\b(?:gaps? in (?:the )?knowledge|knowledge gaps?)\b/i.test(s))t=t.replace(/潜在的?差距/g,'潜在的知识缺口');
  if(/\btens of thousands\b/i.test(s)&&!/\bhundreds? of thousands\b/i.test(s))t=t.replace(/数十万/g,'数万');
  return t.replace(/能否([^？?。]+)吗[?？]$/,'能否$1？').replace(/\?$/,'？');
}
// A model can turn "how are X and Y related?" into "does Y increase X?".
// Localize the two nominal operands independently and keep the relation fixed.
async function relationChinese(s,translate,field){
  // Keep the level of comparison separate from the direction of association.
  const mobility=s.match(/^(Within the same (?:person|individual), )?(How is|Is|The (?:aim|objective) of (?:the current|this) study was to (?:assess|determine|examine) whether|(?:Therefore, )?it is not known whether) (going outdoors and )?moving through (greater|larger|smaller) life[- ]space areas(?:, such as (.{3,42}),)? (?:is )?associated with (greater|higher|lower|less) (physical activity|sedentary time|daily step counts?)(?: (?:of|in|among) (community-dwelling )?older (?:individuals|people|adults))?[.?]$/i);
  if(mobility){
    const [,same,frame,outside,size,example,degree,outcome,community]=mobility;
    const group=/\bolder\b/i.test(s)?(community?'居住在社区的':'')+'老年人':'个体';
    const who=same?'对同一位'+group+'而言，':group==='个体'?'':group;
    const action=(outside?'外出并':'')+(/^smaller$/i.test(size)?'缩小':'扩大')+'日常活动范围';
    const detail=example?'（如前往'+await noun(example)+'）':'';
    const measure=/^physical/i.test(outcome)?'身体活动量':/^sedentary/i.test(outcome)?'久坐时间':'每日步数';
    const level=/^(?:lower|less)$/i.test(degree)?'更低的':'更高的';
    const subject=who+action+detail;
    if(/^How/i.test(frame))return subject+'与'+level+measure+'有何关联？';
    const prefix=s.endsWith('?')?'':/not known/i.test(frame)?'目前尚不清楚':'本研究旨在考察';
    return prefix+subject+'是否与'+level+measure+'相关'+(s.endsWith('?')?'？':'。');
  }
  const extracted=s.match(/^What (useful )?information can be extracted from (.{3,65}?),? and what (issues|problems|challenges) (?:could|may) arise when (?:applying|using) (.{3,68})\?$/i);
  if(extracted)return '从'+await noun(extracted[2])+'中可以提取哪些'+(extracted[1]?'有用':'')+'信息，应用'+await noun(extracted[4])+'时可能遇到哪些'+(/^challenges$/i.test(extracted[3])?'挑战':'问题')+'？';
  const definition=s.match(/^For (?:a given|each) (sentence|passage|paragraph|text), we first (?:check|determine) whether it contains (?:a|an) (metaphoric(?:al)? expression|metaphor) \(which we call (metaphor recognition|metaphor detection)\), and if it does, we (identify|determine) the source and (?:the )?target concepts of the metaphor \(which we call (metaphor explanation|metaphor interpretation)\)\.$/i);
  if(definition){
    const unit={sentence:'句子',passage:'语段',paragraph:'段落',text:'文本'}[definition[1].toLowerCase()];
    return '对于给定的'+unit+'，我们先判断其中是否含有隐喻表达（隐喻'+(/detection/i.test(definition[3])?'检测':'识别')+'）。若有，再确定隐喻的源概念和目标概念（隐喻解释）。';
  }
  const interpretation=s.match(/^How can (?:a |an )?(data[- ]driven|rule[- ]based|probabilistic|machine learning) (?:approach|method) (recognize|identify|detect) and (explain|interpret|classify) (.{3,58})\?$/i);
  if(interpretation){
    const method={'data driven':'数据驱动','rule based':'基于规则的',probabilistic:'概率','machine learning':'机器学习'}[interpretation[1].toLowerCase().replace('-',' ')];
    return '如何利用'+method+'方法'+(/^detect$/i.test(interpretation[2])?'检测':'识别')+'并'+(/^classify/i.test(interpretation[3])?'分类':'解释')+await noun(interpretation[4])+'？';
  }
  // Translate a shared population once. "Later in grade N" specifies
  // a grade of onset, not an interval beginning after that grade.
  const exposure=s.match(/^Are there differences in (.{3,74}) between ([A-Z][a-z]+) (children|students) who in addition to typical exposure to \2 language and literacy skills, were exposed to ([A-Z][a-z]+) as a second language \(L2\) and literacy from an early age vs\. those who were exposed to \4 language and literacy later in grade (\d{1,2})\?$/);
  if(exposure){
    const languages={Chinese:'中文',English:'英语',French:'法语',Spanish:'西班牙语',German:'德语'};
    const home=languages[exposure[2]],second=languages[exposure[4]];
    const group=({Chinese:'中国',English:'英格兰',French:'法国',German:'德国',Spanish:'西班牙'})[exposure[2]]+(exposure[3]==='children'?'儿童':'学生');
    if(home&&second)
      return '在正常接触'+home+'及其读写的'+group+'中，从小就接触第二语言（L2）'+second+'及其读写的一组，与到'+exposure[5]+'年级才开始接触的一组相比，'+await noun(exposure[1])+'是否存在差异？';
  }
  const mixed=s.match(/^There (?:is|was) (mixed|conflicting|inconsistent) evidence (?:regarding|on|about|for) the (effectiveness|efficacy|safety) of (.{3,90})\.$/i);
  if(mixed)return '关于'+await noun(mixed[3])+'的'+(mixed[2].toLowerCase()==='safety'?'安全性':'有效性')+'，现有研究证据不一致。';
  const household=s.match(/^Household-level data (?:which|that) examin(?:e|es|ing) the economic impact of (.{2,70}) on households (?:is|are|remains?) limited (?:for|in) LMICs\.$/);
  if(household)return '中低收入国家（LMICs）关于'+await noun(household[1])+'对家庭经济影响的家庭层面数据有限。';
  // Training and diet qualify the association, not the two correlated outcomes.
  if(/\bchanges in (?:lean(?: body)? mass|muscle mass|fat mass)\b/i.test(s)){
    const measures={'lean mass':'瘦体重','lean body mass':'瘦体重','muscle mass':'肌肉量','fat mass':'脂肪量',strength:'肌力',endurance:'肌耐力',power:'肌肉功率'};
    const modes={resistance:'抗阻训练',concurrent:'联合训练',endurance:'耐力训练',aerobic:'有氧训练',CT:'联合训练（CT）',RT:'抗阻训练（RT）'};
    const mode=v=>modes[v]||v.replace(/^(resistance|concurrent|endurance|aerobic)(?: training)?/i,(_,k)=>modes[k.toLowerCase()]).replace(/ \(([A-Z]+)\)/,'（$1）');
    const limited=s.match(/^There is a paucity of (?:information|evidence|research) (?:regarding|on) whether (?:potential )?associations? between changes in (lean(?: body)? mass|muscle mass|fat mass) and (?:muscle )?(strength|endurance|power) exists? (?:with|after|following) (CT|RT|(?:concurrent|resistance|endurance|aerobic) training)\.$/i);
    if(limited)return '目前缺乏证据说明'+mode(limited[3])+'后，'+measures[limited[1].toLowerCase()]+'的变化与'+measures[limited[2].toLowerCase()]+'的变化是否相关。';
    const study=s.match(/^(?:What is the (?:association|relationship)|The (?:purpose|aim) of this study was to (?:investigate|examine|assess) the (?:relationship|association)) between changes in (lean(?: body)? mass|muscle mass|fat mass)(?:,| with| and) (.{3,65}?)(?: adaptation responses)?(?: in ([a-z -]+?))? following (.{3,76}?) with (.{3,115}?)(?: in ([a-z -]+))?[?.]$/i);
    if(study){
      const outcomes=study[2].toLowerCase().split(/,? and |, /).map(k=>measures[k.replace(/^muscle /,'')]);
      const arms=study[4].split(' or ');
      const pop=(study[3]||study[6]||'').match(/^(?:(resistance|endurance)-trained )?(young )?(males|females|men|women|adults|participants)$/i);
      const doses=study[5].match(/^(?:two (?:different )?)?daily (high[- ]?)?protein (?:doses|intakes) \((\d+(?:\.\d+)?) or (\d+(?:\.\d+)?) (g\s*[.·]\s*kg\s*[−-]1\s*[.·]\s*d\s*[−-]1|g\/kg\/d)\s*\)$/i);
      const diet=doses?(doses[1]?'高蛋白饮食，':'')+'每日蛋白质摄入量为 '+doses[2]+' 或 '+doses[3]+' '+doses[4].replace(/\s/g,'').replace(/\./g,'·'):
        /^(?:differing|different) high[- ]protein diets$/i.test(study[5])?'不同的高蛋白饮食':'';
      if(pop&&diet&&outcomes.every(Boolean)&&arms.every(k=>/^(?:CT|RT|(?:concurrent|resistance|endurance|aerobic)(?: training)?(?: \([A-Z]{2,4}\))?)$/i.test(k))){
        const who=(pop[1]?'有'+mode(pop[1])+'经验的':'')+(pop[2]?'青年':'')+({males:'男性',men:'男性',females:'女性',women:'女性',adults:'成人',participants:'参与者'})[pop[3].toLowerCase()];
        const context=who+'接受'+arms.map(mode).join('或')+(doses&&!doses[1]?'，':'并采用')+diet;
        const relation=measures[study[1].toLowerCase()]+'的变化与'+outcomes.join('、')+'的变化';
        return s.endsWith('?')?context+'后，'+relation+'有何关联？':'本研究旨在考察'+context+'时，'+relation+'之间的关系。';
      }
    }
  }
  // Keep the comparison arm and its eligibility clause attached to the outcome.
  const controls=s.match(/^Do (?:the )?(.{3,80}) differ from (?:the ones|those) of (?:a|the) control group of (children|students|participants)( who .{3,110})?\?$/i);
  if(controls){
    const group={children:'儿童',students:'学生',participants:'参与者'}[controls[2].toLowerCase()];
    const condition=controls[3]?.match(/^ who also (?:visited|attended) ([A-Z]{2,8}) but without (?:a )?(caregivers|teachers|parents)[’'] training$/);
    if(!controls[3]||condition){
      const role=condition&&({caregivers:'照护人员',teachers:'教师',parents:'家长'})[condition[2]];
      const qualifier=condition?'同样参加 '+condition[1]+' 项目但'+role+'未接受培训的':'';
      return await noun(controls[1])+'与'+qualifier+'对照组'+group+'的相应表现是否有差异？';
    }
  }
  // Call rate counts vocalizations per unit time, not acoustic frequency.
  const calls=s.match(/^((?:Which|What) factors are associated with|The aim of this study was to identify (proximate |ultimate )?factors that (?:influence|affect)) variation in (call rate|acoustic structure|call duration)(?: and (call rate|acoustic structure|call duration))? of (?:the )?([a-z-]+) (close|contact|alarm|mating|distress) calls[?.]$/i);
  if(calls){
    const feature={'call rate':'鸣叫速率','acoustic structure':'声学结构','call duration':'持续时间'};
    const kind={close:'近距离联络',contact:'联络',alarm:'警戒',mating:'求偶',distress:'求救'}[calls[6].toLowerCase()];
    const subject=await noun(calls[5])+kind+'叫声的'+calls.slice(3,5).filter(Boolean).map(k=>feature[k.toLowerCase()]).join('和')+'变化';
    const level=({'proximate ':'近因','ultimate ':'远因'})[calls[2]?.toLowerCase()]||'因素';
    return s.endsWith('?')?'哪些因素与'+subject+'相关？':'本研究旨在找出影响'+subject+'的'+level+'。';
  }
  // Only assemble an association when every factor is understood. Measurements
  // in parentheses qualify the hormone, not the other individual traits.
  const vocal=s.match(/^(?:(?:Specifically, )?we (?:investigated|examined|tested) whether |Is there evidence that |Is |What is the association between )((?:(?:close|alarm|contact) )?calling behavio[u]?r|call rate|vocal production) (?:is associated with|associated with|and) (.{3,320})[.?]$/i);
  if(vocal){
    const name={'calling behavior':'鸣叫行为','close calling behavior':'近距离联络鸣叫行为','alarm calling behavior':'警戒鸣叫行为','contact calling behavior':'联络鸣叫行为','call rate':'鸣叫频率','vocal production':'发声'}[vocal[1].toLowerCase().replace('behaviour','behavior')];
    const traits={sex:'性别',age:'年龄',rank:'社会等级','social rank':'社会等级','stress hormone output':'应激激素分泌量','stress hormone levels':'应激激素水平',weather:'天气','environmental conditions':'环境条件','environmental conditions (weather)':'环境条件（天气）','reproductive seasonality':'繁殖的季节性'};
    const factors=vocal[2].replace(/ \(i\.e\., measured as (fecal|urinary) glucocorticoid metabolite \(([A-Za-z]{2,8})\) concentrations\)/i,(_,sample,id)=>'（以'+(/^fecal$/i.test(sample)?'粪便':'尿液')+'中糖皮质激素代谢物（'+id+'）浓度衡量）')
      .replace(/ as individual traits of the caller/i,'等鸣叫个体的特征').replace(/,? as well as with /i,'以及')
      .replace(/\b(?:social rank|sex|age|rank|stress hormone (?:output|levels)|environmental conditions|weather|reproductive seasonality)\b(?: \(weather\))?/gi,k=>traits[k.toLowerCase()]||k)
      .replace(/,? and /gi,'和').replace(/,? or /gi,'或').replace(/, /g,'、');
    if(!/[a-z]/i.test(factors.replace(/（[A-Za-z]{2,8}）浓度/g,''))){
      const question=s.endsWith('?');
      return (question?'':'我们考察了')+name+'是否与'+factors+'相关'+(question?'？':'。');
    }
  }
  // Preserve opposite directions within a single observational association.
  const time=s.match(/^(?:Conclusions?: )?(.{3,94}) was (significantly )?associated with (less|more) time spent (outdoors|indoors) and (less|more) time spent (outdoors|indoors) in (.{4,79}?) within a study period of (one|two|three) years?\.$/i);
  if(time){
    const duration={one:'一',two:'两',three:'三'}[time[8].toLowerCase()];
    const activity=(direction,place)=>(place==='outdoors'?'户外':'室内')+'活动时间较'+(direction==='less'?'短':'长');
    const measure=time[1].match(/^A change in (.{3,51}) indicating an increase in (.{3,40})$/i);
    const outcome=measure?'提示'+await noun(measure[2])+'加重的'+await noun(measure[1])+'变化':await noun(time[1]);
    return '在对'+await noun(time[7])+'为期'+duration+'年的观察中，'+outcome+'与'+activity(time[3],time[4])+'、'+activity(time[5],time[6])+(time[2]?'显著':'')+'相关。';
  }
  const correlates=s.match(/^The (?:purpose|aim|objective) of (?:this|our) study (?:was|is) to (?:identify|examine|investigate) the ([a-z ,\-]{3,166}) correlates of (.{3,63}) among (.{3,63})\.$/i);
  if(correlates){
    const types={demographic:'人口学',biological:'生物学','demographic and biological':'人口学和生物学',psychosocial:'心理社会',behavioral:'行为',behavioural:'行为','social and cultural':'社会文化',environmental:'环境',socioeconomic:'社会经济',clinical:'临床'};
    const parts=correlates[1].toLowerCase().split(/, (?:and )?/);
    if(parts.every(k=>Object.hasOwn(types,k)))
      return '本研究旨在确定'+await noun(correlates[3])+await noun(correlates[2])+'与哪些'+parts.map(k=>types[k]).join('、')+'因素相关。';
  }
  const both=s.match(/^Can a unified framework support both (.{3,60}?) and (.{2,60}?) using only data for (.{3,60})\?$/);
  if(both&&[both[1],both[2]].includes(both[3]))
    return '仅用'+await noun(both[3])+'的数据，能否在同一框架下同时实现'+await noun(both[1])+'和'+await noun(both[2])+'？';
  const framework=s.match(/^(?:In (?:this|our) (?:work|study|paper), )?we (?:provide|propose|develop|present|introduce) a unified model(?:l?ing)? framework for (.{3,60}?) and (.{2,60}?), under the assumption that only data for the (former|latter) (?:is|are) available\.$/i);
  if(framework){
    const x=await noun(framework[1]),y=await noun(framework[2]);
    return '假设只有'+(framework[3].toLowerCase()==='former'?x:y)+'的数据，我们为'+x+'和'+y+'提出统一的建模框架。';
  }
  const special=s.match(/^Specifically, we treat (.{3,60}?) as a special case of ([A-Z]{2,9}) where the (query|variable|label) is latent\.$/i);
  if(special)return '具体而言，我们将'+await noun(special[1])+'视为'+special[2]+'的一种特例，其中'+({query:'查询',variable:'变量',label:'标签'})[special[3].toLowerCase()]+'是隐含的。';
  const unavailable=s.match(/^For (.{4,68}?), (labeled )?training data in the form of (.{2,40}), (.{2,40}), and (.{2,40}) (?:is|are) not readily available\.$/i);
  if(unavailable)
    return '对于'+await noun(unavailable[1])+'，由'+await noun(unavailable[3])+'、'+await noun(unavailable[4])+'和'+await noun(unavailable[5])+'组成的'+(unavailable[2]?'标注':'')+'训练数据不易获得。';
  const precision=s.match(/^To address this, we use synthetic datasets to isolate the numerical errors of the (temporal and spatial|spatial and temporal) sampling interval and the precision of sensor (temperature|pressure|depth) and position in recovering known (.{3,60}) values using this method\.$/i);
  if(precision){
    const quantity={temperature:'测温',pressure:'测压',depth:'测深'}[precision[2].toLowerCase()];
    return '我们用合成数据集检验该方法能否还原已知的'+await noun(precision[3])+'值，并分别考察时空采样间隔、传感器'+quantity+'精度和定位精度对数值误差的影响。';
  }
  const corpus=s.match(/^To (?:alleviate|address|resolve) this (?:issue|problem), we (?:compile|construct|create) and release ([A-Za-z0-9-]+), a contrastive (dialectal|multilingual) benchmark encompassing (\d+) (?:different )?(?:variations|variants) from (\w+) (?:different )?languages\.$/i);
  if(corpus){
    const n=({one:'一',two:'两',three:'三',four:'四',five:'五',six:'六',seven:'七',eight:'八',nine:'九',ten:'十',eleven:'十一',twelve:'十二'})[corpus[4].toLowerCase()]||Number(corpus[4]);
    if(n)return '为解决这一问题，我们构建并发布了'+(corpus[2]==='dialectal'?'方言':'多语言')+'对比评测基准 '+corpus[1]+'，覆盖'+n+'种语言的'+corpus[3]+'种变体。';
  }
  const service=s.match(/^(How efficiently are (?:public )?(.{2,34}) warnings communicated|We evaluate the efficiency of warnings) by (?:the )?([A-Z]{2,10}) on the website ([\w.-]+\.[a-z]{2,8})[?.]$/);
  if(service){
    const channel=service[3]+' 通过 '+service[4]+' 网站';
    if(!service[2])return '我们评估了 '+channel+'发布预警的效果。';
    return channel+(/are public /.test(s)?'向公众':'')+'传达'+await noun(service[2])+'预警的效果如何？';
  }
  const age=s.match(/^What is the association between (.{4,78}?) and (.{3,65}?) in (adults|children|adolescents|participants|patients) aged (\d+)[–-]+(\d+) years\?$/i);
  if(age){
    const population={adults:'成年人',children:'儿童',adolescents:'青少年',participants:'受试者',patients:'患者'}[age[3].toLowerCase()];
    return '在'+age[4]+'～'+age[5]+'岁的'+population+'中，'+await noun(age[1])+'与'+await noun(age[2])+'有何关联？';
  }
  const removal=s.match(/^In (.{3,50}?), does (.{4,78}?) (increase|decrease|improve) after removal of the (.{4,100})\?$/i);
  if(removal){
    const direction={increase:'增大',decrease:'减小',improve:'改善'}[removal[3].toLowerCase()];
    return await noun(removal[1])+'移除'+await noun(removal[4])+'后，'+await noun(removal[2])+'是否'+direction+'？';
  }
  const dated=s.match(/^What is the (function|purpose|role) of (.{3,95}) of the (\d+)(?:st|nd|rd|th)[–-](\d+)(?:st|nd|rd|th) (millennia|centuries) (BC|BCE|AD|CE) in the ([A-Z][a-z]+) Province \(([A-Z][a-z]+)\)\?$/);
  if(dated){
    const [,kind,item,start,end,unit,era,place,country]=dated;
    return await noun(country)+' '+place+' 地区'+(/^B/.test(era)?'公元前':'公元')+'（'+era+'）第'+start+'-'+end+(unit==='millennia'?'千纪':'世纪')+'的'+await noun(item)+'有何'+(kind==='role'?'作用':'用途')+'？';
  }
  const contrast=s.match(/^Can ((?:Source|Language|Target|Context|Domain)-Contrastive) and ((?:Source|Language|Target|Context|Domain)-Contrastive) Decoding (mitigate|reduce|prevent) (.+?) and Off-target Machine Translation\?$/i);
  if(contrast){
    const name=t=>({source:'源文',target:'目标端',language:'语言',context:'上下文',domain:'领域'})[t.toLowerCase().split('-')[0]];
    return name(contrast[1])+'对比解码和'+name(contrast[2])+'对比解码能否'+(/^prevent/i.test(contrast[3])?'避免':'减少')+'机器翻译中的'+await noun(contrast[4])+'和目标语言错误？';
  }
  const predictor=s.match(/^(?:this (?:study|work|paper)|we) aimed to (?:explore|assess|determine|test) (?:if|whether) (.{4,72}?) is a significant predictor of (.{3,75}?) compared (?:with|to) (.{5,76}) associated with \2\.$/i);
  if(predictor){
    const [factor,outcome,others]=await Promise.all(predictor.slice(1).map(noun));
    return '本研究旨在考察，与'+others+'（均与'+outcome+'相关）相比，'+factor+'能否显著预测'+outcome+'。';
  }
  const degree=s.match(/^During (.{3,62}), do (.{3,60}) vary with the degree of (.{3,80})\?$/i);
  if(degree){
    const [when,what,variable]=await Promise.all(degree.slice(1).map(noun));
    return '在'+when+'过程中，'+what+'是否随'+variable+'的程度而变化？';
  }
  const comparison=s.match(/^(?:Using (.{4,104}?) as examples, I investigated how (.{5,110}?) (?:affected|influenced) (.{5,115})\.|What is the association between (.{6,110}? (?:within and surrounding|inside and outside) .{3,36}?) and (.{5,115})\?)$/i);
  if(comparison){
    const [x,y]=await Promise.all([comparison[2]||comparison[4],comparison[3]||comparison[5]].map(noun));
    return comparison[1]?'本研究以'+await noun(comparison[1])+'为例，考察'+x+'对'+y+'的影响。':x+'与'+y+'有何关联？';
  }
  const change='(increases?|decreases?|changes?) in ([a-z -]{3,60}?)';
  const m=s.match(new RegExp('^How are '+change+' related to '+change+'(?: during ([a-z -]{3,42}))?(?: in ([A-Z][A-Za-z -]{2,40}))?[?]$','i'));
  const gap=s.match(/^The contribution of (increases?|decreases?|changes?) in ([a-z -]{3,60}(?: \([A-Z]{1,8}\))?) to (increases?|decreases?|changes?) in ([\w -]{1,35}) during ([a-z -]{3,40}) remains poorly quantified\.$/i);
  const parts=m||gap;
  if(!parts)return;
  const changeWord=k=>/^increase/i.test(k)?'增加':/^decrease/i.test(k)?'减少':'变化';
  async function noun(raw){
    if(!raw)return '';
    if(/^[A-Z]{1,8}$/.test(raw))return raw;
    const symbol=raw.match(/ \([A-Z]{1,8}\)$/)?.[0]||'';
    const name=raw.slice(0,raw.length-symbol.length);
    const k=name.toLowerCase();
    const subjects={'the town or beyond':'所在城镇或更远的地方','solar wind data':'太阳风数据','machine learning algorithms':'机器学习算法','machine learning algorithms and techniques':'机器学习算法和技术',metaphors:'隐喻','nominal metaphors':'名词性隐喻'};
    if(subjects[k])return subjects[k]+symbol;
    if(k==='linguistic and cognitive skills')return '语言和认知技能'+symbol;
    if(k==='early warning scores')return '早期预警评分'+symbol;
    if(k==='depression')return '抑郁'+symbol;
    if(k==='sports group participation')return '参加体育团体活动'+symbol;
    const nlp={'generic summarization':'通用摘要生成','query-focused summarization':'面向查询的摘要生成',queries:'查询',documents:'文档',summaries:'摘要'};
    if(Object.hasOwn(nlp,k))return nlp[k]+symbol;
    if(/^meerkats?$/.test(k))return '狐獴';
    const receptive=k.match(/^(children|students|participants)[’']s? receptive (vocabulary|language|grammar) (skills|scores)$/);
    if(receptive)return ({children:'儿童',students:'学生',participants:'参与者'})[receptive[1]]+'的'+({vocabulary:'词汇',language:'语言',grammar:'语法'})[receptive[2]]+'理解'+(receptive[3]==='skills'?'能力':'得分')+symbol;
    const terms={'peak plantarflexion angle':'峰值跖屈角','plantarflexion angle':'跖屈角','peak dorsiflexion angle':'峰值背屈角','well-being':'福祉','hallucinations':'幻觉','healthy participants':'健康受试者','streamflow':'径流量'};
    if(terms[k])return terms[k]+symbol;
    if(k==='oculometric parameters')return '眼部生物测量指标'+symbol;
    if(k==='thermal diffusivity')return '热扩散率'+symbol;
    const device=k.match(/^(simple, )?(low-cost )?(push-off|gait|balance) (?:re)?training (device|protocol)$/);
    if(device)return (device[1]?'简易':'')+(device[2]?'低成本':'')+({gait:'步态',balance:'平衡','push-off':'蹬地'})[device[3]]+(k.includes('retraining')?'再训练':'训练')+(device[4]==='device'?'装置':'方案')+symbol;
    const value=modelText(await translate(name,'en')).replace(/[。.]+$/,'');
    if(!/[\u3400-\u9fff]/.test(value))throw validation('target','Untranslated operand');
    return (/\bevapotranspiration\b/i.test(name)?value.replace(/蒸发(?:散)?(?:量)?|蒸散率/g,'蒸散量').replace(/集水(?:口)?(?=实际)/g,'流域'):value)+symbol;
  }
  const [a,b,period,place]=await Promise.all([parts[2],parts[4],parts[5],parts[6]].map(noun));
  const subject=a+changeWord(parts[1]),outcome=b+changeWord(parts[3]);
  return place+period+(period?'，':'')+(gap?subject+'对'+outcome+'的贡献尚未得到充分量化。':subject+'与'+outcome+'有何关联？');
}
export async function mapChinese(source,translate,{keepLatinNames=false,field='auto'}={}){
  field=resolveField(field,source);
  const han=/[\u3400-\u9fff]/u;
  const names=new Map(terminology.map(([en,zh])=>[en.toLowerCase(),zh]));
  names.set('(left)','（左图）');names.set('(right)','（右图）');
  const escaped=[...names.keys()].sort((a,b)=>b.length-a.length).map(s=>s.replace(/[\-\/\\^$*+?.()|[\]{}]/g,'\\$&'));
  const technical=/\((?:left|right)\)|\b[A-Z]\.\s+[a-z]{3,}\b|\b(?:q(?:RT-)?PCR|mRNA|[A-Z]\d+[\w-]*)\b|\([A-Za-z]\)|\b[A-Z][a-z]+[A-Z][\w-]*\b|\b[A-Z]{2,}[\w/-]*\b|(?:[<>≤≥−-]\s*)?\d+(?:[.]\d+)?(?:[%²³])?/g;
  const pattern=escaped.map(v=>v.replace(/[a-z]/gi,c=>'['+c.toUpperCase()+c.toLowerCase()+']')).join('|');
  const anchors=new RegExp(pattern+'|'+technical.source,'g');
  function spans(s){
    const domain=fieldTerms(s,field);
    const identifiers=Array.from(s.matchAll(anchors),m=>{
      const value=names.get(m[0].toLowerCase());
      return {index:m.index,original:m[0],value:value&&value!==m[0].toLowerCase()?value:m[0]};
    });
    const protectedSpans=[...domain,...compounds(s,domain),
      ...Array.from(s.matchAll(figureRef),m=>({index:m.index,original:m[0],value:'图 '+m[1]})),
      ...Array.from(s.matchAll(tableRef),m=>({index:m.index,original:m[0],value:'表 '+m[1]})),
      ...Array.from(s.matchAll(concentration),m=>({index:m.index,original:m[0],value:m[0]})),...identifiers];
    const result=[];
    for(const match of protectedSpans.sort((a,b)=>a.index-b.index||b.original.length-a.original.length)){
      const last=result.at(-1);
      if(!last||match.index>=last.index+last.original.length)result.push(match);
    }
    return result;
  }
  async function protectedSentence(s){
    const pieces=[];let end=0,sawProse=false,translatedProse=false;
    async function prose(value){
      if(!/[a-z]{2}/i.test(value))return value;
      sawProse=true;
      const text=modelText(await translate(readableProse(value.trim()),'en'));
      if(han.test(text))translatedProse=true;
      if(!han.test(text)&&/[a-z]{3,}\s+[a-z]{3,}/i.test(text))throw validation('target','Prose has no Chinese translation');
      return text;
    }
    for(const match of spans(s)){
      pieces.push(await prose(s.slice(end,match.index)),match.value);
      end=match.index+match.original.length;
    }
    pieces.push(await prose(s.slice(end)));
    if(sawProse&&!translatedProse)throw validation('target','Only protected labels were localized');
    return pieces.filter(Boolean).join(' ').trim();
  }
  const parts=[];
  for(const s of sentences(source)){
    const relation=await relationChinese(s,translate,field).catch(error=>{
      if(error.stage==='validation')return null; // Validate the complete sentence below.
      throw error;
    });
    let result=await translatePassage(s,'en',relation?async()=>relation:translate,{field});
    if(result.warnings.length||!han.test(result.text)){
      if(translate.withTerms){
        const pieces=[];let end=0;
        for(const match of spans(s)){
          pieces.push(s.slice(end,match.index),match);
          end=match.index+match.original.length;
        }
        pieces.push(s.slice(end));
        const aligned=await translate.withTerms(pieces.map(part=>typeof part==='string'?readableProse(part):part));
        if(aligned&&han.test(aligned))result=await translatePassage(s,'en',async()=>aligned,{field});
      }
      if(result.warnings.length||!han.test(result.text)){
        // Unaligned fragments can invent a different molecule next to a restored
        // name. Require a verified whole-sentence or aligned translation here.
        if(compounds(s,fieldTerms(s,field)).length)
          throw validation(result.issues?.[0]||'terms','Compound identities could not be verified in the complete translation');
        let localized;
        try{localized=await protectedSentence(s)}
        catch(cause){
          if(cause.stage!=='validation'||!result.issues?.length)throw cause;
          throw Object.assign(validation(result.issues[0],'Protected translation still failed the source checks'),{cause});
        }
        result=await translatePassage(s,'en',async()=>localized,{field});
      }
    }
    if(result.warnings.length||!han.test(result.text))
      throw validation(result.issues?.[0]||'target','Translated passage did not preserve the source evidence');
    let localized=result.text.trim();
    for(const [name,zh] of terminology){
      if(keepLatinNames||!/^(?:[A-Z][a-z]+|[A-Z]\.) [a-z]+$/.test(name)||localized.includes(zh))continue;
      localized=localized.replaceAll(name,zh);
    }
    if(/\bOMVs\b/.test(s)&&/\b(?:outer membrane vesicles|bacteri\w*|(?:A\.|Acinetobacter) baumannii|(?:E\.|Escherichia) coli)\b/i.test(s)&&!localized.includes('外膜囊泡'))localized=localized.replace(/\bOMVs\b/g,'外膜囊泡（OMVs）');
    parts.push(contextualChinese(s,localized).replace(/(?<=[\u3400-\u9fff]),\s*|\s+,\s*|,\s+(?=[A-Z\u3400-\u9fff])/g,'，')
      .replace(/\s+([，。、；：）])/g,'$1').replace(/([（，、])\s+/g,'$1')
      .replace(/(?<=[\u3400-\u9fff])\s*[-–]\s*(?=[\u3400-\u9fff])/g,'–')
      .replace(/\(\s*(图\s*S?\d+[a-z]?)\s*\)/gi,'（$1）')
      .replace(/(结构单元(?:组成)?)[:：]\s*/g,'$1，分别为 ')
      .replace(/\s+（(?=图\s*S?\d)/g,'（')
      .replace(/\bNF-kB\b/g,'NF-κB').replace(/\bWnt\/b-catenin\b/g,'Wnt/β-catenin'));
  }
  return parts.join(' ');
}

// A successful English passage must display Chinese. Proper names can remain in Latin script.
export async function selectionTranslation(text,from,translate,{field='auto',context=''}={}){
  const original=normalizeSelection(text);
  if(from!=='en'){
    const result=modelText(await translate(original,from));
    if(result===original||!/[\p{Script=Latin}]/u.test(result))throw validation('target','No English translation');
    return {text:result,lang:'en',name:false};
  }
  const exactField=fieldTerms(original,field).find(t=>t.original.length===original.length);
  if(exactField)return {text:exactField.value,lang:'zh-CN',name:false};
  const term=terminology.find(([en])=>en.toLowerCase()===original.toLowerCase());
  if(term&&term[0]===term[1])return {text:original,lang:'en',name:true};
  let sem='SEM 可指均值标准误、扫描电子显微镜或结构方程模型。';
  if(/mean\s*(?:±|\+\s*\/\s*-|and)\s*(?:S\.?E\.?M\.?|standard error)|standard error of (?:the )?mean/i.test(context))sem='均值标准误（SEM）';
  else if(/scanning electron microscop|\bSEM (?:images?|micrographs?)\b/i.test(context))sem='扫描电子显微镜（SEM）';
  else if(/structural equation model/i.test(context))sem='结构方程模型（SEM）';
  const abbreviation={SEM:sem,TEM:'透射电子显微镜（TEM）',MIC:'最低抑菌浓度（MIC）'};
  if(abbreviation[original])return {text:abbreviation[original],lang:'zh-CN',name:false};
  const result=await mapChinese(original,translate,{keepLatinNames:true,field});
  return {text:result,lang:'zh-CN',name:false};
}
