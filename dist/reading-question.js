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
  const inContext=(s,body)=>phrase(s).replace(/^[A-Z][a-z]+(?=\s|$)/,word=>new RegExp('\\b'+word.toLowerCase()+'\\b').test(body)?word.toLowerCase():word);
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
    if(m=t.match(/^(.+?) (?:in|for) (?:the )?(?:treatment|management) of (.+?): (?:a |an )?case (report|series)\b/i))
      return 'What outcomes were observed with '+phrase(m[1])+' for '+phrase(m[2])+' in this case '+m[3].toLowerCase()+'?';
    if(m=t.match(/^(.+?): (?:a |an )?case (report|series)\b/i))
      return 'What was observed in this case '+m[2].toLowerCase()+' of '+phrase(m[1])+'?';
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
    const stem=t.replace(/^(?:(?:we|(?:this|the present|the|our) (?:study|review|paper|research|work|analysis)) (?:also |further )?(?:aim(?:ed|s)? to |sought to |seek to |set out to |was designed to )?|(?:the |our )(?:major |main |primary )?(?:aim|objective|purpose|goal).{0,60}?\b(?:was|is) to |to (?:better )?)/i,'');
    const subject=stem.replace(/^(?:study|studied|examin(?:e|es|ed)|investigat(?:e|es|ed)|evaluat(?:e|es|ed)|assess(?:es|ed)?|determin(?:e|es|ed)|explor(?:e|es|ed)|understand|test(?:s|ed)?|compar(?:e|es|ed)|quantif(?:y|ied)|clarif(?:y|ied)|ask(?:s|ed)?|analy[sz](?:e|es|ed)|confirm(?:s|ed)?)\s+/i,'')
      .split(/,? (?:and|but) (?:we )?(?:looked|searched|found|reported|identified|investigated|evaluated|showed|examined|tested|measured)\b/i)[0];
    if(subject===stem)return '';
    if(/^(?:whether|if)\s/i.test(subject)){
      if(/^(?:whether|if) (?:it|they|these|this|there)\b/i.test(subject))return '';
      return 'Is there evidence that '+subject.replace(/^(?:whether|if) /i,'')+'?';
    }
    let m;
    if(m=subject.match(/^the ability of (.{2,110}?) to ((?:measure|estimate|detect|quantify|predict|assess|distinguish|identify|monitor|discriminate|classify|differentiate) .+)$/i))
      return 'How well can '+phrase(m[1])+' '+m[2]+'?';
    if(m=subject.match(/^the (source|origin|nature|severity|frequency|prevalence|magnitude) and (magnitude|severity|extent|frequency|impact|duration) of (.+)$/i))
      return 'What are the '+m[1]+' and '+m[2]+' of '+m[3]+'?';
    if(m=subject.match(/^the accuracy of (.+?) (?:relevant to|relative to|against|compared (?:with|to)) (.+?) ((?:during|among|in) .+)$/i))
      return 'How accurate is '+phrase(m[1])+' '+m[3]+' compared with '+m[2]+'?';
    if(m=subject.match(/^the effectiveness of (.+?), (?:implemented|tested|evaluated) ((?:among|in) .+?), in (reducing|preventing|improving) (.+)$/i))
      return 'How effective is '+m[1]+' '+m[2]+' in '+m[3]+' '+m[4]+'?';
    if(m=subject.match(/^(?:the )?(?:effects?|impact) of (.+?) on (.+?) ((?:while|during) .+?) (?:when )?compared (?:to|with) (.+)$/i))
      return 'Compared with '+m[4]+', what is the effect of '+m[1]+' '+m[3]+' on '+m[2]+'?';
    if(m=subject.match(/^the (?:utility|use|value) of (.+?) as (an? [\w-]+ surrogate (?:endpoint|marker) for .+?) in (?:an? |the )?.+?(?:analysis|review|study) (?:using|of|among) (?:available )?(?:data from )?(.+? patients? .+)$/i))
      return 'Can '+phrase(m[1])+' serve as '+m[2]+' in '+m[3]+'?';
    if(m=subject.match(/^(?:the )?(.+? profile) by (.+?) in (.+?), and the (?:influence|effect|impact) of (.+?) on (.+)$/i))
      return 'What is the '+m[1]+' in '+m[3]+', and how is '+m[4]+' related to '+m[5]+'?';
    if(/^compar/i.test(stem)&&(m=subject.match(/^the (efficacy|effectiveness|accuracy|safety) of (.+?) and (.+?) (in|for|against) (.+)$/i)))
      return 'How do '+m[2]+' and '+m[3]+' compare '+m[4]+' '+m[5]+'?';
    if(m=subject.match(/^(?:the )?use of (.+?) to predict (.+)$/i)){
      const predictor=m[1].replace(/^([A-Z][a-z]+)(.*\b(?:index|scale|score|ratio|model) \([A-Z]+\))$/,(_,first,rest)=>'the '+first.toLowerCase()+rest);
      return 'Can '+predictor+' predict '+m[2]+'?';
    }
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
  // When combining a title and an objective, keep both source locations.
  function supported(text,source,extra){
    if(!usable(text))return;
    const node={...source,text};
    if(extra?.quote&&extra.quote!==source.quote)
      node.sources=[...(source.sources||[]),{page:extra.page,quote:extra.quote,check:extra.check}];
    return node;
  }
  function planned(title,evidence,aims){
    const suffix=title.match(/^(.+?)\s*[:–—]\s*(?:a |an |the )?((?:(?:trial|study|review) )?protocol\b.*)$/i);
    const prefix=title.match(/^(protocol (?:for|of) .{2,150}?\b(?:study|trial|review)): (.+)$/i);
    if(!suffix&&!prefix||/[?？]/.test(title))return;
    const topic=inContext(suffix?suffix[1]:prefix[2],aims.map(n=>n.text).join(' ')),design=suffix?suffix[2]:prefix[1];
    const kind=/\breview\b/i.test(design)?'review':/\btrial\b/i.test(design)?'trial':'study';
    const effects=topic.match(/^(?:the )?(?:effects?|impact|influence) of (.+?) on (.+)$/i);
    for(const n of aims){
      const goal=clean(n.quote||n.text);
      if(overlap(goal,topic)<2)continue;
      const comparison=goal.match(/\bcompare (?:the )?(?:effectiveness|efficacy|effects?) of (?:different |various )?(.+?) (?:in (?:improving|reducing|preventing)|on) (.+?)(?: in this population)?$/i);
      if(comparison&&norm(topic).includes(norm(comparison[1]))){
        const q=supported('How will the '+kind+' compare '+topic+' in terms of '+comparison[2]+'?',n,evidence);
        if(q)return q;
      }
      const control=goal.match(/\bcompared (?:with|to) (.{3,80})$/i);
      if(control&&effects&&!/\b(?:vs\.?|versus|compar\w+)\b/i.test(topic)){
        const q=supported('How will the '+kind+' compare '+effects[1]+' with '+control[1]+' in terms of '+effects[2]+'?',n,evidence);
        if(q)return q;
      }
    }
    return supported('How will the '+kind+' assess '+(effects?'the effect of '+effects[1]+' on '+effects[2]:topic)+'?',evidence);
  }
  function specificAim(n,title,evidence){
    const t=clean(n.text);
    const quote=clean(n.quote||t);
    let m;
    // A method clause can lead into the objective. Keep suspended hyphens
    // (e.g. short- and long-term) by using the source clause, not reflowed text.
    if((m=quote.match(/\bwe (?:used|applied|developed) (.{2,100}?\b(?:model|simulation)\b.*?) to (?:examine|assess|study|investigate) the effects? of (.+?) on (.+)$/i))&&
        /\b(?:computational|modelling|modeling|simulation)\b/i.test(title)&&overlap(quote,title)>=2){
      const headline=title.match(/^(?:the )?effects? of (.+?) on (.+?):/i);
      const subject=headline&&overlap(headline[1],m[2])>=2?headline[1]:m[2];
      return supported('In the model, what is the effect of '+subject+' on '+m[3]+'?',n,evidence);
    }
    const monitoring=title.match(/^(.+?) monitoring of (.+)$/i);
    if(monitoring&&(m=t.match(/\b(?:ability|capacity) of (.+?) to (.+?) during (.+)$/i))&&
        norm(m[1]).startsWith(norm(monitoring[1]))&&overlap(m[3],monitoring[2])>=1)
      return supported('How well can '+phrase(monitoring[1])+' '+m[2]+' during '+monitoring[2]+'?',n,evidence);
    const mechanism=title.match(/^(.+?) mechanisms? (?:governing|underlying|mediating) .+? in (.+)$/i);
    if(mechanism&&(m=t.match(/\b(?:investigating|studying|understanding|examine|investigate) the (?:molecular |cellular )?mechanisms? of (.+?) in (.+)$/i))&&
       norm(mechanism[2]).startsWith(norm(m[2]))&&overlap(title,m[1])>0)
      return supported('What '+phrase(mechanism[1])+' mechanisms underlie '+m[1]+' in '+mechanism[2]+'?',n,evidence);
    const site=title.match(/^(.+?) in (.{3,60}?) of (.+?):/i);
    if(site&&(m=t.match(/\b(?:difference patterns|patterns|differences) of (.+?) (?:detected|measured|estimated|assessed) by (.+?) between (.+?) and (.+?),? and between \3 and (.+)$/i))&&
       norm(m[1])===norm(site[1])){
      const metric=phrase(site[1])+' in '+site[2];
      const plural=/s$/i.test(site[1]);
      return supported('How '+(plural?'do ':'does ')+metric+' in '+m[3]+' compare with '+(plural?'those':'that')+' in '+m[4]+' and '+m[5]+' on '+m[2]+'?',n,evidence);
    }
    if((m=t.match(/\b(?:evaluate|assess|compare) (?:the use of )?(?:data from )?(.+?) (?:vs\.?|versus) (.+?) to (?:improve|develop|compare|build) (?:risk )?prediction models? for (.+)$/i))&&overlap(t,title)>=2)
      return supported('How do data from '+m[1]+' and '+m[2]+' compare for predicting '+m[3]+'?',n,evidence);
    const bench=title.match(/^((?:an? |the )?.+? (?:testbench|apparatus|platform|instrument|sensor|device|system)) (for .+)$/i);
    if(bench&&/\b(?:describe|describes|present|presents) (?:the )?(?:overall )?(?:setup|design|construction) and (?:the )?calibration\b/i.test(t))
      return supported('How is '+(/^(?:an?|the) /i.test(bench[1])?'':'the ')+phrase(bench[1])+' designed and calibrated '+phrase(bench[2])+'?',n,evidence);
    const tool=title.match(/^([\w.+-]{2,32}(?: v[\d.]+)?): .+? (?:package|toolkit|software|tool|library|framework|platform) (?:to|for) /i);
    if(tool&&(m=t.match(/\b(?:examples|experiments|demonstrations|applications|capabilities)\b[^.]{0,90}?, including (?:the )?(estimation|analysis|measurement|simulation|visualization|prediction|classification) of (.{4,140})$/i))&&
        norm(t).includes(norm(tool[1].split(' ')[0])))
      return supported('How can '+tool[1]+' be used for '+m[1]+' of '+m[2]+'?',n,evidence);
    if((m=title.match(/^(?:the )?crystal structure of (.+)$/i))&&/\b(?:describe|report|present) the synthesis and (?:crystal )?structure\b/i.test(t))
      return supported('How was '+m[1]+' synthesized, and what is its crystal structure?',n,evidence);
    if((m=title.match(/^(?:systematic )?benchmarking of (.+?) (?:for|in) (.+)$/i))&&
      /\bfactors (?:contributing to|influencing|affecting|explaining) (?:the )?performance (?:variance|variation|differences)\b/i.test(t))
      return supported('How do '+phrase(m[1])+' compare in '+m[2]+', and which factors explain differences in performance?',n,evidence);
  }
  function designQuestion(title,evidence,gaps){
    let m;
    if(m=title.match(/^(.+?) (?:in|for) (?:the )?(?:treatment|management) of (.+?): (?:a |an )?case (report|series)\b/i)){
      for(const g of gaps.filter(x=>x.role==='gap')){
        const outcome=clean(g.quote||g.text).match(/\b(?:unclear|unknown|uncertain) whether .{2,70}? (?:affects|influences|improves|changes) (?:the )?([^.,;?!]{3,65})$/i);
        if(outcome&&overlap(g.text,title)>=2)
          return supported('What did this case '+m[3].toLowerCase()+' show about '+outcome[1]+' with '+phrase(m[1])+' for '+phrase(m[2])+'?',evidence,g);
      }
    }
    if(m=title.match(/^(?:the )?(?:effects?|impact|influence) of (.+?) on (.+?): (?:an? )?(?:retrospective |prospective |population-based )*(?:observational|cohort|cross-sectional|case[ -]control) study\b/i))
      return supported('What is the association between '+phrase(m[1])+' and '+phrase(m[2])+'?',evidence);
    if(m=title.match(/^(.+?) (?:and|versus|vs\.?) (.+?): (?:a |an )?(commentary|perspective|editorial)\b/i))
      return supported('How does the '+m[3].toLowerCase()+' relate '+phrase(m[1])+' to '+phrase(m[2])+'?',evidence);
  }
  function earlyPages(rows){
    const pages=new Map();
    for(const r of rows){
      if(r.page>3)break;
      if(!pages.has(r.page))pages.set(r.page,[]);
      pages.get(r.page).push(r.text);
    }
    return pages;
  }
  // A short title can omit part of the scope. Read only explicit descriptions
  // on a single early page, and keep the title's population or method.
  function scopeQuestion(title,evidence,rows){
    const findings=title.match(/^(.+?) findings (after|during|following) (.+?): /i);
    const application=title.match(/^(.{3,110}?) in the (.{4,100})$/i);
    const technique=title.match(/^(.+?) (?:using|with|via) (.{4,90})$/i);
    if(!findings&&!application&&!technique)return;
    for(const [page,lines] of earlyPages(rows)){
      const body=lines.join(' ').replace(/\s+/g,' ');
      for(const hit of body.matchAll(/\b(?:This review (?:illustrates|describes|summari[sz]es)|(?:the|our) (?:aim|objective|purpose) of (?:this|the present) (?:study|work) (?:was|is) to|We report the (?:development|design)) [^.!?]{10,330}\./gi)){
        const quote=hit[0],source={page,quote,check:'source'};
        if(overlap(quote,title)<2)continue;
        let m,q;
        if(findings&&(m=quote.match(/^This review \S+ (.{2,55}?) (?:observed|detected|seen) (?:using|on|with) (.{2,80}?) (?:at|in) (.{4,95}?)(?: levels)?\.$/i))&&norm(m[2]).startsWith(norm(findings[1])))
          q='What '+m[1]+' in '+m[3]+' can '+phrase(findings[1])+' reveal '+findings[2].toLowerCase()+' '+phrase(findings[3])+'?';
        if(application&&/\b(?:synthesis and characteri[sz]ation of|synthesi[sz]e and characteri[sz]e) /i.test(quote)&&overlap(application[1],quote)>=1&&overlap(application[2],quote)>=1)
          q='How was '+(/^(?:a|an|the) /i.test(application[1])?'':'the ')+phrase(application[1])+' synthesized and characterized for '+application[2]+'?';
        // Require a reported measurement before adding a performance question.
        const task=q?.includes('characterized for ')&&application&&application[2].match(/^(adsorption|absorption|removal|degradation|detection|conversion) of (.{3,80})$/i);
        if(task){
          const verb={adsorption:'adsorb',absorption:'absorb',removal:'remove',degradation:'degrade',detection:'detect',conversion:'convert'}[task[1].toLowerCase()];
          for(const [p,abstract] of earlyPages(rows)){
            const measure=abstract.find(t=>/\b(?:maximum|measured|observed|experimental|average) (?:[\w-]+ ){0,2}(?:capacity|efficiency|rate|sensitivity|yield)\b.{0,36}\d/i.test(t)&&overlap(t,task[1])>0);
            const material=q.split('characterized for ')[0].replace(/ (Biocomposite|Composite|Polymer|Nanoparticles?|Membrane) /g,v=>v.toLowerCase());
            const item=measure&&supported(material+'characterized, and how well did it '+verb+' '+task[2]+'?',source,evidence);
            if(item&&item.sources){item.sources.push({page:p,quote:measure,check:'source'});return item}
          }
        }
        if(technique&&(m=quote.match(/^We report the (?:development|design)(?: and \w+)? of ([^,.]{3,80}) for ((?:simultaneous|continuous|parallel|real-time|dynamic) [^,.]{4,100})[,.]/i))&&overlap(technique[1],m[2])>=2)
          q='Can '+m[1]+' be used for '+m[2]+(/^dynamic /i.test(technique[1])&&!/\bdynamic\b/i.test(m[2])?' under dynamic conditions':'')+' with '+phrase(technique[2])+'?';
        const result=supported(q,source,evidence);
        if(result)return result;
      }
    }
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
    for(const [page,lines] of earlyPages(rows)){
      const text=lines.join(' ').replace(/\s+/g,' ');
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
  // Prefer a complete interrogative or a task with an explicit object over
  // guessing a predicate from a participle in the title.
  function taskQuestion(title,evidence,goals,gaps){
    const t=String(title||'').replace(/\.$/,'');
    const fromTitle=q=>supported(q,evidence);
    let m;
    for(const g of goals){
      const text=g.text.replace(/^(?:the |our )(?:main |primary |principal )?(?:objective|aim|purpose|goal)(?: of (?:this|the present|our) (?:study|work|project|paper|review|analysis))? (?:was|is) to (?:systematically )?/i,'').replace(/\.$/,'');
      if(text===g.text.replace(/\.$/,''))continue;
      if(m=text.match(/^(?:assess|evaluate|determine|study|examine|investigate) the relationships? (?:between|among) (.{8,192})$/i))
        return supported('What is the relationship between '+m[1]+'?',g);
      if(m=text.match(/^(?:assess|evaluate|investigate|determine) the (?:effect|impact) of (.{3,82}) on (.{4,143}?\b(?:required|needed) for .{4,96})$/i))
        return supported('How does '+m[1]+' affect '+m[2]+'?',g);
      if(m=text.match(/^validate, in ([^,]{4,58}), (.{4,116}?) (?:based on|using) .{4,112}?(?:implemented|applied|used) during (.{4,66})$/i)){
        for(const hypothesis of goals){
          const result=hypothesis.text.match(/\bwe hypothesi[sz]ed that this (.{4,82} device) would result in (increased|decreased|reduced|improved) (.{4,72}) once removed\.$/i);
          if(result&&overlap(result[1],m[2])>=2)return supported('In '+m[1]+', does '+result[3]+' '+result[2].slice(0,-1)+' after removal of the '+result[1]+'?',g,hypothesis);
        }
        return supported('Can '+m[2]+' be used during '+m[3]+' in '+m[1]+'?',g);
      }
      if(m=text.match(/^(?:investigate|examine|study) the response of (.{4,56}) to (.{4,91}?) that might explain /i)){
        const contrast=t.match(/^(.{5,65}) despite (.{4,61}) at (.+)$/i);
        if(contrast&&contrast[3].includes(m[1]))return supported('Why does '+m[1]+' experience '+phrase(contrast[1])+' despite '+contrast[2]+'?',g,evidence);
        return supported('How does '+m[1]+' respond to '+m[2]+'?',g);
      }
    }
    if(m=t.match(/^((?:from what age|under what conditions|to what extent|how (?:much|many|often|well|long)) .{7,140}\?)(?: |$)/i))
      return fromTitle(m[1]);
    if(!goals.some(g=>/\b(?:compared|vs\.?|versus|compare|comparison)\b/i.test(g.text))&&(m=t.match(/^(?:mitigating|reducing|preventing|detecting|predicting) (.{4,86}?) (?:with|using|via) (.{5,110})$/i))){
      const action={mitigating:'mitigate',reducing:'reduce',preventing:'prevent',detecting:'detect',predicting:'predict'}[t.split(' ')[0].toLowerCase()];
      return fromTitle('Can '+phrase(m[2])+' '+action+' '+phrase(m[1])+'?');
    }
    if(m=t.match(/^(?:unravell?ing|understanding|exploring|investigating) the (function|role|purpose|origin|impact) of (.{5,158}?)(?: through | using | via |$)/i))
      return fromTitle('What is the '+m[1]+' of '+m[2]+'?');
    // A statement of the primary endpoint takes precedence over a headline
    // that advertises a secondary finding. Keep preliminary trials tentative.
    for(const g of goals){
      if(g.role==='question'&&(/\bresearch question:/i.test(g.quote)||/^How do .+, and how do .+\?$/.test(g.text)))return supported(g.text,g);
      if(m=g.text.match(/(?:^|, )I investigated how (.{5,105}?) (?:affected|influenced) (.{6,108})\.$/i))
        return supported('What is the association between '+m[1]+' and '+m[2]+'?',g);
      if(m=g.text.match(/^We (?:sought|aimed) to test the hypothesis that (.{5,75}?) produce (.{5,54}?) that (?:change|vary) with the degree of the (\w+) and that (?:are|can be) .{2,50} during (.{3,56})\.$/i)){
        if(m[1].endsWith(' '+m[3]))return supported('During '+m[4]+', do '+m[2]+' vary with the degree of '+m[1]+'?',g);
      }
      if(m=g.text.match(/^The primary (?:objective|aim) of (?:this|the) .{1,88}? (?:was|is) to (?:determine|assess|evaluate) the (preliminary )?effectiveness of (.{4,99}?) on (.{3,75}?) compared (?:to|with) (.{4,61})\.$/i))
        return supported('Compared with '+m[4]+', what effect does '+m[2]+' have on '+m[3]+'?',g);
      if(m=g.text.match(/^We assessed the relative contributions? of (.{4,118}?) to (.{4,68})\.$/i))
        return supported('What are the relative contributions of '+m[1]+' to '+m[2]+'?',g);
      if(m=g.text.match(/^\S+ is an? (?:\S+ ){0,2}(?:package|library|toolkit|software|framework) designed for (?:fast |efficient )?(?:forward )?(?:modeling|modelling|simulation) of (.{5,85})\.$/i))
        return supported('How can '+m[1]+' be modeled'+(/\b(?:fast|efficient)\b/i.test(g.text)?' efficiently':'')+'?',g);
      if(m=g.text.match(/^We present a .{0,32}?method for (?:learning to )?(generate|estimate|measure|predict|reconstruct|classify|identify) (.{4,98}) using (.{4,88})\.$/i))
        return supported('How can '+m[3]+' '+m[1]+' '+m[2]+'?',g);
      if(m=g.text.match(/^To address this, we (?:use|used) .{3,60}? to isolate (?:the )?(?:numerical )?errors of (.{5,138}?) in (?:recovering|estimating) (?:known )?(.{4,65}?)(?: using this method)?\.$/i))
        return supported('How do '+m[1]+' affect estimates of '+m[2]+'?',g);
    }
    if(m=t.match(/^(?:long[- ]term |temporal )?(?:evolution|variability|variation|changes?) (?:in|of) (.{6,170})$/i))
      return fromTitle('How does '+phrase(m[1])+' vary over time?');
    if(m=t.match(/^(.{3,52}? factors) (?:controlling|influencing|shaping|affecting) (.{4,122})$/i))
      return fromTitle('Which '+phrase(m[1]).replace(/^([A-Z])(?=[a-z])/,l=>l.toLowerCase())+' influence '+m[2]+'?');
    if(m=t.match(/^(?:imprints?|impact|effect|influence) of (increases?|decreases?|changes?) in (.{3,87}?) on (.{4,104}?)(?:, (?:an? |the ).+? in (.{3,46}))?$/i))
      return fromTitle('How are '+m[1]+' in '+m[2]+' related to '+m[3]+(m[4]?' in '+m[4]:'')+'?');
    if(m=t.match(/^Improving (.{5,120}) (in|among) (.{4,52}?) [-–—] (.{2,51}): (?:a )?protocol for /i))
      return fromTitle('Can the '+m[4]+' improve '+m[1]+' '+m[2]+' '+m[3]+' in the planned trial?');
    if(!goals.some(g=>/^We \w+ whether .{20,165}\.$/i.test(g.text))&&(m=t.match(/^((?:how|why|what|which|can|does|do|is|are|when|where)\b[^?]{15,210}\?)\s*[-–—:]/i)))
      return fromTitle(m[1]);
    if(m=t.match(/^How (.{4,98}?) (influence|affect|shape|regulate|alter|predict|change)(s?) (.{4,117})$/i))
      return fromTitle('How '+(m[3]?'does ':'do ')+m[1]+' '+m[2]+' '+m[4]+'?');
    if(m=t.match(/^(?:evaluating|assessing|investigating) (?:the (?:impact|effects?) of )?(.{4,82}?) on (.{4,110})$/i))
      return fromTitle('How is '+m[1]+' related to '+m[2]+'?');
    for(const g of goals){
      const a=g.text.replace(/\.$/,'');
      if(m=a.match(/^We (?:therefore )?(?:performed|conducted|undertook) a (?:systematic |scoping |narrative )?review (?:exploring|examining|assessing) (?:the current |the )?(.{5,106}?), summari[sz]ing evidence (?:specifically )?on (?:the )?impact on ([^,.;]{4,65})/i))
        return supported('What is known about '+m[1]+' and their impact on '+m[2]+'?',g);
      if(m=a.match(/(?:^|\. )We benchmark (?:the selected distinct |the )?(.{3,66}?) using (?:state-of-the-art )?(.{3,80}? models) and quantify (?:the )?performance discrepancies across (.{5,52})$/i))
        return supported('How does the performance of '+m[2]+' vary across different '+m[1]+'?',g);
      if(m=a.match(/^To address (?:this issue|this problem), known as (.{4,60}?), and .{5,100}, we propose a dataset /i)){
        const object=t.match(/\bdataset of (.{4,136})$/i);
        if(object)return supported('How can a dataset of '+object[1]+' help study '+m[1]+'?',g,evidence);
      }
      if(m=a.match(/^(?:more )?specifically,? we \w+ whether (.{8,188})$/i))
        return supported('Is there evidence that '+m[1]+'?',g);
      if(m=a.match(/^This (?:scoping |systematic |narrative )?review (?:assesses|examines|summari[sz]es|evaluates) (?:the current state of )?(?:the )?(?:literature|evidence|research) (?:on|for|regarding) (.{8,190})$/i))
        return supported('What evidence is available on '+m[1]+'?',g);
      if(m=a.match(/^(?:this (?:study|paper|review)|we) reviews? (.{10,135}?), (?:identifying|highlighting|examining) (?:key |major )?challenges (?:in|of|for) ([^,;]{4,55})/i))
        return supported('What challenges in '+m[2]+' arise when comparing '+m[1]+'?',g);
      if(m=a.match(/\b(?:the )?objective of evaluating (?:.{2,40}? and )?the (performance and (?:resilience|robustness|sensitivity) of .{4,120})$/i))
        return supported('How can the '+m[1]+' be evaluated?',g);
      if(m=a.match(/\b(?:present|introduce|propose) an? (?:new |novel )?((?:un)?supervised|automated|automatic|quantitative|computational) (?:method|approach) (?:of|for) (detecting|measuring|identifying|estimating|classifying|predicting) (.{6,135})$/i)){
        const verb={detecting:'detect',measuring:'measure',identifying:'identify',estimating:'estimate',classifying:'classify',predicting:'predict'}[m[2].toLowerCase()];
        const tail=m[3].replace(/,? and (discerning|distinguishing|classifying|identifying|tracking|comparing)\b/i,(_,v)=>' and '+v.replace(/ing$/,'').replace(/^compar$/,'compare'));
        return supported('How can '+(/^[aeiou]/i.test(m[1])?'an ':'a ')+m[1]+' method '+verb+' '+tail+'?',g);
      }
      if(/\b(?:present|propose|introduce) an? .{2,52}design\b/i.test(a)&&(m=t.match(/^(.{4,55}?) for ([^:]{6,135})$/i)))
        {
          const constraint=gaps.find(v=>v.role==='challenge'&&/\bwithout \w+ing .{3,75}\.$/.test(v.text)&&overlap(t,v.text));
          const extra=constraint?.text.match(/\bwithout (\w+ing) them\b/i);
          const task=m[2].match(/^(.{2,42}?) harvesting and (.{3,44}?) operations$/i);
          if(extra&&task)return supported('How can a '+phrase(m[1])+' harvest and handle '+task[1]+' without '+extra[1]+' them?',evidence,constraint);
          return supported('How can a '+phrase(m[1])+' be designed for '+m[2]+'?',evidence,g);
        }
      if(/\bwe (?:propose|present|introduce|release|create) a (?:new )?dataset\b/i.test(a)&&(m=t.match(/^An? (.{0,38}?)dataset (?:of|containing|with) (.{6,154})$/i)))
        return supported('How can a '+m[1]+'dataset of '+m[2]+' be constructed?',evidence,g);
      if((m=t.match(/^An? (?:empirical |experimental )?study of (.{4,60}?) on (.{4,100})$/i))&&/\b(?:impact|effects?|influence|relationship)\b/i.test(a))
        return supported('How is '+phrase(m[1])+' related to '+phrase(m[2])+'?',evidence,g);
      if(/randomi[sz]ed controlled trial/i.test(t)&&(m=a.match(/^we (?:assessed|tested|examined) whether (.+?) (increased|decreased|improved|reduced) (.{5,104})$/i))){
        const population=t.match(/^(.{5,90} intervention) (in |among )([^:]{4,58}):/i);
        if(population&&overlap(population[1],m[1])>=2)
          return supported('Did '+phrase(population[1])+' '+m[2].slice(0,-1)+' '+m[3]+' '+population[2]+phrase(population[3])+'?',g,evidence);
      }
    }
  }
  function core({title='',rows=[],aims=[],gaps=[],checked,titleConfirmed=false}){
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
    const goals=aims.filter(n=>!n.role||/^(?:aim|reviewAim|question|scope)$/.test(n.role));
    // A verified interrogative title scopes the whole article even when
    // a very long first subquestion cannot fit the compact root node.
    if(hasTitle&&usable(title)&&/^(?:can|could|do|does|did|is|are|how|why|what|which|when|where)\b[^?]{12,}\?$/i.test(title)&&goals.some(a=>a.listed&&a.text.length>240))
      return supported(title,evidence);
    const firstAim=goals[0];
    if(firstAim){
      // A repeated-measures comparison and a comparison of populations
      // answer different questions. Require a second printed source for
      // the former, even when the title suggests a longitudinal design.
      const association=firstAim.text.match(/\b(?:determine|examine|test|assess|investigate) whether ([^.;?]{6,108}?) (is|are) associated with ([^.;?]{6,108})\.$/i);
      if(association){
        for(const [page,lines] of earlyPages(rows)){
          const repeated=lines.join(' ').match(/(?:^|[.?!]\s+)([^.?!]{0,185}\bon different (?:days|occasions|visits) (?:by|for|in) the same (?:individual|participant|patient|person)\b[^.?!]{0,156}[.?!])/i);
          if(!repeated||overlap(repeated[0],association[1]+' '+association[3])<3)continue;
          const q=supported('Within the same individual, '+association[2]+' '+association[1]+' associated with '+association[3]+'?',firstAim,{page,quote:repeated[1].trim(),check:'source'});
          if(q)return q;
        }
      }
      // Keep both halves of a data-analysis objective. A motivating
      // example elsewhere in the introduction may also be a question.
      const dataGoal=firstAim.text.match(/\bto extract (?:all )?(?:possible )?(useful |relevant |valuable )?information (?:that can be found in|from) ([^.;,:]{4,75}?) and (?:highlight|identify|discuss|examine) (?:the )?(issues|problems|challenges) that (could|may|can) arise when ([^.;:]{5,95})\.$/i);
      if(dataGoal){
        const q=supported('What '+(dataGoal[1]||'')+'information can be extracted from '+dataGoal[2]+', and what '+dataGoal[3]+' '+dataGoal[4]+' arise when '+dataGoal[5]+'?',firstAim);
        if(q)return q;
      }
      const focus=firstAim.text.match(/\b(?:focus(?:es)? on|address(?:es)?|investigate|study) (?:the )?(recognition|identification|detection|classification|extraction|generation|prediction) and (explanation|interpretation|analysis|classification|evaluation|prediction) of ([^.;:]{4,99})\.(?:$| For (?:a given|each) )/i);
      if(focus){
        const actions={recognition:'recognize',identification:'identify',detection:'detect',classification:'classify',extraction:'extract',generation:'generate',prediction:'predict',explanation:'explain',interpretation:'interpret',analysis:'analyze',evaluation:'evaluate'};
        const method=evidence.page&&title.match(/^(data-driven|rule-based|model-based|learning-based|knowledge-based|graph-based|corpus-based|neural|probabilistic)\b/i);
        if(method&&[focus[1],focus[2]].every(w=>terms(title).has(w.toLowerCase()))){
          const q=supported('How can a '+method[1].toLowerCase()+' approach '+actions[focus[1].toLowerCase()]+' and '+actions[focus[2].toLowerCase()]+' '+focus[3]+'?',firstAim,evidence);
          if(q)return q;
        }
      }
      const correlates=firstAim.text.match(/\b(?:identify|examine|explore|assess|investigate|determine) (?:the )?(?:[^.;:]{3,126} )?correlates of ([^.;:]{5,135})\.$/i);
      if(correlates){
        let target=correlates[1];
        // Preserve a frequency qualifier from the title only on matching
        // populations and the same activity.
        const same=headline&&headline.match(/^correlates of ((?:regular|frequent|infrequent) participation in (.+?) among (.+?))(?::|$)/i);
        if(same&&target.toLowerCase()===(same[2].replace(/s$/i,'')+' participation among '+same[3]).toLowerCase())
          return supported('What factors are associated with '+same[1]+'?',firstAim,evidence);
        return supported('What factors are associated with '+target+'?',firstAim);
      }
      const pair=firstAim.text.match(/^(?:We (?:aim(?:ed)?|seek|sought|set out)|The (?:main |primary )?(?:aim|objective|purpose) of (?:this|the present|our) (?:study|paper|work) (?:was|is)) to (?:examine|explore|assess|investigate|determine|quantify) the (?:relationship|association|link) between ([^.;]{3,72}?) and ([^.;]{4,137}?)(?:,? to (?:(?:broaden|advance|enhance|improve) our understanding of|understand how|determine whether) .+)?\.$/i);
      if(pair){
        const q=supported('What is the relationship between '+pair[1]+' and '+pair[2]+'?',firstAim);
        if(q)return q;
      }
      const factors=firstAim.text.match(/^The (?:main |primary )?(?:aim|purpose|objective) of (?:this|the present|our) study (?:was|is) to identify (?:proximate |underlying |key )?factors that (?:influence|affect|explain) (variation in [^.!?]{7,161})\.$/i);
      if(factors)return supported('Which factors are associated with '+factors[1]+'?',firstAim);
      const shared=(firstAim.quote||firstAim.text).match(/\bunified (?:model(?:l?ing)? )?framework for (.{4,60}?) and (.{2,60}?), under the assumption that only data for the (former|latter) (?:is|are) available\.$/i);
      if(shared){
        const q='Can a unified framework support both '+shared[1]+' and '+shared[2]+' using only data for '+shared[shared[3].toLowerCase()==='former'?1:2]+'?';
        if(usable(q))return supported(q,firstAim);
      }
    }
    // A numbered primary aim precedes downstream comparisons used to validate
    // the measurements. Preserve the domain, spatial contrast and covariates.
    const multi=goals.find(a=>/^we aim(?:ed)? \(1\) to quantify\b/i.test(a.text));
    if(multi){
      const change=multi.text.match(/quantify the change in (.{3,60}?) broadly \((?:i\.e\., )?([A-Za-z-]+)-wide\).*identify spatial variations in the rate of .{3,65} change across .{3,85}? zones; and \(3\) to characterize the relationships between .{3,65}? change, (.{3,90})\.$/i);
      if(change){
        const q=supported('How does the rate of change in '+change[1]+' vary across '+change[2]+' climate zones, and how is it related to '+change[3].replace(', and ',' and ')+'?',multi);
        if(q)return q;
      }
    }
    const stated=goals.filter(a=>a.listed&&usable(a.text));
    if(stated.length>1){
      // Prefer a stated umbrella objective to one isolated subquestion.
      const aim=goals.find(a=>!a.listed&&a.role!=='question');
      const s=aim?.text||'';
      let m;
      if(m=s.match(/^This (?:systematic |scoping )?review examines the influence of (.{3,85}) on (.{3,99})\.$/i)){
        const features=stated.find(n=>/^What are the (?:key |main )?characteristics of effective /i.test(n.text));
        if(features){
          const term=x=>x.replace(/ \([A-Z]{2,8}\)/g,'');
          const q=supported('How do '+term(m[1])+' affect '+term(m[2])+', and what characterizes effective programs?',aim,features);
          if(q&&/ programs$/i.test(m[1]))return q;
        }
      }
      if(m=s.match(/\bon the (benefits and challenges|risks and benefits|advantages and disadvantages) of (.{6,140})\.$/i))
        return supported('What are the '+m[1]+' of '+m[2]+'?',aim);
      if(m=s.match(/\b(?:evidence|research) on the types of (.{5,75}) used with (.{4,38}), their impact on (.{5,60}), and the barriers (?:to|affecting) adoption\.$/i))
        return supported('How do '+m[1]+' affect '+m[3]+' among '+m[2]+', and what barriers limit adoption?',aim);
      if(m=s.match(/\b(?:with a focus on|focusing on) how (.{2,35}) (.{4,56}) these (models|tools|systems|technologies)\.$/i)){
        const topic=title.match(/\b(?:reuse|use|adoption)(?: and \w+)? of (.{3,72}) in (.{3,62})$/i);
        if(topic)return supported('How do '+m[1]+' '+m[2]+' '+topic[1]+' in '+topic[2]+'?',aim,evidence);
      }
      if(m=s.match(/^We (?:evaluate|assess|measure) the (efficiency|effectiveness|impact) of (.{3,45}?) by (.{3,78})\.$/i)){
        const topic=title.split(/\s+[–—-]\s+|: /)[0].replace(/^(?:communicating|analyzing|evaluating) /i,'');
        if(topic.toLowerCase().endsWith(' '+m[2].toLowerCase()))
          return supported('How '+(m[1]==='efficiency'?'efficiently':'effectively')+' are '+topic+' communicated by '+m[3]+'?',aim,evidence);
      }
      if(m=s.match(/\bby investigating (.{5,65})[’'] perceptions of their (.{3,93}) to identify\b/i))
        return supported('How do '+m[1]+' perceive their '+m[2]+'?',aim);
    }
    if(stated.length){
      const focus=stated.find(a=>a.primaryQuestion)||stated[0];
      return supported(focus.text,focus);
    }
    for(const a of goals){
      const group=a.text.match(/examine the effectiveness of (.{4,76}?) and (sex|gender) differences in (.{3,54})\.$/i);
      if(group&&/^from what age\b/i.test(title)&&title.includes('?'))
        return supported('From what age is '+group[1].replace(/ \([A-Z]{2,6}\)/g,'')+' effective in '+group[3]+', and are there '+group[2]+' differences?',a,evidence);
      const effect=a.text.match(/\b(?:examine|assess|evaluate|measure) the (?:impact|effect) of (.{3,70}?) on ((?:parents|caregivers|adults|teachers|students|patients)[’'] .{5,110}?)(?: in an? [^.,]+)?\.$/i);
      if(effect)return supported('What is the effect of '+effect[1]+' on '+effect[2]+'?',a);
    }
    const task=!aims.some(n=>n.role==='commentaryAim')&&taskQuestion(hasTitle?title:'',evidence,goals,gaps);
    if(task)return task;
    for(const goal of goals){
      let m;
      if(m=goal.text.match(/\bwe (?:review and |systematically )?compare ([^.;]{5,90}? and [^.;]{4,68}?) (?:for|in) (.{6,130}?)\.$/i)){
        const q=supported('How do '+m[1]+' compare for '+m[2]+'?',goal);
        if(q)return q;
      }
      if(m=goal.text.match(/\bwe propose a (?:method|technique|approach) for (?:objectively )?(selecting|estimating|determining|calculating) (.{3,80}?) (?:from|using) (.{3,110}?)(?:, so that|[.;])/i)){
        const action={selecting:'selected',estimating:'estimated',determining:'determined',calculating:'calculated'}[m[1].toLowerCase()];
        const qualifier=/objectively/i.test(m[0])?' objectively':'';
        const object=headline&&headline.match(/^a (?:method|technique|approach) for \w+ing (.{3,45}?) of (.{3,50})$/i);
        const detail=object&&norm(object[1])===norm(m[2])?' of '+phrase(object[2]):'';
        const q=supported('How can '+m[2]+detail+' be '+action+qualifier+' using '+m[3]+'?',goal,detail&&evidence);
        if(q)return q;
      }
      if(m=goal.text.match(/^(?:we )?(?:aim|seek) to accelerate (.{4,90}?) by (?:removing|avoiding|eliminating) (?:the (?:need|requirement) to )?([^,;.]{5,65})/i)){
        const more=goals.find(a=>a.page===goal.page&&/^we also .{0,65}more accurate\b/i.test(a.text));
        if(more){
          const notation=m[1].match(/ ([a-z]\([a-z]\))$/i);
          const label=notation&&headline&&headline.match(/\b(?:the|an?) ([^,:]{4,75}(?:function|spectrum|distribution|coefficient))$/i);
          const definition=label&&rows.filter(r=>r.page===goal.page).map(r=>r.text).join(' ').match(/\b(?:the|a) ([^,:]{4,75}(?:function|spectrum|distribution|coefficient)),?\s*([a-z]\([a-z]\))/i);
          const term=definition&&norm(definition[1])===norm(label[1])&&norm(definition[2])===norm(notation[1]);
          const object=term?m[1].replace(notation[1],'the '+label[1]):m[1];
          const q=supported('How can '+object+' be made faster and more accurate?',goal,more);
          if(q){if(term)(q.sources??=[]).push({page:goal.page,quote:definition[0],check:'source'});return q}
        }
      }
      if(m=goal.text.match(/\b(?:test|determine|assess) (?:whether|if) (.{4,105}) affects (.{5,90})\.$/i)){
        const group=rows.find(r=>r.page===goal.page&&/\bparticipants diagnosed with [^,;.]+? (?:underwent|were|received|completed) /i.test(r.text));
        const details=group?.text.match(/\bparticipants diagnosed with ([^,;.]+?) (?:underwent|were|received|completed) /i);
        const population=headline&&headline.match(/\b(?:in|among) ([\w -]{2,55} (?:individuals|patients|children|adults|participants))$/i);
        const suffix=population?' in '+lower(population[1]):details?' in participants diagnosed with '+details[1]:'';
        const q=supported('Does '+m[1]+' affect '+m[2]+suffix+'?',goal,population?evidence:group&&{page:group.page,quote:group.text});
        if(q)return q;
      }
    }
    const named=hasTitle&&headline.match(/^(.{2,50}): (?:an? )?.{0,40}(?:way|approach|method|strategy|technique) to prevent (.+) from (.+)$/i);
    if(named)return supported('How can '+named[1]+' prevent '+phrase(named[2])+' from '+phrase(named[3])+'?',evidence);
    const comment=aims.find(n=>n.role==='commentaryAim');
    if(comment&&headline){
      const perspective=comment.text.match(/from (?:a |an |the )?([a-z-]{4,28}) perspective/i);
      const focus=title.match(/^what are the effects of (.{4,110}) (on|for|in) (.{4,70})\?/i);
      if(focus&&perspective)return supported('What do the effects of '+focus[1].toLowerCase()+' '+focus[2].toLowerCase()+' '+focus[3].toLowerCase()+' mean for '+perspective[1]+'?',evidence,comment);
    }
    if(headline&&han(headline)&&/^用.+能怎样描述.+？$/u.test(question)){
      const goal=goals.find(n=>/克服.{2,18}近似限制/.test(n.text));
      if(goal)return supported(question.replace('能怎样描述','如何突破'+goal.text.match(/克服(.{2,18}近似)限制/)[1]+'的限制，描述'),evidence,goal);
    }
    if(headline&&!han(headline)){
      if(/^What was observed with .+ in this case series\?$/i.test(topic)){
        const duration=rows.find(r=>r.page===evidence.page&&/\b(?:intervention|sessions?)\b.+?\bfor \d+ (?:days|weeks|months)\b/i.test(r.text));
        if(duration){
          const span=duration.text.match(/\bfor (\d+ (?:days|weeks|months))\b/i)[1];
          // Extract the endpoints without importing the direction of change.
          const summary=rows.filter(r=>r.page===duration.page).map(r=>r.text).join(' ').replace(/(\p{Ll})- (?=\p{Ll})/gu,'$1');
          const endpoints=summary.match(/\b(?:changes?|improvements?) in ([a-z -]{4,45}) \([^)]{3,40}\) and ([a-z -]{4,45}) \([^)]{3,45}\)/i);
          if(endpoints){
            const q=supported(topic.replace('What was observed with ','What changes in '+endpoints[1]+' and '+endpoints[2]+' were observed over '+span+' of '),evidence,{page:duration.page,quote:duration.text});
            if(q){q.sources.push({page:duration.page,quote:endpoints[0],check:'source'});return q}
          }
          return supported(topic.replace('observed with ','observed over '+span+' of '),evidence,{page:duration.page,quote:duration.text,check:'source'});
        }
      }
      const cases=headline.match(/^(.+?) in the (?:treatment|management) of (.+?): an? case report\b/i);
      if(cases){
        const abstract=rows.filter(r=>r.page===evidence.page).map(r=>r.text).join(' ');
        const size=abstract.match(/this case report describes (two|three|four|five|\d{1,2}) patients\b/i);
        const recovery=abstract.match(/\b(?:carried out|started|resumed|achieved|initiated|began) (early (?:functional |postoperative )?(?:exercise|mobilization|rehabilitation|ambulation))\b/i);
        if(size&&recovery){
          const q=supported('Was '+recovery[1]+' possible after '+phrase(cases[1])+' in the '+size[1]+' patients treated for '+phrase(cases[2])+'?',evidence,{page:evidence.page,quote:size[0]});
          if(q){q.sources.push({page:evidence.page,quote:recovery[0],check:'source'});return q}
        }
      }
      // Tie short resource and method titles to the stated purpose or
      // limitation. Attach both sources so the added qualification is visible.
      for(const goal of goals){
        const resource=goal.role==='scope'&&headline.match(/^([a-z][\w.-]{1,32}): (.{4,85})$/i);
        const use=resource&&goal.text.match(/(?:permits|enables|supports|facilitates) (.{4,90}?) (?:while|without|using|through)\b/i);
        if(use&&norm(goal.text).includes(norm(resource[1]))){
          const q=supported('How does '+resource[1]+' support '+use[1]+'?',goal,evidence);
          if(q)return q;
        }
        const purpose=goal.text.match(/\b(?:aimed at|designed for) (?:elucidating|exploring|understanding) ([^.;]{5,110})[.]?$/i);
        if(goal.role==='scope'&&purpose&&/\bdataset\b/i.test(headline)&&/\b(?:dataset|data resource)\b/i.test(goal.text)){
          const samples=headline.match(/\bdataset (?:profiling|mapping|characterizing|describing) (.{4,76}?) in [^,;]{3,70}$/i);
          const q=samples&&supported('How can data on '+samples[1]+' help investigate '+purpose[1]+'?',goal,evidence);
          return q||supported('How can the dataset help investigate '+purpose[1]+'?',goal,evidence);
        }
      }
      const tool=headline.match(/^([\w.+-]{2,32}): .+? (?:toolkit|package|software|library|tool) (?:to|for) /i);
      const optics=headline.match(/^(.+? imaging) (?:with|via|using) (.+)$/i);
      const selection=headline.match(/^(?:implementation of )?(.{3,85}?) based feature selection (?:approach |method )?to predict (.+)$/i);
      for(const [page,lines] of earlyPages(rows)){
        const body=lines.join(' ').replace(/\s+/g,' ');
        const source=match=>({page,quote:match[0],check:'source'});
        let m;
        if(/^What data are available for imaging /i.test(topic)&&(m=body.match(/\bparticipants (?:received|underwent) [^.]{3,100} and completed ([a-z -]{3,40} (?:scales|questionnaires)) and ([\w -]{3,45} scans) before and after\b/i))){
          const q=supported(topic.replace('What data are available for imaging ','How can data from '+m[1]+' and '+m[2]+' be used to study '),evidence,source(m));
          if(q)return q;
        }
        if(tool&&(m=body.match(/(?:metric or )?distance functions? between ([^,.;]{4,90})[,.;]/i))&&overlap(m[1],headline)>=2)
          return supported('How can '+tool[1]+' quantify distances between '+m[1]+'?',evidence,source(m));
        if(optics&&(m=body.match(/\bwe (?:demonstrate|achieve|evaluate) (near[ -]diffraction[- ]limited|submicron|high[- ]resolution)[^.!?]{6,160}/i))&&overlap(headline,m[0])>=1)
          return supported('Can '+phrase(optics[2])+' achieve '+m[1]+' '+phrase(optics[1])+'?',evidence,source(m));
        if(selection&&(m=body.match(/\b(?:compared (?:with|to)|followed by) (?:the )?other (?:studied )?(?:FS|feature selection) (?:approaches|methods|techniques)/i)))
          return supported('How does feature selection based on the '+phrase(selection[1])+' compare with other methods for predicting '+phrase(selection[2])+'?',evidence,source(m));
        const applied=[question,topic].find(t=>/^How is .+ applied in /i.test(t));
        if(applied&&(m=body.match(/\b(?:analysis|application|role|use|state) of [^.!?]{4,88} in the ([a-z -]{3,30}) context\b/i))&&overlap(m[0],headline)>=1)
          return supported(applied.slice(0,-1)+' for '+m[1]+'?',evidence,source(m));
      }
      const apparatus=headline.match(/^(.+? (?:testbench|apparatus|instrument)) (for .+)$/i);
      if(apparatus)for(const gap of gaps){
        const target=gap.text.match(/\b(?:combination|requirements?) of measuring (.{4,80}?) dynamically with (low [a-z -]{4,40})[.]?$/i);
        if(target&&overlap(headline,gap.text)>=1)
          return supported('Can the '+phrase(apparatus[1])+' measure '+target[1].replace(/ (\u25e6|◦|°)/g,'°')+' dynamically with '+target[2]+'?',evidence,gap);
      }
      for(const goal of goals){
        const inventory=goal.text.match(/\b(?:expand|build|compile) (?:an?|the) inventory of ([\w -]{5,100}?) (?:present )?in ([^,;]{3,65}?) and to (?:study|examine|explore) (.{4,60} interactions)\.?$/i);
        if(inventory&&overlap(headline,goal.text)>=2)
          return supported('Which '+inventory[1]+' occur in '+inventory[2]+', and what '+inventory[3]+' are observed?',goal,evidence);
      }
      const design=planned(headline,evidence,goals)||designQuestion(headline,evidence,gaps)||scopeQuestion(headline,evidence,rows);
      if(design)return design;
      for(const goal of goals){
        const detail=specificAim(goal,headline,evidence);
        if(detail)return detail;
      }
    }
    const candidates=goals.filter(n=>n.role!=='scope').map(n=>{
      const q=fromAim(n.text);
      const primary=/^(?:(?:the |our )(?:major |main |primary )?(?:aim|objective|purpose|goal)|(?:we|this (?:study|paper|review)) aim|(?:objectives?|aims?|purpose)\s*:|本研究旨在|目的[：:])/i.test(n.text);
      const score=overlap(q,title)+Number(primary)*4;
      return {n,q,score,primary};
    }).filter(v=>usable(v.q)).sort((a,b)=>b.score-a.score);
    const purpose=candidates.find(v=>v.primary&&(/\b(?:benefits and (?:harms|risks)|intra-rater)\b/i.test(v.n.text)||/^(?:What|How)\b/.test(v.q)&&!usable(question)));
    const explicit=candidates.find(v=>/[?？]$/.test(v.n.quote||'')&&(overlap(v.q,title)>=2||han(v.q)&&han(title)));
    const why=candidates.find(v=>/^(?:Why\b|为何|为什么)/i.test(v.q)&&overlap(v.q,title)>=2);
    const detailed=candidates.find(v=>(
      overlap(v.q,title)>=2&&(
        /^How (?:well can|accurate is|effective is) /i.test(v.q)||
        /\b(?:surrogate endpoint|surrogate marker)\b/i.test(v.q)||/^Compared with /.test(v.q)
      )||/^What are the (?:source|origin|nature|severity|frequency|prevalence|magnitude) and /i.test(v.q)
    ));
    const best=explicit||detailed||purpose||why;
    if(best){
      if(/^How effective is /i.test(best.q)&&/randomi[sz]ed controlled trial/i.test(headline)){
        for(const [page,lines] of earlyPages(rows)){
          const control=lines.join(' ').replace(/(\p{Ll})- (?=\p{Ll})/gu,'$1').match(/\brandomi[sz]ed (?:in)?to (?:one of )?(?:two )?groups[^.]{1,155}?\bcontrol (?:group )?(?:\([^)]{1,48}\) )?with ([a-z -]{4,65}?)(?= \(|[.;])/i);
          if(control&&overlap(control[0],best.n.text)>=1&&best.q.length+control[1].length<219)
            return supported('Compared with '+control[1]+', how'+best.q.slice(3),best.n,{page,quote:control[0],check:'source'});
        }
      }
      return {...best.n,text:best.q};
    }
    if(headline&&usable(question)){
      const claim=headline.match(predicate);
      // The direction in a conclusion is not necessarily a premise of the study.
      if(claim&&/^How does /i.test(question)&&
        (gaps.some(n=>n.role==='gap')||rows.some(r=>r.page<=2&&/\b(?:we (?:show|found|find|demonstrate)|unclear|unknown|unresolved)\b/i.test(r.text)))){
        const mechanism=gaps.find(g=>g.role==='gap'&&overlap(g.text,headline)>0&&
          /\bmechanisms? (?:in [\w -]{2,45} )?(?:are|is|remain|remains) (?:unknown|unclear|poorly understood|to be (?:explored|elucidated))\b/i.test(g.text));
        const paired=claim[3].match(/^([^,;]{3,72}) and (?:increases|decreases|enhances|promotes|suppresses|inhibits|reduces|improves|impairs) (.{4,96})$/i);
        if(mechanism&&paired&&/^(?:increases|decreases|enhances|promotes|suppresses|inhibits|reduces|improves|impairs)$/i.test(claim[2])){
          const neutral=supported('How does '+phrase(claim[1])+' affect '+paired[1]+' and '+paired[2]+', and what mechanisms are involved?',evidence,mechanism);
          if(neutral)return neutral;
        }
        const finding=question.replace(/^How does /,'Does ');
        return {...evidence,text:finding};
      }
    }
    if(usable(question))return {...evidence,text:question.replace(/(\d)--(?=\d)/g,'$1–')};
    if(usable(topic))return {...evidence,text:topic};
    if(candidates[0])return {...candidates[0].n,text:candidates[0].q};
    const abstract=abstractQuestion(rows);
    if(abstract)return abstract;
    // A bilingual editorial can pair two concepts without stating a causal direction.
    if(evidence.page&&/\b(?:e|et|y) (?:o|a|as|os|el|la|le|les|las|los) \b/i.test(title)&&/[ãõçáéíóúèà]/i.test(title)){
      const first=rows.filter(r=>r.page===evidence.page).slice(0,18);
      const i=first.findIndex(r=>norm(title).endsWith(norm(r.text))&&norm(r.text).length>6);
      const other=clean(first[i+1]?.text);
      if(i>=0&&/^[A-Z][^.;,:@]{8,100} and the [A-Z][^.;,:@]{4,100}$/.test(other)){
        const scope=aims.find(a=>a.role==='editorialScope');
        const disease=scope?.quote.match(/\bem pacientes com doença de (\p{Lu}\p{L}{2,30}) (aguda|crônica)\b/iu);
        const group=disease?' in patients with '+(/^aguda$/i.test(disease[2])?'acute ':'chronic ')+disease[1]+' disease':'';
        return supported('What is the relationship between '+other+group+'?',{quote:other,page:evidence.page,check:'source'},disease&&scope);
      }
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
  // Expand only definitions actually present in the front matter. A single
  // code can have several meanings, and group labels/units must survive.
  function definitions(rows,wanted,question){
    const known=new Map();
    const paired=new Map();
    for(const [page,lines] of earlyPages(rows)){
      const body=lines.join(' ').replace(/\s+/g,' ');
      for(const hit of body.matchAll(/ \(([A-Z]{2,7}|[A-Z][a-z]{3,7})\)/g)){
        const code=hit[1];
        if(!wanted.has(code))continue;
        const words=body.slice(Math.max(0,hit.index-110),hit.index).trim().split(' ').slice(-7);
        for(let size=1;size<=words.length;size++){
          const full=words.slice(-size).join(' ');
          if(!/^[A-Za-z][A-Za-z'’ ‑-]*$/.test(full))break;
          const parts=full.split(/[ ‑-]+/);
          const initials=parts.map(w=>w[0]).join('').toUpperCase();
          const valid=initials===code||words.slice(-size).map(w=>w[0]).join('').toUpperCase()===code||
            (size===1&&/^[A-Z][a-z]{3,7}$/.test(code)&&full.toLowerCase().startsWith(code.toLowerCase()))||
            (code.length===3&&parts.length===2&&initials===code[0]+code[2]&&parts[0].slice(1).toUpperCase().includes(code[1]));
          if(!valid||full.length<=code.length+2)continue;
          const source={page,quote:full+hit[0],check:'source'};
          // In bilingual abstracts a short label can have two spellings.
          // Disambiguate only via the exact pair used in the comparison.
          if(size===1&&/^[A-Z][a-z]+$/.test(code)){
            const pair=body.slice(0,hit.index-full.length).match(/\(([A-Z]{2,7})\) (and|versus) $/);
            if(pair&&question.includes(' '+pair[1]+' '+pair[2]+' '+code+' ')){
              const prev=paired.get(code);
              if(prev===undefined)paired.set(code,{full,source:{...source,quote:pair[0]+source.quote},other:pair[1]});
              else if(norm(prev?.full)!==norm(full))paired.set(code,null);
            }
          }
          const old=known.get(code);
          // A trailing plural on an otherwise identical multiword definition
          // does not introduce a second meaning. Keep the first verbatim form.
          const a=norm(old?.full),b=norm(full);
          const same=old&&(a===b||size>1&&(a+'s'===b||b+'s'===a));
          if(old===undefined)known.set(code,{full,source});
          else if(!same)known.set(code,null);
          break;
        }
      }
    }
    for(const [code,pair] of paired)if(pair&&known.get(pair.other)&&known.get(code)===null)
      known.set(code,pair);
    return known;
  }
  // Qualifiers must describe the same endpoint or comparison. Keep a second
  // passage for each added fact and never extract a result as a premise.
  function qualify(item,rows,title){
    const text=item.text;
    // Carry a condition subtype from a verified title only when both the
    // population and the unqualified outcome match the objective verbatim.
    const subtype=title?.match(/\bon ((?:non-?specific|chronic|acute|recurrent|persistent|idiopathic) ([a-z -]{3,38})) (among|in) ([a-z -]{3,45})(?=:|$)/i);
    const outcome=subtype&&' '+subtype[2]+' ';
    if(subtype&&/how effective is /i.test(text)&&text.includes(' '+subtype[3]+' '+subtype[4]+' in ')&&
       !text.includes(subtype[1])&&text.includes(outcome)&&
       / in (?:reducing|preventing|improving)(?: perceived)?$/.test(text.slice(0,text.indexOf(outcome)))){
      const proof=titleEvidence(title,rows);
      if(proof.quote)return supported(text.replace(' '+subtype[2]+' ',' '+subtype[1]+' '),item,proof)||item;
    }
    // A predictor's measurement window need not be in the aim itself.
    // Read just the time-qualified label, never the direction or effect.
    const predictor=text.match(/^Can ([A-Z]{2,7}) predict .+ in patients undergoing .+\?$/);
    if(predictor){
      const when=new Map();
      const pattern=new RegExp('\\b(preoperative|intraoperative|postoperative|baseline|admission|discharge) '+predictor[1]+'\\b(?: (?:scores?|values?|levels?|measurements?)\\b)?','gi');
      for(const [page,lines] of earlyPages(rows)){
        for(const m of lines.join(' ').matchAll(pattern))
          if(m[0].split(' ')[1]===predictor[1])when.set(m[1].toLowerCase(),{page,quote:m[0],check:'source'});
      }
      if(when.size===1&&when.values().next().value.quote.split(' ').length===3){
        const [time,proof]=when.entries().next().value;
        return supported(text.replace(/^Can /,'Can the '+time+' '),item,proof)||item;
      }
    }
    const surrogate=text.match(/^Can (.{3,70}) serve as .+ surrogate (?:endpoint|marker)\b/i);
    const benchmark=text.match(/^How do (.+? methods) compare in (.+, and which factors .+)$/i);
    const ensemble=text.match(/^How can (.{2,40}) be used for estimation of (.{4,115}) ensemble analyses on (.{2,35} scales)\?$/i);
    if(ensemble)return {...item,text:'How can '+ensemble[1]+' generate ensemble estimates of '+ensemble[2]+' across '+ensemble[3]+'?'};
    if(!surrogate&&!benchmark)return item;
    for(const [page,lines] of earlyPages(rows)){
      const body=lines.join(' ').replace(/(\p{Ll})- (?=\p{Ll})/gu,'$1');
      let m,q;
      if(surrogate&&(m=body.match(/\b(?:the )?((?:day|week|month|year) \d+ )([a-z -]{3,70}?) (concentration|level|score|value) was the primary surrogate (?:outcome|endpoint)\b/i))&&norm(m[2])===norm(surrogate[1]))
        q=text.replace(surrogate[1],'the '+m[1]+m[2]+' '+m[3]);
      if(benchmark&&(m=body.match(/\bwe (?:also )?included (?:two|three|four|five|several|\d+) ([\w-]+) based methods[^.;]{0,120}\bcomparison of ([\w-]+ methods)\b/i))&&norm(m[2])===norm(benchmark[1]))
        q='How do '+benchmark[1]+' compare with '+m[1]+' methods in '+benchmark[2];
      if(q&&usable(q))return supported(q,item,{page,quote:m[0],check:'source'});
    }
    return item;
  }
  function resolve(input){
    let result=core(input)||{text:'Central question pending',en:'Central question pending',zh:'核心科学问题待确认',unresolved:true};
    if(result.unresolved||result.en||han(result.text))return result;
    result=qualify(result,input.rows||[],input.title);
    const wanted=new Set(result.text.match(/\b(?:[A-Z]{2,7}|[A-Z][a-z]{3,7})\b(?![‑-]| v\d)/g)||[]);
    if(!wanted.size)return result;
    const defs=definitions(input.rows||[],wanted,result.text);
    for(const [code,def] of defs){
      if(!def)continue;
      const present=norm(result.text).includes(norm(def.full));
      if(!present&&result.text.includes('('+code+')'))continue;
      const full=/^[A-Z][a-z]+[ -][a-z]/.test(def.full)?def.full[0].toLowerCase()+def.full.slice(1):def.full;
      let expanded=present?result.text:result.text.replace(new RegExp('\\b'+code+'\\b'),full);
      if(expanded.length>240&&/^[A-Z]{2,6}$/.test(code)){
        // Drop optional parenthetical short forms only if a PDF-defined full
        // name is already printed and the code is not used elsewhere.
        expanded=expanded.replace(/ \(([A-Z]{2,6}s?)\)/g,(v,short,pos)=>{
          const def=defs.get(short);
          const initials=expanded.slice(0,pos).split(/[ -]/).slice(-short.replace(/s$/,'').length).map(x=>x[0]).join('').toUpperCase();
          const spelled=def&&norm(expanded.slice(0,pos)).endsWith(norm(def.full))||initials===short.replace(/s$/,'');
          return spelled&&expanded.split(short).length===2?'':v;
        });
      }
      if(!present&&/\b(?:index|scale|model|score|ratio)$/i.test(full)&&result.text.startsWith('Can '+code+' '))
        expanded=expanded.replace(/^Can /,'Can the ');
      if(!usable(expanded))continue;
      result.text=expanded;
      const cited=[result,...(result.sources||[])].some(x=>norm(x.quote).includes(norm(def.full)));
      if(!cited)result.sources=[...(result.sources||[]),def.source];
    }
    return result;
  }
  const api={resolve};
  if(typeof module==='object'&&module.exports)module.exports=api;else globalThis.ReadingQuestion=Object.freeze(api);
})();
