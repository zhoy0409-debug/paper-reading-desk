/* Separate what a paper set out to do from its findings and unresolved work.
   Additional evidence must come from this PDF, on the page we will open. */
(() => {
  'use strict';
  const compact=t=>String(t||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
  const terms=t=>new Set((String(t||'').toLowerCase().match(/[\p{L}\p{N}]{3,}/gu)||[]).filter(v=>
    !/^(?:study|investigation|analysis|results|role|with|the|for|and|from|using|based|this|are|used|can|was|that|effect|evaluate|abstract|clinical|patients|report|methods?|research|more|between|during|under|compared|into|their|our|what|these|new)$/.test(v)));
  const overlap=(t,vocab)=>[...terms(t)].filter(w=>vocab.has(w)).length;
  const barred=/\b(?:rights reserved|author contributions?|published by|clinicaltrials\.gov|grant number|permission to|copyright|licen[cs]e|doi:|downloaded from|article history|conflict of interest)\b|https?:|@|�|[\ue000-\uf8ff]/i;
  const introduction=/^(?:abstract|introduction|background|summary|related work|摘要|引言|背景)$/i;
  const method=/^(?:results?|discussion|methods?|materials and methods|conclusions?|limitations?|结果|讨论|结论|方法)/i;
  const prior=/\b(?:previous|earlier|their|another|prior|other|original|published) (?:stud(?:y|ies)|works?|reviews?|reports?|trial|research|authors?)\b|\bet al\.? .{0,36}\b(?:aimed|sought|investigated|proposed)\b|此前|先前|以往研究/i;
  const framework=/^(?:to (?:tackle|address|overcome|solve|resolve|meet|bridge|alleviate) [^,]{4,138},? |(?:here(?:in)?|in (?:this|the present) (?:paper|study|article|work)),? )?(?:we (?:introduce|propose|develop(?:ed)?|present|report the (?:design|development|implementation)|adopt|followed up (?:on )?)\b|(?:本文|本研究)(?:提出|研制|开发|探讨|分析|评价|比较))/i;
  const resource=/^(?:the |this |our )?.{0,45}\b(?:dataset|library|software|package|database|resource|toolkit|platform)\b.{0,80}\b(?:offers?|provides?|was developed|was created|is designed|represents?)\b.{0,95}\b(?:for|to|permits?|enables?|supports?|allows?)\b/i;
  const obstacle=[
    /\b(?:there (?:are|is|have been|has been) (?:still )?(?:few|no)|(?:no|few) (?:published |previous |prior |large[- ]scale |randomi[sz]ed |controlled |other |empirical |prospective |comprehensive ){0,3}(?:stud(?:y|ies)|trials?|data|evidence|assessment|research|interventions?|reports?|precedents?|consensus|evaluations?|analyses|investigations?))\b/i,
    /\b(?:little (?:evidence|knowledge|research|attention)|(?:limited|insufficient|scant) (?:attention|research|knowledge|evidence|understanding|data|availability)|lack of (?:direct |reliable |consistent |comparative |systematic )?(?:evidence|feedback|research|knowledge|studies|data|consensus|validation)|(?:research|studies|tools|evidence|data|understanding|knowledge|resources|information|methods|evidence base|strategies|assessment|documentation|reports)\b.{0,95}\b(?:are|is|remain[s]?) (?:very |still |generally |relatively )?(?:limited|scarce|incomplete|inconsistent|rare|insufficient))\b/i,
    /\b(?:remains? (?:modest|to be (?:explored|determined|elucidated|evaluated|demonstrated|investigated|established|tested))|(?:is|are|has|have) (?:as )?yet to (?:be |fully |significantly )?(?:fully )?(?:explained|tested|assessed|evaluated|validated|established|enhance|improve|resolve|determine)|(?:requires?|demands?) (?:[\w-]+ ){0,2}(?:research|investigation|validation)|(?:has|have) not (?:yet |previously |been )*(?:been |used |tested |evaluated |assessed |examined |explored |investigated )|still lacking)\b/i,
    /\b(?:suffer(?:s)? from (?:several |many |some )?(?:drawbacks|limitations)|are insufficient for|(?:pose|present)s? (?:a |significant |substantial |major |considerable ){0,3}challenges?|computationally (?:expensive|demanding)|(?:remains?|is|are) (?:particularly |technically )?challenging|(?:can |may )?make.{3,68}cumbersome|(?:existing|current|conventional) (?:methods?|techniques?|approaches?|systems?|tools?) (?:often )?(?:introduce|struggle|cannot|fail|require|lack))\b/i,
    /(?:permanece(?:m)? (?:obscur|incert|desconhecid)|são desconhecid|uma questão que|reste (?:inconnu|incertain|à déterminer)|peu d’études|研究(?:仍|尚)?(?:有限|较少|不足)|鲜有研究|仍缺乏|尚无.{0,18}(?:报道|研究|定论)|有待(?:进一步)?(?:明确|阐明|验证))/i
  ];
  function negativeResult(text){
    return /^(?:in conclusion|our results|we (?:found|observed)|conclusions?)\b|\b(?:there (?:is|was|were|are) no (?:direct |statistically significant |significant )?(?:connection|correlation|relationship|association|increase|decrease|difference|change|effect)|no (?:significant )?(?:adverse events|complications|deaths))\b/i.test(text);
  }
  function barrier(text){
    if(barred.test(text)||negativeResult(text))return false;
    if(/\b(?:making it difficult to|(?:current|existing|conventional|previous) [^.;]{3,65} (?:are|were|is) neither .{2,40} nor |(?:has|have|had) been subjectively (?:chosen|selected|determined|set)|(?:sampling|monitoring|follow-up|observation|measurement) (?:was|has been) limited to (?:the )?(?:first|last|only) )/i.test(text))return true;
    if(/\b(?:not yet been (?:properly |fully |independently )?(?:validated|evaluated|replicated|characterized)|no (?:contribution|study|research|work) .{0,70}has (?:yet |ever )?(?:proposed|examined|tested|addressed|assessed|reported))\b/i.test(text))return true;
    if(/\b(?:no (?:statistically significant |significant )?(?:differences?|associations?|effects?|evidence of)|(?:has|have) not been (?:effective|associated|linked))\b/i.test(text))return false;
    if(/\black of (?:[\w‑–-]+ ){0,3}(?:feedback|validation|evidence|data|studies|consensus|understanding|research)\b/i.test(text))return true;
    return !barred.test(text)&&!/\b(?:no (?:statistically|significant|difference|effect|change|adverse|evidence (?:of|that))|there (?:are|were) no (?:conflicts|competing)|(?:our|this) (?:results?|analysis|study) (?:found|showed|demonstrated|revealed)|we (?:found|observed|showed|detected)|our study (?:is limited|has))\b/i.test(text)&&obstacle.some(p=>p.test(text));
  }
  // Recover only purpose clauses when a long lead sentence was split by the
  // compositor. Do not rejoin adjacent columns, pages or section headings.
  function declared(rows){
    const out=[];
    for(let i=0;i<rows.length;i++){
      const r=rows[i];
      if(!r.page||r.fig||r.heading||r.page>10)continue;
      const from=r.text.search(/\b(?:(?:the |our )(?:main |primary )?(?:aim|objective|purpose) of (?:this|the present|our)|to (?:tackle|address|overcome|solve) (?:this|these|the))\b/i);
      if(from<0)continue;
      let t=r.text.slice(from);
      for(let j=i+1;j<rows.length&&j<=i+8&&t.length<550&&!/[.!?](?: |$)/.test(t);j++){
        const v=rows[j];
        if(v.fig||v.heading||v.page!==r.page)break;
        if(/\p{Ll}-$/u.test(t)&&/^(?!(?:and|or|to) )\p{Ll}/u.test(v.text))t=t.slice(0,-1)+v.text;
        else t+=' '+v.text;
      }
      const lead=t.match(/^.{20,485}?[.?!](?=\s|$)/)?.[0];
      if(lead&&!barred.test(lead))out.push({text:lead,page:r.page,declared:true});
    }
    return out;
  }
  // Editorial scope can be identified even when no independent study is reported.
  // Keep the item as a scope note, never as the objective of the cited study.
  function editorialScope(rows,passages){
    const opening=rows.filter(r=>r.page===1).slice(0,35);
    const pos=opening.findIndex(r=>/^(?:mini)?editorial (?:referente ao artigo|on)\s*:/i.test(r.text));
    if(pos>=0){
      const line=opening[pos],next=opening[pos+1];
      const text=line.text+(next&&/^(?:em |in |of |among |for |with |de |sobre )/i.test(next.text)?' '+next.text:'');
      return {text,page:line.page};
    }
    if(opening.some(r=>/^(?:scientific )?(?:commentary|commentaries|perspective|editorial)$/i.test(r.text))){
      return passages.find(s=>s.page<=3&&!barred.test(s.text)&&/\b(?:there is (?:the )?potential to|this (?:commentary|perspective) (?:discusses|examines)|opens? up the possibility of)\b/i.test(s.text));
    }
  }
  function refine(base,{rows,passages,title,review}){
    const {aims,background}=base,words=terms(title);
    // A bare cross-reference carries no objective. Keep it when an author
    // actually describes a solution before the trailing "to address ...".
    const vague=/^(?:(?:the |our )(?:aim|goal|objective|purpose) .{0,55}?(?:is|was) to |we (?:aim|seek|intend) to |to )?(?:solve|address|tackle|overcome) (?:both of |all of )?(?:these|those|the above) (?:problems|issues|challenges)\b(?:[.,: ]{0,3}$|.{0,32}(?:steps|ways|stages)\b)/i;
    const imprint=/©|\bc\s*\d{4}\s+\p{Lu}|all rights reserved|creative commons|corresponding author/iu;
    for(let i=aims.length-1;i>=0;i--){
      if(vague.test(aims[i].text)||imprint.test(aims[i].text))aims.splice(i,1);
    }
    const commentary=/\bcommentary\b/i.test(title)&&rows.some(s=>/\bthis commentary\b/i.test(s.text));
    if(commentary)for(let i=aims.length-1;i>=0;i--){
      if(!/\bthis commentary\b/i.test(aims[i].quote))aims.splice(i,1);
    }
    for(let i=background.length-1;i>=0;i--){
      if(background[i].role==='gap'&&negativeResult(background[i].text))background.splice(i,1);
    }
    const missing=!aims.some(n=>n.role!=='question');
    const candidates=[],gaps=[],rationales=[];
    const pages=Math.max(3,Math.min(8,Math.ceil((rows.at(-1)?.page||1)*.25)));
    const taken=background.filter(n=>['gap','challenge','translationBarrier'].includes(n.role));
    const contributions=passages.filter(p=>p.page<=Math.max(8,pages)||introduction.test(p.section));
    if(missing||commentary)contributions.push(...declared(rows));
    for(const s of contributions){
      if(!s.page||!s.text||s.text.length<24||barred.test(s.text)||imprint.test(s.text)||vague.test(s.text))continue;
      const text=s.text.replace(/^(?:ARTICLE IN PRESS\s*)+/i,'').trim();
      const intro=introduction.test(s.section)&&(!method.test(s.part)||/^(?:introduction|引言)$/i.test(s.section));
      const front=intro||!method.test(s.section)&&!method.test(s.part)&&(s.page<=pages||s.declared);
      const score=overlap(text,words);
      const declaredGoal=front&&/\bthis (?:study|work|article|paper) (?:aims?|aimed) to\b|^.{0,72}\bwe propose a (?:novel |new )?[\w -]{1,40}(?:technique|method|approach|system) (?:of|for|to)\b/i.test(text);
      if((missing||declaredGoal)&&!prior.test(text)&&!/\b(?:we previously|we have previously|we (?:found|show|demonstrate|report) that|quality control|sample size|sensitivity analysis|as previously described)\b/i.test(text)){
        let strength=0,idea=text,role='aim';
        if(front&&/\b(?:this (?:study|work|research|project|article) (?:aims?|seeks?|intends?|was designed|aimed) to|(?:aim|objective|purpose) of (?:this|our|the present) (?:study|research|work|paper|article|review|commentary) (?:was|is|consists)|objetivo (?:d[eo] (?:presente|este) (?:estudo|trabalho) )?(?:é|foi)|本(?:文|研究)旨在)/i.test(text))strength=9;
        else if(front&&(framework.test(text)||declaredGoal)&&!/\b(?:results?|findings|evidence that|a significant|an increase|a decrease)\b/i.test(text))strength=6;
        else if(front&&resource.test(text)){strength=5;role='scope'}
        else if(/^(?:results?|body|结果)$/i.test(s.section)&&!review){
          const lead=text.match(/^(?:in order )?to (?:explore|assess|investigate|elucidate|examine|test|evaluate|determine|clarify|understand) (?:the )?(?:role|viability|feasibility|impact|influence|mechanism|effects?|function|ability|utility|importance|contribution|potential|relationship|association|how|whether)\b[^,;]{10,200}(?:, (?!we |the |a |an |it |our )[^,;]{2,76})?(?=, (?:we |the |a |an |it |our ))/i);
          if(lead&&(overlap(lead[0],words)>=2||score&&/\b[A-Z][A-Z0-9-]{2,}\b/.test(lead[0]))){idea=lead[0]+'.';strength=3;role='subAim'}
        }
        if(strength&&(!commentary||/\bthis commentary\b/i.test(text)))candidates.push({text:idea,quote:text,page:s.page,role,check:'source',score:strength+Math.min(score,4)});
      }
      if(!front&&!(review&&s.page<=8&&!method.test(s.section)))continue;
      if(intro&&/^(?:to (?:validate|establish) .{2,100}, .{1,60}(?:studies|trials) need to|although .{0,140}studies .{2,300}in isolation\b|although .{0,290}may not match .{0,150}we explored whether)/i.test(text)){
        rationales.push({text,quote:text,page:s.page,role:'rationale',check:'source',score});
      }
      if(!barrier(text))continue;
      if(!intro&&!review&&s.page>2&&!score&&!/desconhecid/i.test(text))continue;
      const role=review&&!intro&&s.page>2?'localGap':/uma questão que/i.test(text)?'futureGap':'gap';
      const explicit=/\b(?:no (?:[\w-]+ ){0,2}(?:stud(?:y|ies)|trials?|interventions?)|(?:limited|insufficient) attention|research .{0,90} is limited|lack of|to be (?:evaluated|elucidated|determined))\b/i.test(text);
      const specific=/\b(?:no (?:randomi[sz]ed |controlled )*(?:trials?|studies|study)\b|(?:significant )?lack of knowledge regarding|experimental validation .{0,120}still lacking|accuracy .{0,55}remains modest)\b/i.test(text);
      if(taken.length&&!specific)continue;
      gaps.push({text,quote:text,page:s.page,role,check:'source',score:Math.min(score,5)+Number(intro)*2+Number(explicit)*4+Number(specific)*6});
    }
    function take(list,dest){
      const best=list.sort((a,b)=>b.score-a.score)[0];
      if(!best)return;
      const {score,...item}=best;
      const key=compact(item.quote);
      const existing=background.find(n=>compact(n.quote)===key);
      if(existing)background.splice(background.indexOf(existing),1);
      const index=dest.findIndex(n=>compact(n.quote)===key);
      if(index>=0)dest.unshift(...dest.splice(index,1));
      else dest.unshift(item);
    }
    take(candidates,aims);
    // Prefer a paper-level aim over an implementation detail later on.
    const lead=contributions.filter(s=>/^abstract$/i.test(s.section)&&!barred.test(s.text)&&!imprint.test(s.text));
    const comparison=lead.find(s=>/^(?:in (?:this|the present) (?:work|paper|study),? )?we (?:review and compare|systematically compare|benchmark)\b/i.test(s.text));
    if(comparison&&!aims.some(n=>n.quote===comparison.text))
      aims.unshift({text:comparison.text,quote:comparison.text,page:comparison.page,role:'aim',check:'source'});
    const goal=lead.find(s=>/^we aim to\b/i.test(s.text));
    if(goal){
      const extra=lead[lead.indexOf(goal)+1];
      if(extra&&/^we also (?:wish|seek|aim|intend) to\b/i.test(extra.text)&&!aims.some(n=>n.quote===extra.text))
        aims.push({text:extra.text,quote:extra.text,page:extra.page,role:'aim',check:'source'});
    }
    const namedMethod=String(title||'').match(/^(.{2,50}): (?:an? )?.{0,40}(?:way|approach|method|strategy|technique) (?:to|for) /i);
    if(namedMethod&&(!aims.length||aims[0].page>1)){
      const idea=lead.find(s=>/^(?:the|our) (?:key|main|central|basic) idea is to /i.test(s.text)&&overlap(s.text,words)>0);
      if(idea&&rows.some(r=>r.page===idea.page&&compact(r.text).includes(compact(namedMethod[1])))){
        if(aims[0])aims[0].role='secondaryAim';
        aims.unshift({text:idea.text,quote:idea.text,page:idea.page,role:'approach',check:'source'});
      }
    }
    // In data papers an additional comparison is often the only infinitive.
    // Keep it subordinate to the description of the dataset actually collected.
    if(/\b(?:dataset|data resource|database)\b/i.test(title)){
      const abstract=contributions.filter(s=>/^abstract$/i.test(s.section)&&!barred.test(s.text));
      const purpose=abstract.find(s=>/^(?:this|our|the) .{0,60}(?:data resource|dataset|database)\b.{0,200}\b(?:aimed at|designed to|intended to)\b/i.test(s.text));
      const additional=aims[0]&&/\bwe (?:also|additionally|further)\b/i.test(aims[0].quote);
      const item=purpose||additional&&abstract.find(s=>/^(?:for this,? |to this end,? )?we (?:sampled|collected|generated|assembled|compiled)\b/i.test(s.text)&&overlap(s.text,words)>=2);
      if(additional)aims[0].role='secondaryAim';
      if(item&&!aims.some(a=>a.quote===item.text))aims.unshift({text:item.text,quote:item.text,page:item.page,role:'scope',check:'source'});
    }
    if(!aims.length){
      const scope=editorialScope(rows,passages);
      if(scope)aims.push({text:scope.text,quote:scope.text,page:scope.page,role:'editorialScope',check:'source'});
    }
    if(gaps.length)take(gaps,background);
    else if(!taken.length)take(rationales,background);
    if(commentary)for(const a of aims){
      a.role='commentaryAim';
      a.text=a.text.replace(/(\p{Ll})-(?=habilitation\b|view\b|ing\b)/gu,'$1');
    }
    if(aims.length)base.findings=(base.findings||[]).filter(n=>!aims.some(a=>a.quote===n.quote));
    return base;
  }
  const api={refine,barrier,negativeResult};
  if(typeof module==='object'&&module.exports)module.exports=api;else globalThis.ResearchIntent=api;
})();
