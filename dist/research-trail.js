/* Source passages for the research trail. Bibliographic and figure links keep their own pages. */
(() => {
  'use strict';
  const map=typeof module==='object'&&module.exports?require('./reading-map-data.js'):globalThis.ReadingMapData;
  const intent=typeof module==='object'&&module.exports?require('./research-intent.js'):globalThis.ResearchIntent;
  const priorCue=/\b(?:(?:previous|prior|earlier|recent) (?:studies|work|research|evidence|reports?)|(?:several|some|multiple|other) studies (?:have|in the literature)|previously (?:identified|demonstrated|shown|reported|established)|has been shown|have shown|widely used|first (?:described|reported)|originally (?:developed|identified)|well[- ]established|commonly used)\b|前人|先前|已有研究|既往|早期研究/i;
  const reported=/\b(?:we (?:(?:have|also|then|first|\w+ly) )*(?:show(?:ed|n)?|demonstrate[ds]?|found|find|observed|identified|introduce[ds]?|propose[ds]?|present(?:ed)?|report(?:ed)?|disclose[ds]?|developed|conclude[ds]?)|(?:our|these|the experimental) (?:findings|results|data|analyses) (?:show|suggest|demonstrate|indicate|reveal|imply)(?:ed)?|(?:this|our) (?:study|paper|work) (?:identifies|demonstrates?|demonstrated|shows|introduces|proposes|reports|presents|reveals|provides evidence))\b|本文(?:提出|发展|建立|推导)|我们(?:发现|提出|观察到)|结果(?:表明|显示)/i;
  const intro=/^(?:introduction|background|related work|引言|背景)$/i;
  const future=/\b(?:further|future|additional|more) (?:work|research|studies|investigations?) (?:\w+ ){0,3}(?:needed|required|warranted)|仍需进一步研究/i;
  const openQuestion=text=>map.isGap(text)||future.test(text)||/\b(?:few studies have|no comprehensive (?:assessment|review|analysis|evaluation) of|no (?:globally )?recogni[sz]ed|notable gap in|scarcity of (?:open )?(?:data|evidence)|efforts .{5,180}have (?:hitherto )?failed|(?:still|currently) lack (?:a|the)|lack (?:transparency|reliability))\b/i.test(text);
  // A source link cannot recover a missing mathematical symbol or the subject of a detached sentence.
  const detached=/^(?:it |they |its |this (?:is|was|has|had) |these (?:are|were) |它们?|其(?:可|能|为))/i;
  const legible=s=>!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffd\ue000-\uf8ff]/u.test(s);
  const ownWork=/^(?:here[, ]|(?:in )?(?:this|the present|our) (?:study|work|paper|review)\b|we\b|本研究|本文|我们)/i;
  const ownPrior=/^(?:we (?:have )?(?:previously|formerly) |(?:in )?our (?:previous|earlier|prior) (?:work|reports?|studies)|我们(?:先前|此前|曾经)|在我们此前)/i;
  const evidence=s=>({text:s.text,quote:s.text,page:s.page});
  // Some publishers put the bracketed reference after the full stop. Keep it
  // with its source sentence before deciding which authors did the work.
  function separate(s){
    if(!/\.\s*\[\d/.test(s.text))return [s];
    const parts=[];let from=0;
    for(const m of s.text.matchAll(/\.\s*\[\d+(?:\s*[,–—-]\s*\d+)*\](?=\s+\p{Lu})/gu)){
      const end=m.index+m[0].length;
      parts.push({...s,text:s.text.slice(from,end).trim()});from=end;
    }
    parts.push({...s,text:s.text.slice(from).trim()});
    return parts;
  }
  const journalHeader=/^.{1,80}\b(?:19|20)\d{2};\s*\d+\s*(?:\(\d+\))?\s*:\s*[eE]?\d+\b/;
  function cited(s,book){
    const hits=book?.find(s.quote||s.text,s.page)||[];
    return [...new Map(hits.map(h=>[h.entry.id,h.entry])).values()];
  }
  function isPrior(s){
    if(!legible(s.text)||journalHeader.test(s.text)||openQuestion(s.text)||detached.test(s.text)||map.methodsOrFindings(s))return false;
    if(ownPrior.test(s.text))return true;
    return !ownWork.test(s.text)&&!reported.test(s.text)&&!map.isPurpose(s.text)&&
      !/\b(?:our (?:study|results|findings|work|aim)|(?:this|the present) (?:study|work|paper|review) (?:aims|examines|uses|describes|employs|applies|compares|investigates)|(?:as|than) (?:suggested|reported) by previous studies)\b/i.test(s.text);
  }
  function priorWork(early,book,background){
    const candidates=[];
    for(const s of early){
      if(!isPrior(s))continue;
      const refs=cited(s,book);
      if(!refs.length&&!priorCue.test(s.text))continue;
      const score=(refs.length?4:0)+(intro.test(s.section)?1:0)+(priorCue.test(s.text)?2:0);
      candidates.push({...evidence(s),refs,score});
    }
    const selected=[],seen=new Set();
    for(const item of candidates.sort((a,b)=>b.score-a.score)){
      if(item.refs.length&&item.refs.every(r=>seen.has(r.id)))continue;
      selected.push(item);
      item.refs.forEach(r=>seen.add(r.id));
      if(selected.length===5)break;
    }
    if(!selected.length){
      for(const n of background.filter(n=>n.role==='prior'&&isPrior(n)&&priorCue.test(n.text)))selected.push({...n,refs:cited(n,book)});
    }
    return selected;
  }
  // "We introduce" describes a contribution, not necessarily evidence that it works.
  // Keep the original author sentence (including negation and qualifications).
  const artifact=/\b(?:we (?:(?:also|here|have|further|first|now) )*(?:introduce[ds]?|propose[ds]?|present(?:ed)?|develop(?:ed)?|describe[ds]?|release[ds]?|report the development)|(?:this|our) (?:paper|work|study) (?:describes|introduces|proposes|presents|provides (?:an?|the) (?:new |novel )?(?:tool|method|framework|resource|data ?set)))\b|(?:本文|本研究|我们)(?:提出|发展|建立|推导|开发)/i;
  const resource=/\b(?:(?:this|our|the) (?:[\w-]+ ){0,3}(?:data ?set|data resource|software|toolkit|package) (?:includes|contains|provides|represents|offers)|the resulting (?:[\w-]+ ){0,2}(?:model|tool|system|framework)s? (?:allows?|enables?))\b/i;
  const outcome=/\b(?:(?:(?:results?|findings)(?: (?:of|from) (?:[\w-]+ ){1,7}[\w-]+)?|data|analys[ei]s|experiments?|tests?|studies|models?) (?:also |further )?(?:show(?:ed|s)?|suggest(?:ed|s)?|demonstrate[ds]?|indicate[ds]?|reveal(?:ed|s)?|impl(?:y|ies|ied)|confirm(?:ed|s)?)|(?:was|were) (?:found|observed|detected)|we (?:recovered|present(?:ed)? evidence|did not (?:detect|find|observe|identify))|(?:and|but) (?:we )?(?:found|showed|demonstrated) that|(?:was|were) (?:an? )?(?:independent|significant) predictor)\b|结果(?:显示|表明|提示)|我们(?:发现|观察到)/i;
  // Unlabelled abstracts often change from a description of the design to a
  // plain past-tense measurement. Only consider that pattern after the design.
  const measured=/\b(?:induced|yielded|outperformed|increased|decreased|improved|reduced|achieve[ds]?|retain(?:ed|s)?)\b|(?:was|were) (?:significantly |highly )?(?:accurate|reliable|associated with|higher|lower|greater|smaller|faster|slower)\b|^using .{6,300}\bit has been (?:shown|proven) that\b/i;
  const notCurrent=/\b(?:previously|(?:previous|prior|earlier|recent|other|published|existing) (?:work|studies|study|research|reports?|experiments?|analys[ei]s|findings|results?)|(?:some|many|several|multiple|past) studies|expected (?:results?|outcomes?)|we (?:will|expect|anticipate|predict|hypothesi[sz]ed?|propose that)|plan to|this section|reviewer|the authors should|the manuscript)\b|\bet al\.|既往|此前研究|计划开展|预期结果/i;
  function contribution(passages,book){
    let best=null,rank=0,afterDesign=false;
    for(const s of passages){
      const t=s.text,part=s.part||'';
      const abstract=/^(?:abstract|摘要)$/i.test(s.section);
      const conclusion=/^(?:conclusions?|结论)$/i.test(s.section);
      const results=/^(?:results?(?: and discussion)?|结果)$/i.test(s.section);
      const unmarked=s.page===1&&!s.section;
      const summary=abstract||conclusion||unmarked;
      const introduction=intro.test(s.section);
      if(!summary&&!results&&!introduction&&!(s.page<=3&&/^(?:|body)$/i.test(s.section)))continue;
      if(!summary||/^(?:background|背景)$/i.test(part))afterDesign=false;
      if(!legible(t)||journalHeader.test(t)||detached.test(t)||ownPrior.test(t)||notCurrent.test(t)||/[?？]$/.test(t))continue;
      const method=artifact.test(t)||resource.test(t);
      const design=/\b(?:in (?:this|the present) (?:study|paper|work),? we|we (?:used|conducted|examined|compared|assessed|evaluated|tested|recruited|analy[sz]ed)|(?:was|were|are) (?:investigated|compared|tested)|(?:this|our) study aim(?:s|ed)?)\b/i.test(t);
      const contextual=((abstract||unmarked)&&afterDesign)||results||/^(?:results?|findings|结果)$/i.test(part);
      if((abstract||unmarked)&&(design||method||/^(?:methods?|方法)/i.test(part)))afterDesign=true;
      if(/^(?:methods?|background|introduction|方法|背景)/i.test(part)||
        /^(?:methods?|objectives?|aims?|purpose|background|方法|目的|背景)\s*[:：]/i.test(t)||openQuestion(t))continue;
      if(/\b(?:we (?:aim(?:ed)?|intend(?:ed)?|sought|set out) to|(?:aim|goal|objective|purpose) of (?:this|our|the present) (?:study|work|paper))\b|^(?:本文|本研究)旨在/i.test(t))continue;
      const stated=/^(?:conclusions?|in conclusion,|结论)(?:[:：]|\s+[A-Z])/i.test(t);
      const main=/^(?:our (?:results|findings|study)|collectively|in summary|taken together|overall|本研究|综上)/i.test(t);
      const labelled=/^(?:results?|findings|结果)(?:[:：]|\s+[A-Z])/i.test(t);
      const authors=/\b(?:we|our (?:results|data|study)|this (?:study|paper|work))\b|本研究|我们/i.test(t);
      // In an introduction "these findings" usually belongs to someone else.
      if((!summary&&!results&&!authors)||(introduction&&/^we (?:have )?reported\b/i.test(t)))continue;
      if(introduction&&s.page>3&&!/^(?:here[, ]+)?we (?:demonstrated|showed|found|observed) that\b/i.test(t))continue;
      if(!contextual&&!authors&&/^(?:studies|experiments|research|clinical trials)\b/i.test(t))continue;
      const observed=outcome.test(t);
      const direct=!method&&reported.test(t);
      const effect=contextual&&!method&&!design&&!/\b(?:should|would|could|might|will|expected|to determine|to assess|whether)\b/i.test(t)&&measured.test(t);
      const finding=observed||direct||effect||(!method&&!design&&(stated||labelled));
      if(!finding&&!method)continue;
      // Explicit findings outrank a description of the tool, model or dataset.
      // A summary of the study outranks an isolated detail from the results.
      const score=!finding?(summary?2:1):
        (summary?5:0)+(summary&&main?4:stated?2:labelled?1:0)+(observed?5:direct?4:effect?3:2);
      if(score<=rank||cited(s,book).length)continue;
      best={...evidence(s),kind:finding?'finding':'contribution'};rank=score;
    }
    return best;
  }
  function collect({passages,figures,overview,citations,review}){
    const branch=key=>overview.find(b=>b.key===key)?.children||[];
    const background=branch('background');
    const front=passages.filter(s=>legible(s.text)&&!journalHeader.test(s.text)&&(intro.test(s.section)||s.page<=3&&/^(?:|body|abstract|摘要)$/.test(s.section))).flatMap(separate);
    const genre=overview.find(b=>b.genre)?.genre||(review?'review':'article');
    const aims=branch('aim').filter(a=>a.role!=='question');
    const main=genre==='article'?contribution(passages,citations):aims[0];
    const core=main?{...main,quote:main.quote||main.text}:null;
    const byFigure=[];
    for(const f of figures){
      const quotes=f.authorPassages||[];
      const body=quotes.find(q=>!q.shared&&reported.test(q.text))||quotes.find(q=>!q.shared)||quotes[0];
      const captionText=String(f.caption||'').trim().replace(/^(?:fig(?:ure)?\.?|图)\s*(?:ED|S)?\d+\s*[.:|：]\s*/i,'');
      const caption=map.splitSentences(captionText)[0];
      if(!body&&!caption)continue;
      const passage=body||{text:caption,page:f.captionPage||f.page};
      if(!passage.page)continue;
      byFigure.push({...evidence(passage),parts:passage.parts,shared:passage.shared,figure:f.id,label:f.label,kind:body?'body':'caption'});
    }
    const gaps=background.filter(n=>['gap','challenge','translationBarrier','localGap','futureGap','rationale'].includes(n.role)).map(n=>({...n,refs:cited(n,citations)}));
    const seen=new Set(gaps.map(n=>n.quote||n.text));
    for(const s of front){
      if(gaps.length>=2)break;
      if(!seen.has(s.text)&&openQuestion(s.text)&&!intent.negativeResult(s.text)&&!detached.test(s.text)&&!map.methodsOrFindings(s)&&!map.isPurpose(s.text)&&
         !(future.test(s.text)&&!intro.test(s.section))){
        gaps.push({...evidence(s),refs:cited(s,citations)});seen.add(s.text);
      }
    }
    const questions=branch('aim').filter(a=>a.listed&&a.role==='question');
    return {genre,questions,aims:aims.filter(a=>a.quote!==core?.quote),prior:priorWork(front,citations,background),gaps,core,figures:byFigure};
  }
  const api={collect};
  if(typeof module==='object'&&module.exports)module.exports=api;else globalThis.ResearchTrail=api;
})();
