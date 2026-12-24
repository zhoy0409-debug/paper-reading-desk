/* Source passages for the research trail. Bibliographic and figure links keep their own pages. */
(() => {
  'use strict';
  const map=typeof module==='object'&&module.exports?require('./reading-map-data.js'):globalThis.ReadingMapData;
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
  // Prefer an explicit author statement. Keep the original language and
  // qualification, including null findings, rather than rephrasing a result.
  function contribution(passages,book){
    let best=null,rank=0;
    for(const s of passages){
      const t=s.text;
      const abstract=/^(?:abstract|摘要)$/i.test(s.section);
      const conclusion=/^(?:conclusions?|结论)$/i.test(s.section);
      const unmarked=s.page===1&&!s.section;
      if(!abstract&&!conclusion&&!(s.page<=3&&/^(?:|body|introduction|background|results?)$/i.test(s.section)))continue;
      if(!legible(t)||detached.test(t)||ownPrior.test(t)||openQuestion(t)||/^(?:methods?|background|introduction|方法|背景)/i.test(s.part||''))continue;
      if(/\b(?:previous(?:ly)?|prior studies|earlier work|recent studies|expected outcomes?|we will|we expect|plan to|this section|reviewer|the authors should|the manuscript|et al\.)|既往|计划开展/i.test(t))continue;
      const stated=s.page<=3&&/^(?:conclusions?|结论)(?:[:：]|\s+[A-Z])/i.test(t);
      const main=/^(?:our (?:results|findings|study)|collectively|in summary|taken together|overall|本研究|综上)/i.test(t);
      const observed=/\b(?:were (?:found|observed)|was observed|(?:results?|analyses|data|studies) (?:suggest|showed|revealed|indicate)|(?:we|our study) (?:have )?developed|(?:the|this) dataset represents|the results (?:indicate|imply|show)|we recovered|this paper describes)\b/i.test(t);
      const results=/^(?:results?|findings|结果)(?:[:：]|\s+[A-Z])/i.test(t);
      // In introductions, "these findings" almost always refers to other work.
      const authors=/\b(?:we|our (?:results|data|study)|this (?:study|paper|work))\b|本研究|我们/.test(t.toLowerCase());
      const direct=reported.test(t)&&(abstract||conclusion||unmarked||authors||s.part==='results');
      // The past tense in an introduction can describe an earlier study by
      // the same authors, even when its citation lands in the next sentence.
      if(intro.test(s.section)&&/^we (?:have )?reported\b/i.test(t))continue;
      const synthesis=main&&observed&&(abstract||conclusion);
      const score=synthesis?8:stated?6:direct?main?7:5:results?4:observed&&(abstract||conclusion||unmarked)?3:0;
      if(score<=rank||cited(s,book).length)continue;
      best=evidence(s);rank=score;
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
    const gaps=background.filter(n=>['gap','challenge','translationBarrier'].includes(n.role)).map(n=>({...n,refs:cited(n,citations)}));
    const seen=new Set(gaps.map(n=>n.quote||n.text));
    for(const s of front){
      if(gaps.length>=2)break;
      if(!seen.has(s.text)&&openQuestion(s.text)&&!detached.test(s.text)&&!map.methodsOrFindings(s)&&!map.isPurpose(s.text)&&
         !(future.test(s.text)&&!intro.test(s.section))){
        gaps.push({...evidence(s),refs:cited(s,citations)});seen.add(s.text);
      }
    }
    return {genre,aims:aims.filter(a=>a.quote!==core?.quote),prior:priorWork(front,citations,background),gaps,core,figures:byFigure};
  }
  const api={collect};
  if(typeof module==='object'&&module.exports)module.exports=api;else globalThis.ResearchTrail=api;
})();
