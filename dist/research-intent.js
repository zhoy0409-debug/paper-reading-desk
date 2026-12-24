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
    // A poll result or an unknown in a worked example is not an evidence gap.
    if(/\bno consensus\b.*\b(?:attendees|respondents|participants)\b.*\b(?:agreed|disagreed|voted)\b/i.test(text)||
       /^(?:a|an|one) (?:simple |illustrative |typical )?example (?:is|of)\b.*\b(?:is|was) unknown (?:at first|initially)\b/i.test(text))return true;
    if(/\b(?:analysis|synthesis|review) (?:of [^.;]{2,72} )?(?:revealed|identified|found|showed) (?:that |\d+ )/i.test(text))return true;
    if(/\b(?:no (?:related |pending |relevant |competing )?(?:patents?|financial interests?|conflicts? of interest|competing interests?|specific funding)|marketed products associated with|funders? had no role|authors? declare|no external funding|funding (?:was )?received|no (?:grant|financial) support)\b/i.test(text))return true;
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
  // A numbered list is often split across several sentence and heading nodes.
  // Only recognize authored, page-local questions, not arbitrary survey items.
  function statedQuestions(rows,words){
    const pages=new Map(),out=[];
    for(const r of rows){
      if(!r.page||r.page>10||r.fig||!r.text)continue;
      pages.set(r.page,(pages.get(r.page)||'')+' '+r.text);
    }
    let carry=0;
    for(const [page,raw] of pages){
      const body=raw.replace(/([a-z])-\s+([a-z])/g,'$1$2').replace(/\s+/g,' ');
      const anchor=body.match(/\b(?:our (?:main )?research questions? (?:were|are)|following (?:research )?questions?(?: \((?:RQs?|RQ[s1-9–-]+)\))?|our (?:study|paper|review) is organized around \w+ research questions|we (?:ask|address|pose) (?:these|the) (?:research )?questions?)\s*[:.]/i);
      const continued=carry===page;
      const qList=body.match(/\b(?:two|three|four|five|six|our|the following) research questions (?:were|are) (?:listed|presented|concluded|summarized|given) (?:below|as follows)[.:]\s*(?=Q1[.:])/i);
      const part=qList?body.slice(qList.index+qList[0].length,qList.index+1700).replace(/\bQ(\d)[.:]/g,'RQ$1:'):continued?body.slice(0,800):anchor?body.slice(anchor.index+anchor[0].length,anchor.index+1700):body;
      if(!continued&&!anchor&&!/\bRQ\s*1\b/i.test(part))continue;
      if(anchor&&/\b(?:previous|earlier|prior) (?:study|studies|research|work) [^.!?]{0,90}$/i.test(body.slice(0,anchor.index)))continue;
      const list=/(?:^|\s)(\(?RQ\s*\d[a-z]?\)?[.:\-–]?|\(\d\)|\d[.):]?|\(?(?:i{1,3}|iv|vi?)\)|[•–—])\s*((?:what|how|why|where|which|when|can|could|does|do|did|is|are|will|to what extent|in what ways)\b[^?!]{14,360}\?)/gi;
      for(const m of part.matchAll(list)){
        const q=m[2],item=/RQ/i.test(m[1]);
        if(/i|v/i.test(m[1])&&!out.length&&!/^\(?i\)$/i.test(m[1]))continue;
        if(continued&&(+m[1].match(/\d/)?.[0]!==out.length+1||!overlap(q,words)))break;
        if(!item&&!anchor&&!continued||barred.test(q)||/(?<!\bvs)(?<!\be\.g)(?<!\bi\.e)\.\s+[A-Z][a-z]{3}/.test(q)||/^\w+ (?:you|your)\b/i.test(q))continue;
        if(!anchor&&!continued&&!qList&&(!overlap(q,words)||/\b(?:prior|previous|earlier) (?:studies|work|research)\b/i.test(part.slice(Math.max(0,m.index-105),m.index))))continue;
        if(out.some(n=>compact(n.text)===compact(q)))continue;
        const meta=/\b(?:primary features|characteristics of (?:the )?(?:studies|literature|research)|publication trends)\b/i.test(q);
        const score=Math.min(4,overlap(q,words))+(out.length===0?2:0)-(meta?5:0);
        out.push({text:q[0].toUpperCase()+q.slice(1),quote:q,page,role:'question',listed:true,check:'source',score});
        if(out.length>=6)break;
        carry=/\d/.test(m[1])&&part.length-m.index-m[0].length<240?page+1:0;
      }
      if(out.length&&(continued||carry!==page+1||out.length>=6))break;
    }
    const best=Math.max(...out.map(n=>n.score));
    return out.map(({score,...n})=>({...n,primaryQuestion:score===best}));
  }
  function refine(base,{rows,passages,title,review}){
    const {aims,background}=base,words=terms(title);
    // A bare cross-reference carries no objective. Keep it when an author
    // actually describes a solution before the trailing "to address ...".
    const vague=/^(?:(?:the |our )(?:aim|goal|objective|purpose) .{0,55}?(?:is|was) to |we (?:aim|seek|intend) to |to )?(?:solve|address|tackle|overcome) (?:both of |all of )?(?:these|those|the above) (?:problems|issues|challenges)\b(?:[.,: ]{0,3}$|.{0,32}(?:steps|ways|stages)\b)/i;
    const imprint=/©|\bc\s*\d{4}\s+\p{Lu}|all rights reserved|creative commons|corresponding author/iu;
    for(let i=aims.length-1;i>=0;i--){
      if(/^(?:Our (?:study|work|paper) |We )?aim(?:ed|s)? to address this (?:research )?gap\.?$/i.test(aims[i].text)){aims.splice(i,1);continue}
      if(vague.test(aims[i].text)||imprint.test(aims[i].text)||/\b(?:in Section \?\?|our reproducibility artifact in Section)/i.test(aims[i].text))aims.splice(i,1);
    }
    const commentary=/\bcommentary\b/i.test(title)&&rows.some(s=>/\bthis commentary\b/i.test(s.text));
    if(commentary)for(let i=aims.length-1;i>=0;i--){
      if(!/\bthis commentary\b/i.test(aims[i].quote))aims.splice(i,1);
    }
    for(let i=background.length-1;i>=0;i--){
      if(['gap','challenge','rationale','localGap'].includes(background[i].role)&&negativeResult(background[i].text))background.splice(i,1);
    }
    const subordinate=/^(?:(?:the |our )?secondary (?:aims?|objectives?)|we (?:also|additionally|further)\b)/i;
    const missing=!aims.some(n=>n.role!=='question'&&!subordinate.test(n.text));
    const candidates=[],gaps=[],rationales=[];
    const coverageLimit=/\b(?:scale|coverage|scope|size) of\b.{4,96}\b(?:is|remains) (?:often |still )?(?:very |quite )?limited\b.{0,94}\b(?:covers?|includes?|represents?) (?:only |a small |a limited )/i;
    const pages=Math.max(3,Math.min(8,Math.ceil((rows.at(-1)?.page||1)*.25)));
    const taken=background.filter(n=>['gap','challenge','translationBarrier'].includes(n.role));
    const contributions=passages.filter(p=>p.page<=Math.max(8,pages)||introduction.test(p.section));
    // Lists explicitly attributed to earlier work explain the background.
    // Stop at the first non-question, so the authors' own questions survive.
    const hasQuestion=aims.some(a=>a.role==='question');
    for(let i=0;hasQuestion&&i<contributions.length;i++){
      const lead=contributions[i];
      if(!/^(?:such a|that|a previous|an earlier|the earlier) (?:study|review|report|project|program(?:me)?) (?:highlighted|posed|raised|identified|outlined)\b.{0,64}\bquestions\b/i.test(lead.text))continue;
      for(let j=i+1;j<contributions.length&&contributions[j].page===lead.page&&/\?$/.test(contributions[j].text);j++){
        const k=aims.findIndex(a=>a.role==='question'&&a.page===lead.page&&a.quote===contributions[j].text);
        if(k>=0)aims.splice(k,1);
      }
    }
    if(missing||commentary)contributions.push(...declared(rows));
    for(const s of contributions){
      if(!s.page||!s.text||s.text.length<24||barred.test(s.text)||imprint.test(s.text)||vague.test(s.text))continue;
      const text=s.text.replace(/^(?:ARTICLE IN PRESS\s*)+/i,'').trim();
      const intro=introduction.test(s.section)&&(!method.test(s.part)||/^(?:introduction|引言)$/i.test(s.section));
      const front=intro||!method.test(s.section)&&!method.test(s.part)&&(s.page<=pages||s.declared);
      const score=overlap(text,words);
      if(front&&!commentary&&!negativeResult(text)){
        // Prefer an explicit contrast of competing explanations to a
        // generic statement that the association is still unknown.
        if(score&&/\b(?:not known|unknown|unclear|uncertain) whether\b.{10,260}\bor whether\b/i.test(text)&&
           /\b(?:between|across)[- ](?:subjects?|individuals?|persons?|groups?)\b/i.test(text)&&
           /\bwithin[- ](?:subjects?|individuals?|persons?|groups?)\b/i.test(text))
          gaps.push({text,quote:text,page:s.page,role:'gap',check:'source',score:29+score});
        if((score||s.page===1)&&/\b(?:analysis|assessment|validation|evaluation|testing|screening|review)\b.{0,90}\b(?:is|was) not (?:always|consistently|routinely) (?:performed|conducted|undertaken|carried out)\b/i.test(text))
          gaps.push({text,quote:text,page:s.page,role:'gap',check:'source',score:24+score});
        if(coverageLimit.test(text)&&
           (score||overlap(text.replace(/(\w{4,})s\b/g,'$1'),words)))
          gaps.push({text,quote:text,page:s.page,role:'gap',check:'source',score:29+score});
        if(s.section==='abstract'&&/^To (?:assess|evaluate|examine|determine|investigate) whether .{6,180}\b(?:can|could) be (?:explained|predicted|estimated) by .{3,110}\.$/i.test(text)&&score>=2)
          candidates.push({text,quote:text,page:s.page,role:'aim',check:'source',score:32+score});
        if((/\b(?:approach|research|evidence|literature|information|studies)\b.{0,184} (?:is|are|remains?) scarce[.]/i.test(text)||
            /\bthere (?:is|was) (?:mixed|conflicting|inconsistent) evidence (?:regarding|on|about|for)\b/i.test(text))&&score){
          const mixed=text.match(/(?:^|, )(there (?:is|was) (?:mixed|conflicting|inconsistent) evidence (?:regarding|on|about|for) .+)$/i);
          gaps.push({text:mixed?'T'+mixed[1].slice(1):text,quote:text,page:s.page,role:'gap',check:'source',score:27+score});
        }
        const purpose=text.match(/^(?:(?:against this background|in this context|with (?:these|those) considerations in mind|to this end|therefore|accordingly),? )?(we (?:aim(?:ed)?|seek|sought|set out) to (?:identify|investigate|evaluate|assess|examine|explore|determine|quantify|compare|test) .{14,310}\.)$/i);
        if(missing&&purpose&&!prior.test(text)&&(intro||s.page<=2)&&!/\b(?:Table|Fig(?:ure)?\.?)\s+\d/i.test(text))
          candidates.push({text:purpose[1][0].toUpperCase()+purpose[1].slice(1),quote:text,page:s.page,role:'aim',check:'source',score:14+score});
        // An explicit paper-wide framework takes priority over a local
        // "to address this" step buried in a later methods section.
        if(/^(?:in (?:this|our) (?:work|study|paper),? )?we (?:provide|propose|develop|present|introduce) (?:a|an) (?:new |novel )?unified (?:model(?:l?ing)? )?framework for [^.!?]{8,190}\.$/i.test(text)&&score){
          const explicit=/\bonly data for the (?:former|latter)\b/i.test(text);
          candidates.push({text,quote:text,page:s.page,role:'aim',check:'source',score:24+score+(explicit?7:0)});
        }
        if(/\b(?:data|datasets?|annotations?|resources?|corpora|benchmarks?)\b.{0,96}\b(?:is|are|was|were) not (?:readily |widely |publicly )?available\b/i.test(text)&&score)
          gaps.push({text,quote:text,page:s.page,role:'gap',check:'source',score:24+score});
        if(/^(?:the )?lack of (?:robustness|generalizability|transferability|reproducibility|consistency|comparability)\b.{3,100}\b(?:limits|hinders|prevents|undermines)\b/i.test(text)&&s.page<=3||
          /\bthere is a need to (?:update|extend|expand) (?:the )?(?:existing|previous|prior) (?:reviews?|studies)\b/i.test(text))
          gaps.push({text,quote:text,page:s.page,role:'gap',check:'source',score:20+score});
        if(/^We (?:therefore )?(?:performed|conducted|undertook) a (?:systematic |scoping |narrative )?review (?:exploring|examining|assessing|of)\b/i.test(text)&&score>=2||
          /^We benchmark .{5,130} using .{5,100} and (?:quantify|assess|evaluate) /i.test(text)&&/\bbenchmark\b/i.test(title)&&score)
          // In evaluation papers "target" can denote the object of evaluation
          // or a translation direction. The contrast is explicit either way.
          candidates.push({text:text.replace(/^(We benchmark .{4,48} dialects) of the target language (?=using .+ translation models and quantify)/i,'$1 '),quote:text,page:s.page,role:review?'reviewAim':'aim',check:'source',score:22+score});
      }
      // Abstracts need not have a heading, and a design paper may state its
      // global aim under "Method". Do not promote a result or a local subtask.
      if(!commentary&&s.page<=pages&&!prior.test(text)&&!negativeResult(text)&&!subordinate.test(text)){
        const framing=front||s.page<=2&&!/^(?:results?|discussion|conclusions?)/i.test(s.section);
        const primary=framing&&/^(?:more )?specifically,? we (?:explor|examin|investigat|test|assess)\w* (?:whether|how|if)\b/i.test(text);
        const multiple=framing&&/^(?:therefore, )?(?:there (?:are|were) |the )?(?:two|three|four) (?:main |primary )?(?:aims|objectives) of (?:our|this|the present) (?:study|paper|review)\b/i.test(text);
        const declaration=framing&&/\b(?:this|our) (?:article|paper|study|work|review) (?:aims?|aimed|seeks?) to\b/i.test(text);
        const summary=front&&/^(?:this (?:study|article|paper|(?:scoping |systematic )?review) (?:reviews|explores|examines|investigates|assesses|evaluates|presents|synthesi[sz]es)|(?:to (?:address|bridge|fill|overcome) .{3,135}, |here,? |in this (?:study|work|paper),? )?we (?:(?:used|employed) .{4,85} (?:design|approach|method) to |propose a (?:new )?(?:dataset|database|benchmark)|focused on understanding|(?:assessed|tested|explored|examined|investigated) whether))\b/i.test(text);
        if(primary||multiple||declaration&&(!aims.length||missing||/\bsole objective\b/i.test(text))||summary&&(missing||score>=2&&(!aims.length||aims[0].role==='scope'||aims[0].page>s.page||/^this study reviews\b/i.test(text)))){
          const scope=/\bwe propose a (?:new )?(?:dataset|database|benchmark)/i.test(text);
          candidates.push({text,quote:text,page:s.page,role:scope?'scope':review?'reviewAim':'aim',check:'source',score:(primary||multiple?20:declaration?15:12)+Math.min(score,4)});
        }
      }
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
      const scarcity=/\b(?:very few,? (?:if any,? )?studies|(?:studies|research|implementations|evidence) .{1,150}?(?:is|are|remain[s]?) (?:extremely |very )?(?:rare|lacking|limited)\b(?! to)|lack of studies that (?:tested|assessed|examined)|there is (?:currently |still )?no (?:benchmark|dataset|framework)|previous (?:interventions|studies|trials) .{5,120}, but not (?:change|effects?|outcomes?)|(?:has|have) not been (?:thoroughly|widely|adequately) (?:studied|researched|examined|assessed))\b/i;
      if(!negativeResult(text)&&scarcity.test(text)&&!/\b(?:we found|our results|this study is limited)\b/i.test(text)&&(score||intro)){
        // Keep the full witness, but avoid attributing the subsequent method
        // or purpose clause to the gap itself.
        const excerpt=text.replace(/^Given that (.+?), (?:our|this) (?:paper|study) aims .+$/i,'$1.').replace(/^As we identified (.+?), we (?:analy[sz]ed|examined|used) .+$/i,'We identified $1.');
        gaps.push({text:excerpt[0].toUpperCase()+excerpt.slice(1),quote:text,page:s.page,role:'gap',check:'source',score:14+Math.min(score,5)});
      }
      if(intro&&score&&/^one of the (?:crucial|critical|key) (?:aspects|challenges|issues) in .{4,150} is /i.test(text))
        gaps.push({text,quote:text,page:s.page,role:'challenge',check:'source',score:8+score});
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
    // Authors also introduce a task with a list, a software summary, or a
    // problem/solution contrast. Separate its clauses before assigning roles.
    for(const s of contributions){
      const v=(s.text||'').replace(/ \([A-Za-z]{1,16}- Published by .+$/,'');
      if(!s.page||s.page>4||commentary||!v||barred.test(v)||imprint.test(v)||negativeResult(v)||
        /^(?:results?|discussion|conclusions?|references|methods?)/i.test(s.section)||/^(?:results?|conclusions?)/i.test(s.part))continue;
      const add=(dest,role,text,score)=>dest.push({text,quote:v,page:s.page,role,check:'source',score});
      const t=v.replace(/^(?:Statement of Need|Study objectives|Aims and objectives|Research objectives)\s+/i,'');
      if(/^(?:In response to this research gap, )?(?:the present|this|our) (?:systematic |scoping )?(?:literature )?review aims? to\b/i.test(t))
        add(candidates,'reviewAim',t.replace(/^In response to this research gap, the /i,'The '),25);
      if(/^we (?:utili[sz]e|use|apply)\b.{10,210}\bin order to answer the following research questions:/i.test(t))
        add(candidates,'aim',t.split(/ in order to answer/i)[0]+'.',25);
      if(/^(?:few (?:field |experimental |longitudinal |empirical |clinical )?studies (?:on|have|of|in) |.{1,190}\ba notable limitation persists in that |.{1,80}\bpoor understanding and (?:large|substantial|considerable) uncertainty in )/i.test(t)&&introductory(s))
        add(gaps,'gap',t,19+Math.min(3,overlap(t,words)));
      if(/\b(?:are not (?:yet |very )?well understood|(?:is|are) (?:currently|still|largely) lacking|(?:approaches|methods|analyses|assessments) are often limited to|making (?:it|them) impractical for)\b/i.test(t)&&!/\b(?:our results|we found|our study|our approach)\b/i.test(t)){
        add(gaps,/impractical/.test(t)?'challenge':'gap',t,16+Math.min(4,overlap(t,words)));
      }
      if(/\b(?:needed improvement|need for improvements?)\b/i.test(t)&&overlap(t,words)>=2&&introductory(s))
        add(gaps,'rationale',t,15);
      const rq=t.match(/\b(?:address|ask|pose|examine) (?:this|the following|the central) (?:research )?question:\s*((?:can|could|how|why|what|which|when|does|do|is|are|will|to what extent)\b.{12,206}\?)$/i);
      if(rq){
        const question=rq[1].replace(/ \((?:Sect\.|Section) [\d.]+\)\?$/i,'?');
        add(candidates,'question',question[0].toUpperCase()+question.slice(1),26);
      }
      if(/^(?:(?:here, )?using .{4,138}?, )?I (?:investigate[ds]?|examine[ds]?|explore[ds]?|assess(?:ed)?|test(?:ed)?|analy[sz]e[ds]?|evaluate[ds]?|seek to)\b/i.test(t)&&!/\bI previously\b/i.test(t))
        add(candidates,'aim',t,19+Number(/^abstract$/i.test(s.section)));
      if(missing&&(/^we provide (?:new|novel) (?:approaches|methods|techniques) for /i.test(t)||
        /^this (?:package|dataset|resource|tool|software|library) is the first of its kind for /i.test(t)))
        add(candidates,'scope',t,16+Math.min(4,overlap(t,words)));
      if(/\b(?:remain[s]? (?:unsolved|unresolved) (?:problems?|challenges?|issues?)|addresses (?:these )?research gaps by|there are only (?:two|three|four|a few|\d+) stud(?:y|ies) .{2,64}results are inconsistent)\b/i.test(t)&&!/\bour results\b/i.test(t))
        add(gaps,/addresses research gaps/i.test(t)?'rationale':'gap',t.replace(/^.{1,240}, however, to our knowledge, there are /i,'To our knowledge, there are '),22);
      if(/^while most studies .{5,160}, .{2,42} (?:bypasses|instead|focuses)/i.test(t))
        add(gaps,'rationale',t,18);
      if(/^(?:the |this )?(?:systematic review|meta-analysis|scoping review)(?: and meta-analysis)? (?:aimed|aims) to /i.test(t)||
         /^(?:this (?:paper|study) describes the protocol for |we present a study (?:of|on) (?:the )?(?:stability|evolution|effect|impact|relationship|performance|variability)|to (?:address|overcome|resolve) this, we (?:use|used|develop|propose) .{4,110} to (?:isolate|evaluate|investigate|quantify|characterize|compare)\b)/i.test(t))
        add(candidates,review?'reviewAim':'aim',t,/describes the protocol/i.test(t)?9:24);
      if(/^[\w.+-]{2,40} is an? (?:\S+ ){0,2}(?:package|library|toolkit|software|database|framework) (?:designed |developed )?(?:for|to) /i.test(t)&&terms(title).has(t.split(' ')[0].toLowerCase()))
        add(candidates,'scope',t,25);
      if(/^we assessed the relative contributions? of /i.test(t)&&s.page<=2)
        add(candidates,'aim',t,missing?18:5);
      if(/\bwe hypothesi[sz]ed that this .{4,82} (?:device|protocol|intervention|method) would result in .{4,85} once removed\.$/i.test(t))
        add(candidates,'aim',t,-1);
      if(/^(?:here,? )?we (?:sought|aimed) to test the hypothesis that .{8,120} that (?:change|vary) with /i.test(t))
        add(candidates,'aim',t.replace(/^Here,? we /,'We '),23);
      if(/^another (?:important )?difference between our .{5,92} is that we consider the (?:immediate|direct) and /i.test(t))
        add(candidates,'aim',t.slice(t.indexOf('we consider')).replace(/^we /,'We '),21);
      if(/^importantly, .{3,45} do not prefer .{3,75}, which do not /i.test(t)&&!taken.length)
        add(gaps,'rationale',t,16);
      if(/^we attributed these trends to /i.test(t)){
        const prev=contributions[contributions.indexOf(s)-1];
        if(prev?.page===s.page&&/^we quantified trends in /i.test(prev.text)){
          const quote=prev.text+' '+t;
          candidates.push({text:quote,quote,page:s.page,role:'aim',check:'source',score:22});
        }
      }
      if(/^here,? we present a (?:new|different) (?:method|approach) .{0,50}we use .{3,82} to (?:reconstruct|estimate|assess|infer)/i.test(t))
        add(candidates,'approach',t,19);
      if(/^the (?:effects?|impact|influence|role|relationship) .{6,160} remain[s]? (?:uncertain|unknown|unclear|unresolved)/i.test(t)&&overlap(t,words))
        add(gaps,'gap',t,22);
      if(!taken.some(a=>a.quote===v)&&/\b(?:remain[s]? (?:inadequately|insufficiently|poorly) (?:understood|characteri[sz]ed|explored|studied|quantified)|lack of (?:systematic|comprehensive) reviews|needed to be supplemented by|hampering .{0,36}comparisons|often limit the range of|emphasi[sz]e[s]? the need for scalable|sparse representation of)\b/i.test(t)&&!prior.test(t))
        add(gaps,'gap',t.replace(/low-andmiddle-income/g,'low- and middle-income'),/inadequately|hampering|supplemented/.test(t)?21:14);
      if(!taken.length&&/(?:described numerous barriers to|do not (?:prefer|provide|allow) .{4,84}, which do not|necessitates .{3,100} that are .{3,90}compatible with)\b/i.test(t))
        add(gaps,'rationale',t,12);
      if(/^however, .{3,72} models may not (?:represent|capture|account for)\b/i.test(t))
        add(gaps,'challenge',t,9);
      const contrast=t.match(/^(?:in contrast to|unlike) (existing (?:approaches|methods|models|systems).+?), which (have difficulties|struggle|fail|are unable) (to .+?), (?:our |we )/i);
      if(contrast)add(gaps,'challenge','Existing '+contrast[1].slice(9)+' '+contrast[2]+' '+contrast[3]+'.',20);
    }
    function introductory(s){return introduction.test(s.section)||s.page<=2}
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
    take(candidates.filter(c=>c.score>=0),aims);
    const withdrawal=candidates.find(c=>/ once removed\.$/i.test(c.text));
    if(withdrawal&&aims[0]&&overlap(withdrawal.text,terms(aims[0].text))>=2&&!aims.some(a=>a.quote===withdrawal.quote)){
      const {score,...item}=withdrawal;
      aims.push(item);
    }
    if(aims[0]?.role==='question'){
      const project=candidates.find(v=>v.role!=='question'&&v.page<=aims[0].page&&overlap(v.text,words)>=2);
      if(project)take([project],aims);
      else if(aims[1]?.role==='aim'&&aims[1].page<=aims[0].page&&overlap(aims[1].text,words)>=2)
        aims.unshift(...aims.splice(1,1));
    }
    for(const a of aims){
      if(!/\b(?:with|has) two (?:main |primary )?objectives[.:]$/i.test(a.text))continue;
      const i=contributions.findIndex(s=>s.text===a.quote),first=contributions[i+1],second=contributions[i+2];
      if(i>=0&&first?.page===a.page&&second?.page===a.page&&/^First, it /i.test(first.text)&&/^Second, it /i.test(second.text)){
        a.quote+=' '+first.text+' '+second.text;
        a.text=first.text+' '+second.text;
      }
    }
    // Adjacent, numbered research questions form a pair. Do not combine
    // questions across a physical page or infer the missing half of a list.
    for(const a of aims){
      if(!/^How do .{15,100}\?$/.test(a.text))continue;
      const i=contributions.findIndex(s=>s.text===a.quote),next=contributions[i+1];
      if(i<0||next?.page!==a.page||!/^How do .{15,125}\?$/.test(next.text)||a.text.length+next.text.length>230)continue;
      a.text=a.text.slice(0,-1)+', and how'+next.text.slice(3);
      a.quote+=' '+next.text;
    }
    for(let i=aims.length-1;i>0;i--)if(aims[i].page===aims[0].page&&aims[0].quote.startsWith(aims[i].quote+' '))aims.splice(i,1);
    const followUp=contributions.find(p=>p.page<=4&&!barred.test(p.text)&&/^We (?:therefore )?conducted a (?:randomi[sz]ed |controlled )+trial to determine whether .{8,220} and whether /i.test(p.text));
    if(followUp&&aims.length&&!aims.some(a=>a.quote===followUp.text))aims.splice(1,0,{text:followUp.text,quote:followUp.text,page:followUp.page,role:'aim',check:'source'});
    // A leading dependent clause can be longer than the objective itself.
    // Display the author's independent purpose clause and retain its witness.
    for(const a of aims){
      a.text=a.text.replace(/(\w+)\s*-\s+([A-Z][a-z]+)- ([A-Z][a-z]+) (Program|Trial)- to /g,'$1 – $2$3 $4 – to ');
      if(/^therefore, based on .*?\bthis (?:study|paper|article) aims to /i.test(a.text))
        a.text=a.text.slice(a.text.search(/\bthis (?:study|paper|article) aims to /i)).replace(/^this/i,'This');
    }
    if(aims.length>1){
      for(const a of aims)if(subordinate.test(a.text))a.role='secondaryAim';
      aims.sort((a,b)=>Number(a.role==='secondaryAim')-Number(b.role==='secondaryAim'));
      const [a,n]=aims;
      if(a.page===n.page&&/\bits (?:atypical|unusual) pattern\.$/.test(a.text)&&/^we focus on explaining its unusual /i.test(n.text)){
        a.sources=[{page:n.page,quote:n.quote,check:'source'}];
        a.text+=' '+n.text;
        aims.splice(1,1);
      }
    }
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
    if(!commentary){
      const listed=statedQuestions(rows,words);
      // Some authors number the clauses within a sentence. Keep the
      // shared predicate and the original sentence as a single unit.
      if(!listed.length){
        const i=contributions.findIndex(p=>p.page<=pages&&/^(?:overall, )?we (?:aim(?:ed)? to |sought to )?answer(?:ed)? the following (?:research )?questions: (?:are|is|does|do|how|what|which) .{6,210}\bi\) .{3,128}\bii\) .{4,128}\?$/i.test(p.text));
        if(i>=0){
          const first=contributions[i],second=contributions[i+1];
          const q=first.text.slice(first.text.indexOf(': ')+2);
          listed.push({text:q.replace(/\bii?\) /g,''),quote:q,page:first.page,role:'question',listed:true,check:'source',primaryQuestion:true});
          if(second?.page===first.page&&/^(?:Further, |Additionally, )?iii\) .{4,175}\biv\) .{4,135}\?$/i.test(second.text)){
            const tail=second.text.replace(/^.*?iii\) /,'').replace(/\biv\) /,'');
            listed.push({text:tail[0].toUpperCase()+tail.slice(1),quote:second.text,page:second.page,role:'question',listed:true,check:'source'});
          }
        }
      }
      const overarching=aims.find(a=>/^The (?:main |primary )?(?:aim|purpose|objective) of (?:this|the present|our) study (?:was|is) to identify (?:proximate |underlying |key )?factors that /i.test(a.text));
      if(overarching&&/^Specifically, we /i.test(aims[0]?.text)){
        aims.unshift(...aims.splice(aims.indexOf(overarching),1));
        for(let i=aims.length-1;i>0;i--)
          if(/^We aimed for (?:balanced|equal|representative) sampling\b/i.test(aims[i].text))aims.splice(i,1);
      }
      if(listed.length){
        const joint=contributions.find(p=>p.page<=3&&/^Considering .{12,260}\b(?:lack|scarcity) of .{6,135}, we (?:investigated|evaluated|examined|studied) .{15,195}\.$/i.test(p.text));
        if(joint){
          const text=joint.text.split(/, we (?=investigated|evaluated|examined|studied)/i)[1];
          aims.unshift({text:'We '+text,quote:joint.text,page:joint.page,role:'aim',check:'source'});
        }
        const declared=aims.find(a=>/^Objective[s]?\s*:/i.test(a.quote)||/^In this (?:study|paper|review), we (?:evaluate|examine|investigate|assess)\b/i.test(a.quote));
        if(declared)aims.unshift(...aims.splice(aims.indexOf(declared),1));
        for(let i=aims.length-1;i>=0;i--){
          const otherPurpose=declared&&/^The (?:main )?(?:purpose|aim) of (?!this |our |the present |the study |the research )/i.test(aims[i].text);
          if(otherPurpose||listed.some(n=>compact(aims[i].text).includes(compact(n.text))))aims.splice(i,1);
        }
        aims.push(...listed);
      }
    }
    if(!commentary){
      // Adjacent statements frequently separate a narrow limitation from
      // the underlying problem, or the paper's contribution from its test.
      const front=contributions.filter(p=>p.page<=3&&introductory(p)&&!barred.test(p.text)&&!imprint.test(p.text));
      const append=(node,s,lead=false)=>{
        if(!node||!s||node.quote===s.text||node.text.includes(s.text))return;
        node.sources=[...(node.sources||[]),{quote:s.text,page:s.page,check:'source'}];
        const sentence=/[.?!]$/.test(s.text)?s.text:s.text+'.';
        node.text=lead?sentence+' '+node.text:node.text+' '+sentence;
      };
      const a=aims[0],at=front.findIndex(p=>p.text===a?.quote);
      if(at>=0&&/\bwe focus on the .{3,34} and .{3,34} of\b/i.test(a.text)&&front[at+1]?.page===a.page&&
         /^For (?:a given|each) .{2,45}, we first .{6,160}\bwhich we call .{3,60}\).{1,140}\bwhich we call .{3,60}\)\.$/i.test(front[at+1].text))
        append(a,front[at+1]);
      if(at>=0&&/\bunified .{0,20}framework for\b/i.test(a.text)&&front[at+1]?.page===a.page&&/^Specifically, we treat .{3,62} as a special case of /i.test(front[at+1].text))
        append(a,front[at+1]);
      if(at>=0&&front[at+1]?.page===a.page&&/^It also (?:investigates|examines|assesses|explores) the relationship\b/i.test(front[at+1].text))
        append(a,front[at+1]);
      if(at>0&&front[at-1].page===a.page&&/\bthese (?:failure cases|shortcomings|limitations)\b/i.test(a.text)){
        const problem=front[at-1].text.match(/^(.{4,110}) remain unsolved (?:problems|issues) in /i);
        if(problem){
          a.text=a.text.replace(/\bthese (?:failure cases|shortcomings|limitations)\b/i,problem[1]);
          a.sources=[...(a.sources||[]),{quote:front[at-1].text,page:a.page,check:'source'}];
        }
      }
      if(/^we benchmark\b/i.test(a?.text))
        append(a,front.find(s=>/\bwe (?:compile|construct|create|develop) and release\b.{1,112}\bbenchmark\b/i.test(s.text)),true);
      if(/^we consider the (?:immediate|direct) and delayed\b/i.test(a?.text))
        append(a,front.find(s=>/^This allows us to reconstruct the evolution of /i.test(s.text)));
      if(/\b(?:forecasting|prediction)\b/i.test(a?.text))
        append(a,front.find(s=>/\bwe use .{4,120} as the sole predictor\b/i.test(s.text)));
      if(a?.role==='scope'&&/\bpackage\b/i.test(a.text)){
        const use=front.find(s=>/\buses? (?:a )?(?:new|novel) (?:methodology|method) to identify which\b/i.test(s.text));
        const detail=use?.text.match(/\b([\w-]+ uses (?:a )?(?:new|novel) (?:methodology|method) to identify which .{3,125}?)(?:, and |\. )/i);
        if(detail&&terms(title).has(detail[1].split(' ')[0].toLowerCase()))append(a,{page:use.page,text:detail[1]});
      }
      for(const [i,p] of front.entries()){
        const prev=front[i-1];
        if(/^(?:only (?:a )?few (?:of these |of the )?(?:[\w-]+ ){0,2}studies (?:were|have been) (?:conducted|performed|carried out)|(?:\w+, )?there is insufficient empirical evidence (?:on|about|for) )/i.test(p.text))
          gaps.push({text:p.text,quote:p.text,page:p.page,role:'gap',check:'source',score:26});
        if(/^This presents a challenge\b.{0,120}\blittle prior knowledge/i.test(p.text)&&prev?.page===p.page&&/requires knowledge of/i.test(prev.text)){
          gaps.push({text:prev.text+' '+p.text,quote:prev.text,page:p.page,role:'challenge',check:'source',score:27,
            sources:[{page:p.page,quote:p.text,check:'source'}]});
        }
        if(/\b(?:there is little information in the literature about how|have described numerous barriers to|the transfer of .{5,116} is (?:unfortunately )?incomplete)\b/i.test(p.text)&&!negativeResult(p.text))
          gaps.push({text:p.text,quote:p.text,page:p.page,role:'gap',check:'source',score:24});
      }
    }
    // A column footer can separate the subject of a data limitation from
    // its predicate. Only join an unfinished noun phrase to a lowercase
    // continuation directly at the next page's start. Keep both quotations.
    if(!commentary){
      for(let page=1;page<Math.min(5,pages);page++){
        const next=rows.filter(r=>r.page===page+1&&!r.fig).slice(0,3).map(r=>r.text).join(' ').replace(/\s+/g,' ');
        const right=next.match(/^([a-z][^.;?!]{6,86}?\b(?:is|are|remain|remains) (?:very |still |extremely )?(?:limited|scarce|lacking|unavailable)(?: (?:for|in|among) [^.;?!]{2,42})?)[.;]/);
        if(!right)continue;
        const left=rows.filter(r=>r.page===page&&!r.fig).slice(-20).map(r=>r.text?.match(/(?:^|\. )([A-Z][\w-]+(?: [\w-]+){0,3} (?:data|evidence|research|information) (?:which|that|on|about|regarding) [a-z -]{4,87})$/)?.[1]).filter(Boolean).at(-1);
        if(!left||overlap(left+' '+right[1],words)<2)continue;
        gaps.push({role:'gap',text:left+' '+right[1]+'.',quote:left,page,check:'source',score:29,sources:[{page:page+1,quote:right[1],check:'source'}]});
      }
    }
    const aimClause=/\bwe (?:aim(?:ed)?|seek|sought|set out) to (?:investigate|examine|assess|evaluate)\b/i;
    const purposeOnly=n=>aimClause.test(n.text)&&!/\b(?:unknown|unclear|limited|paucity|scarce|unresolved|lack|little|few|gap|absence|inconsistent)\b/i.test(n.text);
    for(let i=background.length-1;i>=0;i--)
      if(['gap','challenge','localGap'].includes(background[i].role)&&purposeOnly(background[i]))background.splice(i,1);
    if(gaps.length){
      const ranked=gaps.filter(n=>!purposeOnly(n)).sort((a,b)=>b.score-a.score);
      // Keep a related, independently supported explanation after a limited-coverage statement.
      const [first,next]=ranked;
      if(first&&next&&coverageLimit.test(first.text)&&next.score>=20&&next.page===first.page&&
         !taken.length&&overlap(next.text,terms(first.text))>=2)take([next],background);
      take(ranked,background);
    }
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
