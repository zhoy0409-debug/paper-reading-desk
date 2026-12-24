/* Name the scientific relationship at the center of a map and keep its evidence. */
(() => {
  'use strict';
  const clean=s=>String(s||'').trim().replace(/\s+/g,' ').replace(/[.。;；]+$/,'');
  const norm=s=>clean(s).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'');
  const han=s=>/[\u3400-\u9fff]/u.test(s);
  const terms=s=>new Set((s.toLowerCase().match(/[a-z][a-z0-9-]{2,}/g)||[]).filter(w=>! /^(the|and|how|for|with|study|using|effects?|role|from|this|that|different|what|between|evidence|review|main|systematic|results?|article|research|paper|which|have|does|our|cochrane)$/.test(w)));
  const overlap=(a,b)=>{const bt=terms(b);return [...terms(a)].filter(t=>bt.has(t)).length};
  const lower=s=>/^[A-Z][a-z]+\s+[A-Z][a-z]+(?:\s|$)/.test(s)?s.replace(/\b[A-Z][a-z]+\b/g,w=>w.toLowerCase()):s;
  const midSentence=s=>s.replace(/^(?:A|An|The|Single|Image|Optical|Thermal|Clinical|Cellular|Neuronal|Pharyngeal|Molecular|Structural|Physical|Mechanical|Microglial|Drought|Community|Dynamic|Polarization|Ultrasound|Iron|Respiratory|Rehabilitation|Semi|High)\b/,w=>w.toLowerCase());
  const phrase=s=>midSentence(s.replace(/\b(?:After|Using|During|Among|Across|And|With|On|Of|In|For|From|To|By|The|Or|Between|As|Multi|Total|Two|Changes|Effects|Applications|Methods|Analyses|Analysis|Analytics|Therapy|Survivors)\b/g,w=>w.toLowerCase()));
  // Prefer capitalization found in running text over capitalization from title case.
  function titleCase(t,rows){
    if(han(t)||/[?？]/.test(t))return t;
    const words=new Set(rows.filter(r=>r.page<=3).flatMap(r=>String(r.text).match(/\b[a-z]{4,}\b/g)||[]));
    return t.replace(/\b[A-Z][a-z]{3,}\b(?!:)/g,w=>words.has(w.toLowerCase())?w.toLowerCase():w);
  }
  const generic=/^(?:(?:how|why) (?:does|is) (?:this|it) (?:work|possible|important|relevant|necessary|matter)|what (?:is known|does this (?:paper|study) add)|这是为什么|(?:本文|本研究|该综述)的?(?:主要|关键|核心)?(?:研究)?(?:结果|结论|目的|发现)(?:是)?(?:什么|如何|有哪些))[?？]$/i;
  const heading=/^what (?:is|are|was|were) (?:the )?(?:(?:main|major|key|primary|principal) )?(?:aims?|findings?|results?|purposes?|conclusions?|objectives?|implications?|strengths?|limitations?)(?: (?:of|from) (?:this|the|our) (?:cochrane |systematic )?(?:study|paper|review|research|article|trial))?\?$/i;
  function usable(s){
    return s&&s.length<=240&&!generic.test(s)&&!heading.test(s)&&!/(?:\b(?:in|of|for|with|based|and|among|this|to|by|a|an|the)|[,;:：，；])\s*[?？]$/i.test(s)&&
      !/(?:https?:|@|\.pdf\b|copyright|\b(?:we|our study) (?:found|showed|observed|reported|concluded)\b|[。！？?].+\?|[!?]\s+\S)/i.test(s);
  }
  const verbs={instructs:'instruct',drives:'drive',mediates:'mediate',influences:'influence',affects:'affect',shapes:'shape',
    regulates:'regulate',controls:'control',modulates:'modulate',promotes:'promote',supports:'support',inhibits:'inhibit',governs:'govern',predicts:'predict',
    suppresses:'suppress',reduces:'reduce',increases:'increase',prevents:'prevent',improves:'improve',impairs:'impair',enhances:'enhance',requires:'require',limits:'limit',protects:'protect',induces:'induce'};
  const predicate=new RegExp('^(.{2,100}?) ('+Object.keys(verbs).join('|')+') (.+)$','i');
  const coordinated=new RegExp('\\b(and|but|or) ('+Object.keys(verbs).join('|')+')\\b','gi');
  function verbal(subject,verb,object){
    // Invert once for coordinated statements. Keep both outcomes and their polarity.
    if(/\b(?:that|which|who|how|why|whether|what|to|can|will|may|could)\b/i.test(subject))return '';
    const other=object.replace(coordinated,(_,join,v)=>join+' '+verbs[v.toLowerCase()]);
    return 'How does '+midSentence(subject)+' '+verbs[verb.toLowerCase()]+' '+other+'?';
  }
  function effect(subject,outcome){
    if(/\b(?:and|versus|vs[.]?)\b/i.test(subject)||/s$/i.test(subject)&&!/(?:ss|is|us)$/i.test(subject))
      return 'What is the effect of '+subject+' on '+outcome+'?';
    return 'What effect does '+subject+' have on '+outcome+'?';
  }
  function direct(clause){
    if(/^(?:how|why|when|where)\s+(?:it|this|they|these|its|their)\b/i.test(clause))return '';
    const m=clause.match(/^(how|why|when|where)\s+(.+?)\s+(is|are|was|were|can|could|may|might|should|instructs?|drives?|mediates?|affects?|shapes?|regulates?|controls?|modulates?|governs?|influences?|varies|differs?|changes?|interacts?|suppress(?:es)?|promotes?|inhibits?|reduces?|supports?|improves?)\s+(.+)$/i);
    if(!m)return '';
    const [,word,subject,verb,object]=m,lead=word[0].toUpperCase()+word.slice(1).toLowerCase();
    if(/\b(?:how|why|whether|what|to)\b/i.test(subject))return '';
    if(/^(is|are|was|were|can|could|may|might|should)$/i.test(verb))return lead+' '+verb+' '+subject+' '+object+'?';
    const base=verbs[verb.toLowerCase()]||({varies:'vary',changes:'change',differs:'differ',interacts:'interact'})[verb.toLowerCase()]||verb;
    const end=object.replace(coordinated,(_,join,v)=>join+' '+verbs[v.toLowerCase()]);
    return lead+' '+(base===verb?'do':'does')+' '+subject+' '+base+' '+end+'?';
  }
  function relation(value){
    const t=clean(value).replace(/([?？])\s*[-–—:]\s*(?:(?:a|an) )?(?:cochrane |systematic )?review(?: summary)?(?: with commentary)?$/i,'$1')
      .replace(/:\s*(?:(?:a|an) )?(?:(?:prospective|retrospective|randomi[sz]ed|controlled|cross-sectional|multicent(?:er|re)|systematic|scoping|pilot|cohort|clinical|computational|case[- ]series|network|literature)[ -]+)*(?:study protocol|protocol|study|trial|review|meta[- ]?analysis)\b.*$/i,'');
    if(/[?？]$/.test(t))return t.length>=(han(t)?8:15)&&t.length<=220&&usable(t)?t:'';
    let m;
    if(han(t)){
      const c=t.replace(/^(?:目的[：:]\s*|(?:本研究|本文|我们)(?:的?(?:主要)?目的(?:是|在于)|旨在|试图)?)?(?:探讨|阐明|考察|检验|比较|评估|评价|分析|明确|研究了)?\s*/,'');
      if(/如何|为何|为什么|能否|是否/.test(c))return c.replace(/[？?]$/,'')+'？';
      if(m=c.match(/^(.+?)对(.+?)的(?:影响|作用)(?:及其|与其|及|与)(?:作用)?机制(?:的?研究|分析)?$/))return m[1]+'对'+m[2]+'有何影响，作用机制是什么？';
      if(m=c.match(/^(.{3,}?)的?(?:发生|形成|发病)机制(?:的?研究|分析)?$/))return m[1]+'的发生机制是什么？';
      if(m=c.match(/^(.+?(?:预测|评估|诊断)模型)的?(?:构建|建立|开发)(?:及|与|和)(外部|内部)?验证(?:研究)?$/))return '如何构建'+m[1]+'，'+(m[2]||'')+'验证表现如何？';
      if(m=c.match(/^(.{4,}?干预)的?效果(?:研究|分析|评价)?$/))return m[1]+'的效果如何？';
      if(m=c.match(/^(.+?)在(.+?)方面的差异(?:研究|分析)?$/))return m[1]+'在'+m[2]+'方面有何差异？';
      if(m=c.match(/^(.+?)在(.+?)中的(?:疗效|有效性)(?:及|与)安全性(?:研究|分析|评价)?$/))return m[1]+'在'+m[2]+'中的疗效和安全性如何？';
      if(m=c.match(/^(.+?)对(.+?)的(?:预测价值|预测效能)(?:研究|分析)?$/))return m[1]+'对'+m[2]+'的预测能力如何？';
      if(m=c.match(/^(.+?)在(.+?)中的(?:应用|诊断价值|应用价值)(?:研究|分析)?$/))return m[1]+'在'+m[2]+'中有何应用价值？';
      if(m=c.match(/^(.+?)对(.+?)的(?:作用|影响)机制(?:研究|分析)?$/))return m[1]+'通过什么机制作用于'+m[2]+'？';
      if(m=c.match(/^(.+?)在(.+?)中的(?:作用机制|机制)(?:研究|分析)?$/))return m[1]+'在'+m[2]+'中通过什么机制发挥作用？';
      if(m=c.match(/^(.{2,28}?(?:法|模型))研究(.+的.+)$/))return '用'+m[1]+'能怎样描述'+m[2]+'？';
      if(m=c.match(/^(.+?)对(.+?)的(?:影响|作用|效果)(?:研究|分析)?$/))return m[1]+'对'+m[2]+'有何影响？';
      if(m=c.match(/^(.+?)在(.+?)中的作用(?:研究)?$/))return m[1]+'在'+m[2]+'中起什么作用？';
      if(m=c.match(/^(.+?)(?:与|和)(.+?)的(?:关系|关联|相关性)(?:研究|分析)?$/))return m[1]+'与'+m[2]+'有何关联？';
      return '';
    }
    if(m=t.match(/^(.+?) (?:under|over)estimat(?:e|es|ed) (.+?) (?:compared (?:with|to)|relative to) (.+)$/i))
      return 'How do '+midSentence(m[1])+' and '+m[3]+' compare when estimating '+m[2]+'?';
    if(m=t.match(/^(?:(.{2,70}?) )?mechanisms? (governing|underlying|driving|regulating|mediating) (.+)$/i)){
      const verb={governing:'govern',underlying:'underlie',driving:'drive',regulating:'regulate',mediating:'mediate'}[m[2].toLowerCase()];
      const qualifier=m[1]?midSentence(m[1])+' ':'';
      return 'What '+qualifier+'mechanisms '+verb+' '+m[3]+'?';
    }
    if(m=t.match(/^(?:the )?effects? \((benefits and (?:harms|risks))\) of (.+?) ((?:in|among|for) .+)$/i))return 'What are the '+m[1]+' of '+m[2]+' '+m[3]+'?';
    if(m=t.match(/^(?:the )?(combined|joint|relative|comparative) effects? of (.+?) on (.+)$/i))return 'What is the '+m[1].toLowerCase()+' effect of '+m[2]+' on '+m[3]+'?';
    if(m=t.match(/^(?:the )?(?:effects?|impact|influence) of (.+?) (?:on|against) (.+)$/i))return effect(m[1],m[2]);
    if(m=t.match(/^(?:the )?(?:(?:comparative|relative) )?((?:efficacy|effectiveness|safety|feasibility)(?: and (?:efficacy|effectiveness|safety|feasibility))?) of (.+)$/i))return 'What '+(/ and /i.test(m[1])?'are':'is')+' the '+m[1].toLowerCase()+' of '+m[2]+'?';
    if(m=t.match(/^(?:the )?(?:(?:diagnostic|predictive|prognostic) )?(accuracy|reliability|validity|specificity|sensitivity) of (.+)$/i))return 'What is the '+phrase(t.replace(/^the /i,'').replace(/^[A-Z]/,w=>w.toLowerCase()))+'?';
    if(m=t.match(/^(?:the )?((?:intra|inter)[- ](?:observer|rater|reader) (?:reliability|agreement)) of (.+)$/i))return 'What is the '+m[1]+' of '+m[2].replace(/\s+®/g,'®')+'?';
    if(m=t.match(/^(.{2,90}?) as ((?:a|an) (?:surrogate |predictive |prognostic |diagnostic |potential )*(?:marker|biomarker|predictor|indicator|endpoint) (?:for|of) .+)$/i))return 'Can '+phrase(m[1])+' serve as '+m[2]+'?';
    if(m=t.match(/^(?:the )?(?:association|relationship|correlation) between (.+?) and (.+)$/i))return 'What is the association between '+m[1]+' and '+m[2]+'?';
    if(m=t.match(/^(?:the )?role of (.+?) in (.+)$/i))return 'What role does '+m[1]+' play in '+m[2]+'?';
    if(m=t.match(/^(?:the )?mechanisms? (?:of|behind|for) (.+)$/i))return 'What mechanisms explain '+m[1]+'?';
    if(m=t.match(/^(?:the )?(quality of life|disease burden|health outcomes|clinical outcomes) (among|in|after|following) (.+)$/i))return 'What is known about '+m[1].toLowerCase()+' '+m[2]+' '+m[3]+'?';
    if(m=t.match(/^(?:the )?(?:structural|molecular|biological|physical) (?:basis|mechanisms?) (?:of|for|underlying) (.+)$/i))return 'What mechanism explains '+m[1]+'?';
    if(m=t.match(/^(?:the )?(?:first |direct )?(?:observation|detection|identification) of (.+)$/i))return 'What evidence establishes the presence of '+m[1]+'?';
    if(m=t.match(/^(?:the )?(prevalence|incidence|distribution|frequency|performance) of (.+?) (in|among|across|during) (.+)$/i))return 'What is the '+m[1].toLowerCase()+' of '+m[2]+' '+m[3]+' '+m[4]+'?';
    if(m=t.match(/^targeting (.+?) for (?:therapeutics|therapies|treatment) (?:in|of) (.+)$/i))return 'What evidence supports targeting '+m[1]+' to treat '+m[2]+'?';
    if(m=t.match(/^predicting (.+?) (?:from|using) (.+)$/i))return 'Can '+m[2]+' predict '+m[1]+'?';
    if(m=t.match(/^(?:implementation|development|evaluation) of (.+?) to predict (.+)$/i))return 'How well can the '+m[1].replace(/ (algorithm|model|method) based /i,' $1-based ')+' predict '+m[2]+'?';
    if(m=t.match(/^(.+?) monitoring of (.+)$/i))return 'How well can '+midSentence(m[1])+' monitor '+m[2]+'?';
    if(m=t.match(/^(.+?) for (?:improved|enhanced) (.+)$/i)){
      let subject=lower(m[1]);
      if(/\b(?:film|membrane|technique|model|method|platform|device|circuit|sensor)$/i.test(subject)&& !/^(?:a|an|the|this|our)\s/i.test(subject)){
        subject=(/^[aeiou]/i.test(subject)?'an ':'a ')+subject.replace(/^(Ultrathin|Optical|Novel|Flexible|Efficient)\b/,w=>w.toLowerCase());
      }
      return 'Can '+subject+' improve '+m[2]+'?';
    }
    if(m=t.match(/^(.+?) (?:versus|vs\.?) (.+?) for (.+)$/i))return 'How do '+m[1]+' and '+m[2]+' compare for '+m[3]+'?';
    if(m=t.match(/^([A-Za-z]+)[–—-]([A-Za-z]+) (?:spectrum|trade-?offs?) in (.+)$/i))return 'How does the balance between '+m[1].toLowerCase()+' and '+m[2].toLowerCase()+' shape '+lower(m[3])+'?';
    if(m=t.match(/^(.{2,90}?) (?:is|are) associated with (.+)$/i))return 'What is the association between '+m[1]+' and '+m[2]+'?';
    if(m=t.match(/^(.+?) requires (.+)$/i))return 'What role does '+m[2]+' play in '+midSentence(m[1])+'?';
    if(m=t.match(predicate))return verbal(m[1],m[2],m[3]);
    return '';
  }
  // Some titles identify a method, data resource or study design rather than an
  // effect. Ask what the source describes without asserting efficacy or causation.
  function topicQuestion(title){
    const t=clean(title);
    if(!t||han(t)||/[?？]/.test(t)||/\b(?:we|our|it|this study|these)\b/i.test(t))return '';
    let m;
    if(m=t.match(/^(?:a |an )?(?:pilot |feasibility )?(?:study|trial) of (.+?) (for|in|among) (.+?): (?:a |an )?case[- ]series\b/i))
      return 'What was observed with '+phrase(m[1])+' '+m[2].toLowerCase()+' '+phrase(m[3])+' in this case series?';
    if(m=t.match(/^(.+?): (?:a |an )?case report\b/i))
      return 'What does this case report describe about '+phrase(m[1])+'?';
    if(m=t.match(/^(.+?): (?:a |an )?(?:study )?protocol for (?:a |an )?(?:systematic|scoping) review\b/i))
      return 'How will the review assess '+phrase(m[1])+'?';
    if(m=t.match(/^development of (.+?): (?:a )?feasibility study\b/i))
      return 'How feasible is '+(/^[A-Z ,'-]+$/.test(m[1])?m[1].toLowerCase():m[1])+'?';
    if(m=t.match(/^(.+?) findings (after|during|following) (.+?): (.+)$/i))
      return 'What '+phrase(m[4])+' can be seen on '+midSentence(m[1])+' '+m[2].toLowerCase()+' '+phrase(m[3])+'?';
    if(m=t.match(/^(?:exploring |evaluating )?(?:the )?applications? of (.+?) in (.+?)(?:: .*)?$/i))
      return 'How is '+phrase(m[1])+' applied in '+phrase(m[2])+'?';
    if(m=t.match(/^(.+?) (?:reveal|uncover|suggest)(?:s)? (?!that\b)(.+)$/i))
      return 'What evidence for '+phrase(m[2])+' comes from '+phrase(m[1])+'?';
    if(m=t.match(/^(?:a |an )?(?:open |new |public )?(?:dataset|database|data resource) (?:profiling|mapping|characterizing|describing) (.+)$/i))
      return 'How does the dataset characterize '+m[1]+'?';
    if(m=t.match(/^(?:an? )?(?:open )?data(?:set)? for (.+)$/i))
      return 'What data are available for '+m[1]+'?';
    if(m=t.match(/^(?:the )?(?:crystal |molecular |three-dimensional |3D )?structure of (.+)$/i))
      return 'What is the '+t.replace(/^the /i,'').replace(/^[A-Z][a-z]+/,w=>w.toLowerCase())+'?';
    if(m=t.match(/^(?:systematic )?benchmarking of (.+?) (?:for|in) (.+)$/i))
      return 'How well '+(/s$/i.test(m[1])?'do ':'does ')+m[1]+' perform in '+m[2]+'?';
    if(m=t.match(/^synthesis and characteri[sz]ation of (.+)$/i))
      return 'How was '+m[1]+' synthesized and characterized?';
    if(m=t.match(/^(?:assessment|evaluation|measurement) of (.+?) (?:by|using|with) (.+)$/i))
      return 'How can '+m[2]+' be used to assess '+m[1]+'?';
    if((m=t.match(/^(.+?) (?:analysis|characteri[sz]ation|profiling) of (.+)$/i))&&!/\b(?:and|or)$/i.test(m[1]))
      return 'What does '+phrase(m[1])+' analysis reveal about '+m[2]+'?';
    if(m=t.match(/^(.+?) (?:via|using|with) (.+)$/i)){
      const target=m[1],method=m[2];
      if(/\b(?:sensing|imaging|detection|prediction|estimation|tracking|classification|monitoring|segmentation|visualization|recognition|measurement)\b/i.test(target)&&!/[,:]/.test(t))
        return 'How can '+phrase(method)+' be used for '+phrase(target)+'?';
    }
    if(m=t.match(/^([\w.+-]{2,32}(?: v[\d.]+)?): (?:an? |the )?.+? (?:package|toolkit|software|tool|library|framework|platform) (to|for) (.+)$/i))
      return 'How can '+m[1]+' '+(m[2].toLowerCase()==='to'?'':'be used for ')+m[3]+'?';
    if(m=t.match(/^(.{2,90}?) (?:in the|for) ((?:adsorption|removal|detection|monitoring|prediction|treatment|prevention|management|analysis|synthesis) of .+)$/i))
      return 'How can '+phrase(m[1])+' be used for '+phrase(m[2])+'?';
    if(m=t.match(/^(.+? (?:platform|algorithm|tool|toolkit|testbench|framework|dataset|sensor|model|method|device)) for (.+)$/i))
      return 'How can '+(/^(?:a|an|the)\b/i.test(m[1])?'':'the ')+phrase(m[1])+' be used for '+phrase(m[2])+'?';
    if(m=t.match(/^(.+?): towards? (.+)$/i))return 'How can '+phrase(m[1])+' enable '+phrase(m[2])+'?';
    if(m=t.match(/^([\w.+-]{2,32}): (.{4,110} (?:visuali[zs]ation|analysis|simulation|imaging|modelling|modeling|forecasting))$/i))
      return 'How can '+m[1]+' be used for '+phrase(m[2])+'?';
    return '';
  }
  function fromAim(text){
    const t=clean(text).replace(/^(?:objectives?|aims?|purpose|research questions?)\s*:\s*/i,'').replace(/^(?:here|herein|in (?:this|the present) (?:paper|work|study|article|report))\s*,?\s+/i,'');
    if(han(t)||/[?？]$/.test(t))return relation(t);
    const stem=t.replace(/^(?:(?:we|(?:this|the present|our) (?:study|review|paper|research|work|analysis)) (?:also |further )?(?:aim(?:ed|s)? to |sought to |seek to |set out to |was designed to )?|(?:the |our )(?:major |main |primary )?(?:aim|objective|purpose|goal).{0,60}?\b(?:was|is) to |to (?:better )?)/i,'');
    const subject=stem.replace(/^(?:study|studied|examin(?:e|es|ed)|investigat(?:e|es|ed)|evaluat(?:e|es|ed)|assess(?:es|ed)?|determin(?:e|es|ed)|explor(?:e|es|ed)|understand|test(?:s|ed)?|compar(?:e|es|ed)|quantif(?:y|ied)|clarif(?:y|ied)|ask(?:s|ed)?|analy[sz](?:e|es|ed)|confirm(?:s|ed)?)\s+/i,'')
      .split(/,? (?:and|but) (?:we )?(?:looked|searched|found|reported|identified|investigated|evaluated|showed|examined|tested|measured)\b/i)[0];
    if(subject===stem)return '';
    if(/^whether\s/i.test(subject)&&!/^whether (?:it|they|these|this|there)\b/i.test(subject))return 'Is there evidence that '+subject.slice(8)+'?';
    let m;
    if(m=subject.match(/^(?:the )?(.+? profile) by (.+?) in (.+?), and the (?:influence|effect|impact) of (.+?) on (.+)$/i))
      return 'What is the '+m[1]+' in '+m[3]+', and how is '+m[4]+' related to '+m[5]+'?';
    if(/^compar/i.test(stem)&&(m=subject.match(/^the (efficacy|effectiveness|accuracy|safety) of (.+?) and (.+?) (in|for|against) (.+)$/i)))
      return 'How do '+m[2]+' and '+m[3]+' compare '+m[4]+' '+m[5]+'?';
    if(m=subject.match(/^(?:the )?use of (.+?) to predict (.+)$/i))return 'Can '+m[1]+' predict '+m[2]+'?';
    if(m=subject.match(/^the (?:difference patterns|patterns|differences) of (.+?) between (.+?) and (.+?),? and between \2 and (.+)$/i)){
      // A shared comparison group can be stated once. Never drop parenthetical
      // labels or units: these may be the only distinction between two groups.
      const [,metric,common,first,second]=m;
      return 'How '+(/s$/i.test(metric)?'do ':'does ')+metric+' in '+common+' differ from '+(/s$/i.test(metric)?'those':'that')+' in '+first+' and '+second+'?';
    }
    if(m=subject.match(/^(?:the )?(?:differences? in )?(.+?) between (.+?) and (.+)$/i)){
      if(/^compar/i.test(stem)||/^the differences? in/i.test(subject))
        return 'How do '+m[2]+' and '+m[3]+' differ in '+m[1]+'?';
    }
    const question=direct(subject)||relation(subject);
    if(question)return question;
    const contrast=subject.match(/^(.+?) (?:with|versus|vs[.]?|to) (.+)$/i);
    if(contrast&&/^compar/i.test(stem)){
      const [,group,condition='']=contrast[2].match(/^(.+?)(\s+under\s+.+)?$/i);
      return 'How do '+contrast[1]+' and '+group+' compare'+condition+'?';
    }
    const mechanism=subject.match(/^(?:the )?(?:mechanisms?|basis) (?:of|underlying|behind|for) (.+)$/i);
    if(mechanism)return 'What explains '+mechanism[1]+'?';
    if(/^(?:we|this study|this work|these|this |it |our |the present)/i.test(subject)||subject.length>145||subject.length<10)return '';
    if(/^compar/i.test(stem)&&/ and /i.test(subject)||/^the (?:competing|different|alternative)\b/i.test(subject))return 'How do '+subject+' compare?';
    return '';
  }
  function titleEvidence(title,rows){
    const key=norm(title);
    if(key.length<8)return {};
    const pages=new Map();
    for(const r of rows){if(r.page>6)break;if(!pages.has(r.page))pages.set(r.page,[]);pages.get(r.page).push(r.text)}
    for(const [page,lines] of pages){
      if(!lines.map(norm).join('').includes(key))continue;
      // A dangling connective can mean the second title line was split off.
      if(/\b(?:based|for|using|with|and|in|to)$/i.test(title)){
        const idx=lines.findIndex(line=>norm(line)===key);
        const next=idx>=0&&clean(lines[idx+1]);
        if(next&&/^[a-z][^@;!?]{8,120}$/.test(next)&&!/[.]$/.test(lines[idx+1])&&relation(title+' '+next))
          return {page,quote:title+' '+next,check:'source'};
      }
      return {page,quote:title,check:'source'};
    }
    return {};
  }
  // Structured abstracts and secondary-language abstracts may be outside
  // the extracted outline. Only use complete, page-local statements of intent.
  function abstractQuestion(rows){
    const pages=new Map();
    for(const r of rows){
      if(r.page>3)break;
      pages.set(r.page,(pages.get(r.page)||'')+' '+r.text);
    }
    for(const [page,body] of pages){
      const text=body.replace(/\s+/g,' ');
      for(const m of text.matchAll(/(?:^\s*|[.!?]\s+|\s(?=Objectives?:))((?:Objectives?:\s*(?:To |This research )|The (?:aim|purpose|objective) of (?:this|our) (?:study|review) (?:was|is) to |This (?:study|paper) aim(?:s|ed) to )[^!?]{12,300}?[.])(?=\s+(?:[A-Z]|$)|$)/g)){
        const q=fromAim(m[1]);
        if(usable(q))return {text:q,quote:m[1],page,check:'source'};
      }
      const passive=text.match(/\b((?:the )?(?:(?:combined|joint) )?effects? of [^.?!]{4,100} on [^.?!]{4,125}) (?:was|were) (?:investigated|examined|studied|assessed|evaluated)\b/i);
      if(passive){
        const q=relation(passive[1]);
        if(usable(q))return {text:q,quote:passive[0],page,check:'source'};
      }
    }
  }
  function resolve({title='',rows=[],aims=[],gaps=[],checked,titleConfirmed=false}){
    const evidence=titleEvidence(title,rows);
    if(checked?.en&&checked?.zh){
      const supporting=[];
      for(const pattern of checked.supportPatterns||[]){
        const pages=new Map();
        for(const r of rows)pages.set(r.page,(pages.get(r.page)||'')+' '+r.text);
        for(const [page,body] of pages){
          const match=body.replace(/\s+/g,' ').match(pattern);
          if(match){supporting.push({page,quote:match[0],check:'source'});break}
        }
      }
      const [first,...sources]=supporting;
      return {...(first||evidence),zh:checked.zh,en:checked.en,text:checked.en,sources};
    }
    const hasTitle=title.length<=360&&(evidence.page||titleConfirmed);
    const headline=hasTitle&&titleCase(evidence.quote||title,rows);
    const question=hasTitle&&relation(headline);
    const topic=hasTitle&&topicQuestion(headline);
    const candidates=aims.filter(n=>!n.role||/^(?:aim|reviewAim|question)$/.test(n.role)).map(n=>{
      const q=fromAim(n.text);
      const primary=/^(?:(?:the |our )(?:major |main |primary )?(?:aim|objective|purpose|goal)|(?:we|this (?:study|paper|review)) aim|(?:objectives?|aims?|purpose)\s*:|本研究旨在|目的[：:])/i.test(n.text);
      const score=overlap(q,title)+Number(primary)*4;
      return {n,q,score,primary};
    }).filter(v=>usable(v.q)).sort((a,b)=>b.score-a.score);
    const purpose=candidates.find(v=>v.primary&&(/\b(?:benefits and (?:harms|risks)|intra-rater)\b/i.test(v.n.text)||/^(?:What|How)\b/.test(v.q)&&!usable(question)));
    const explicit=candidates.find(v=>/[?？]$/.test(v.n.quote||'')&&(overlap(v.q,title)>=2||han(v.q)&&han(title)));
    const why=candidates.find(v=>/^(?:Why\b|为何|为什么)/i.test(v.q)&&overlap(v.q,title)>=2);
    const best=purpose||why||explicit;
    if(best)return {...best.n,text:best.q};
    if(usable(question))return {...evidence,text:question};
    if(usable(topic))return {...evidence,text:topic};
    if(candidates[0])return {...candidates[0].n,text:candidates[0].q};
    const abstract=abstractQuestion(rows);
    if(abstract)return abstract;
    // A bilingual editorial can pair two concepts without stating a causal direction.
    if(evidence.page&&/\b(?:e|et|y) (?:o|a|as|os|el|la|le|les|las|los) \b/i.test(title)&&/[ãõçáéíóúèà]/i.test(title)){
      const first=rows.filter(r=>r.page===evidence.page).slice(0,18);
      const i=first.findIndex(r=>norm(title).endsWith(norm(r.text))&&norm(r.text).length>6);
      const other=clean(first[i+1]?.text);
      if(i>=0&&/^[A-Z][^.;,:@]{8,100} and the [A-Z][^.;,:@]{4,100}$/.test(other))
        return {text:'What is the relationship between '+other+'?',quote:other,page:evidence.page,check:'source'};
    }
    for(const g of gaps.filter(n=>n.role==='gap')){
      const m=clean(g.text).match(/^(?:however,\s*)?(?:it (?:remains|is) (?:unclear|unknown) (?:whether|if) (.+)|(?:whether|if) (.+?) (?:is|remains) (?:unclear|unknown))$/i);
      if(m&&!/^(?:it|this|they|these)\b/i.test(m[1]||m[2])){
        const text='Is there evidence that '+(m[1]||m[2])+'?';
        if(usable(text))return {...g,text};
      }
    }
    return {text:'Central question pending',en:'Central question pending',zh:'核心科学问题待确认',unresolved:true};
  }
  const api={resolve};
  if(typeof module==='object'&&module.exports)module.exports=api;else globalThis.ReadingQuestion=Object.freeze(api);
})();
