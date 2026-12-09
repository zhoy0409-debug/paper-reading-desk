/* Source passages for the research trail. Bibliographic and figure links keep their own pages. */
(() => {
  'use strict';
  const map=typeof module==='object'&&module.exports?require('./reading-map-data.js'):globalThis.ReadingMapData;
  const priorCue=/\b(?:previous(?:ly)?|prior (?:studies|work|research)|earlier (?:studies|work)|has been shown|have shown|widely used|first (?:described|reported)|originally (?:developed|identified)|established|commonly used)\b|前人|先前|已有研究|既往|早期研究/i;
  const reported=/\b(?:we (?:\w+ly )?(?:show(?:ed)?|demonstrate[ds]?|found|find|observed|identified|introduce[ds]?|propose[ds]?|present(?:ed)?)|(?:our|these) (?:findings|results|data) (?:show|suggest|demonstrate|indicate|reveal)|(?:this|our) (?:study|paper|work) (?:identifies|demonstrates|shows|introduces|proposes|reports|presents|reveals))\b|我们(?:发现|提出|观察到)|结果(?:表明|显示)/i;
  const intro=/^(?:introduction|background|related work|引言|背景)$/i;
  const openQuestion=/\b(?:(?:further|future|additional|more) (?:work|research|studies|investigations?) (?:\w+ ){0,3}(?:needed|required|warranted)|remains? (?:unknown|unclear|unresolved|poorly understood|to be (?:determined|established))|little is known|have yet to|not yet (?:known|clear|established))\b|仍(?:未阐明|不明确)|尚不清楚|有待(?:明确|阐明)|仍需进一步研究/i;
  // A source link cannot recover a missing mathematical symbol or the subject of a detached sentence.
  const detached=/^(?:it |they |its |this (?:is|was|has|had) |these (?:are|were) |它们?|其(?:可|能|为))/i;
  const legible=s=>!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffd\ue000-\uf8ff]/u.test(s);
  const ownWork=/^(?:here[, ]|(?:in )?(?:this|the present|our) (?:study|work|paper|review)\b|we\b|本研究|本文|我们)/i;
  const ownPrior=/^(?:we (?:have )?(?:previously|formerly) |(?:in )?our (?:previous|earlier|prior) (?:work|reports?|studies)|我们(?:先前|此前|曾经)|在我们此前)/i;
  const evidence=s=>({text:s.text,quote:s.text,page:s.page});
  function priorWork(early,book,background){
    const candidates=[];
    for(const s of early){
      if(openQuestion.test(s.text)||detached.test(s.text))continue;
      if((ownWork.test(s.text)||reported.test(s.text))&&!ownPrior.test(s.text))continue;
      const hits=book?.find(s.text,s.page)||[];
      const refs=[...new Map(hits.map(h=>[h.entry.id,h.entry])).values()];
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
      for(const n of background.filter(n=>n.role==='prior'&&legible(n.text)&&!openQuestion.test(n.text)&&!detached.test(n.text)))selected.push({...n,refs:[]});
    }
    return selected.sort((a,b)=>a.page-b.page);
  }
  function collect({passages,figures,overview,citations,review}){
    const branch=key=>overview.find(b=>b.key===key)?.children||[];
    const background=branch('background');
    const front=passages.filter(s=>legible(s.text)&&(intro.test(s.section)||s.page<=3&&/^(?:|body|abstract|摘要)$/.test(s.section)));
    const early=passages.filter(s=>/^(?:abstract|摘要)$/i.test(s.section)||!s.section&&s.page<=2);
    const main=review?branch('aim')[0]:early.find(s=>legible(s.text)&&reported.test(s.text));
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
    const gaps=background.filter(n=>['gap','challenge','translationBarrier'].includes(n.role));
    const seen=new Set(gaps.map(n=>n.quote||n.text));
    for(const s of front){
      if(gaps.length>=3)break;
      if(!seen.has(s.text)&&openQuestion.test(s.text)&&!detached.test(s.text)){
        gaps.push(evidence(s));seen.add(s.text);
      }
    }
    return {prior:priorWork(front,citations,background),gaps,core,figures:byFigure};
  }
  const api={collect};
  if(typeof module==='object'&&module.exports)module.exports=api;else globalThis.ResearchTrail=api;
})();
