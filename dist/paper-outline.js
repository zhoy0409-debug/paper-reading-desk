/* The paper's own structure: sections, the figures each one discusses, and what the caption says about each panel.
   Only complete author sentences are used. A panel the caption does not describe stays a bare letter. */
(() => {
  'use strict';
  const clean=s=>String(s??'').replace(/\s+/g,' ').replace(/(\p{Ll})-\s+(?!(?:and|or|to)\b)(?=\p{Ll})/gu,'$1').trim();
  const NUMBER=/^(\d{1,2}(?:\.\d{1,2}){0,2})\.?\s+(\p{Lu}[^!?]{2,88})$/u;
  const KNOWN=/^(?:abstract|introduction|background|related work|methods?|materials and methods|results?|results and discussion|discussion|conclusions?|摘要|引言|背景|方法|结果|讨论|结论)$/i;
  const REFS=/^(?:references(?: and notes)?|bibliography|literature cited|références|referências(?: bibliográficas)?|referencias(?: bibliográficas)?|参考文献|引用文献)$/i;
  const ACK=/^(?:acknowledg(?:e)?ments?|致谢)$/i;
  const APPENDIX=/^(?:appendix(?:\s+[A-Z0-9]\b.*)?|supplement(?:ary|al) (?:information|materials?|methods?|results?)|supporting information|figure (?:captions|legends)|附录(?:\s*[A-Z0-9一二三])?|补充材料|图注)$/i;
  const ADMIN=/^(?:funding|data availability|author contributions?|competing interests|additional information|利益冲突|作者贡献)$/i;
  const headingText=s=>s.replace(/^\d{1,2}(?:\.\d+)*[.)]?\s+/,'').replace(/[.:：]$/,'').trim();
  const structural=s=>KNOWN.test(headingText(s))||APPENDIX.test(s)||ADMIN.test(s)||/^(?:STAR\s*[\u2605+]\s*Methods|Key resources table|Open peer review)$/i.test(s);
  const captionStart=/^(?:(?:fig(?:ure)?\.?|table)\s*S?\d+\s*(?:[.:|]|$)|[图表]\s*\d+\s*(?:[.：|]|$))/i;
  // Page ranges ending in e.g. "241. https://doi.org/…" sometimes
  // begin a new printed line. They continue the previous entry.
  function referenceStart(s){
    const m=s.match(/^(?:\[(\d{1,3})\]|\((\d{1,3})\)|(\d{1,3})[.)]|(\d{1,3})(?=\s+\p{Lu}))\s+(?!https?:|doi\s*:|PubMed\b|PMID\b|Google Scholar\b)(.+)/iu);
    if(!m||m[4]&&!/^\p{Lu}/u.test(m[5]))return null;
    return {number:Number(m[1]||m[2]||m[3]||m[4]),text:m[5],bare:!!m[4]};
  }
  // Some PDFs emit the heading *after* a column of references. Require
  // a run of numbered, dated entries on that very page. A separate body
  // column between this list and its continuation must stay in the paper.
  function displacedList(rows,i){
    const page=rows[i].page;
    if(!page)return null;
    let start=i;
    while(start&&rows[start-1].page===page)start--;
    const sequence=[];
    for(let j=start;j<i;j++){
      const m=referenceStart(clean(rows[j].text));
      if(!m||m.bare||m.number!==sequence.length+1)continue;
      sequence.push(j);
    }
    if(sequence.length<3||i-sequence.at(-1)>15)return null;
    const dated=(from,to)=>rows.slice(from,to).some(r=>/\b(?:19|20)\d{2}\b|\bdoi\b/i.test(r.text));
    if(!dated(sequence[0],sequence[1])||!dated(sequence[1],sequence[2]))return null;
    const earlier=rows.slice(sequence[0],i);
    for(let j=i+1;j<rows.length&&rows[j].page<=page+1;j++){
      if(rows[j].page===page||referenceStart(clean(rows[j].text))?.number!==sequence.length+1)continue;
      if(!dated(j,j+12))continue;
      let at=j;
      // An unfinished title can continue under the running header.
      if(!dated(sequence.at(-1),i)){
        while(at>i+1&&j-at<3&&rows[at-1].page===page+1&&/\b(?:19|20)\d{2}\b|doi:|10\.\d{4,9}\//i.test(rows[at-1].text))at--;
      }
      return {earlier,at};
    }
    return {earlier,at:-1};
  }
  // A floating table may interrupt a bibliography. Resume only at the
  // expected number followed by another independently dated entry.
  function afterFloat(rows,i,references){
    let last;
    for(let j=references.length-1;j>=0&&!last;j--)last=referenceStart(clean(references[j].text));
    if(!last||last.bare)return -1;
    for(let j=i+1;j<rows.length&&j<i+120;j++){
      const s=clean(rows[j].text);
      if(structural(s)||REFS.test(s))break;
      if(referenceStart(s)?.number!==last.number+1)continue;
      const tail=rows.slice(j,j+20).map(r=>clean(r.text));
      const next=tail.findIndex(t=>referenceStart(t)?.number===last.number+2);
      const dated=t=>/\b(?:19|20)\d{2}\b|\bdoi\b/i.test(t);
      if(next>0&&tail.slice(0,next).some(dated)&&tail.slice(next).some(dated))return j;
    }
    return -1;
  }

  // A navigation label can be printed anywhere. Start a back-matter section
  // only when what follows reads like its contents, and resume after its end.
  function matter(rows){
    const excluded=new Set(),bibliography=new Set(),references=[];
    let active='',resume=-1,review=false;
    for(let i=0;i<rows.length;i++){
      const row=rows[i],s=clean(row.text);
      if(i===resume)active='references';
      if(references.length&&/^open peer review$/i.test(s))review=true;
      const kind=REFS.test(headingText(s))?'references':ACK.test(headingText(s))?'ack':'';
      if(kind){
        excluded.add(row);
        if(review)continue;
        if(kind==='references'){
          const displaced=displacedList(rows,i);
          if(displaced){
            for(const r of displaced.earlier){excluded.add(r);bibliography.add(r);references.push(r)}
            bibliography.add(row);resume=displaced.at;active='';continue;
          }
        }
        const next=[];
        for(let j=i+1;j<rows.length&&next.length<20;j++){
          const t=clean(rows[j].text);
          if(structural(t)||REFS.test(headingText(t))||ACK.test(headingText(t))||captionStart.test(t))break;
          if(t)next.push(t);
        }
        const sample=next.join(' ');
        const numbered=/^(?:\[\d+\]|\d+[.)]|\d+\s)\s*\p{Lu}/u;
        const citation=/(?:\b(?:19|20)\d{2}[a-z]?\b|\bdoi\b|10\.\d{4,9}\/|\bet al\.)/i;
        const author=/^(?:(?:\[\d+\]|\d+[.)]|\d+\s)\s*)?\p{Lu}[\p{L}’'-]+[,]?\s+(?:[A-Z]\.(?:[, ]|$)|[A-Z]{1,3},)/u;
        const named=/^(?:(?:\p{Lu}[\p{L}’'-]*,?|and|&|van|von|de|der|den)\s+){1,20}\p{Lu}[\p{L}’'-]*(?:\.\s|,?\s*\((?:19|20)\d{2}[a-z]?\)\.)/u;
        const opening=next.slice(0,3);
        const starts=next.map(referenceStart).filter(Boolean);
        const series=starts.length>1&&!starts[0].bare&&starts[0].number===1&&starts[1].number===2&&
          opening.some(t=>referenceStart(t)?.number===1);
        const hasEntries=opening.some(t=>author.test(t)&&numbered.test(t))||citation.test(sample)&&
          (series||opening.some(t=>author.test(t)||named.test(t)||numbered.test(t)&&/\b(?:doi|et al)\b|\b\d{4}[.;]/i.test(t)));
        if(kind==='references'&&hasEntries){active=kind;bibliography.add(row)}
        else if(kind==='ack'&&/\b(?:thank\w*|support(?:ed)?|fund(?:ed|ing)?|grant|acknowledge\w*)\b|感谢|资助/i.test(sample))active=kind;
        continue;
      }
      if(active==='references'&&(row.fig||captionStart.test(s)))resume=afterFloat(rows,i,references);
      if(active&&(structural(s)||row.fig||captionStart.test(s)))active='';
      if(active==='references'&&/^\d+$/.test(s)&&/^\d+$/.test(rows[i+1]?.text)&&/^\d+$/.test(rows[i+2]?.text)&&
        rows.slice(i+3,i+24).some(r=>captionStart.test(r.text)))active='';
      if(!active)continue;
      excluded.add(row);
      if(active==='references'){bibliography.add(row);references.push(row)}
    }
    return {excluded,bibliography,references,body:rows.filter(r=>!excluded.has(r))};
  }

  function headings(rows,scope=matter(rows)){
    const out=[];let major=0;
    // A following title can corroborate an unpunctuated section number after a gap.
    const following=new Map();
    let next=0;
    for(let i=rows.length-1;i>=0;i--){
      if(scope.excluded.has(rows[i])||rows[i].fig)continue;
      const s=clean(rows[i].text),m=s.match(NUMBER);
      if(m&&!m[1].includes('.')&&!/[.:,;]$/.test(s)&&s.split(' ').length<=14){
        following.set(i,next);next=Number(m[1]);
      }
    }
    for(let i=0;i<rows.length;i++){
      const text=clean(rows[i].text);
      if(scope.excluded.has(rows[i]))continue;
      const m=text.match(NUMBER);
      if(m&&!rows[i].fig&&text.split(' ').length<=14&&!/[.:,;]$/.test(text)&&!/[=∑∼≈]/.test(text)){
        const level=m[1].split('.').length,top=Number(m[1].split('.')[0]);
        const numberedTitle=/^\d{1,2}\.\s/.test(text)&&!/[.;]\s+\p{Lu}/u.test(m[2])&&!/\b(?:19|20)\d{2}\b/.test(m[2]);
        // Tolerate a missing heading when the numbering has a title delimiter
        // or an independent heading signal. Do not promote a bare table value.
        const supported=following.get(i)===top+1||numberedTitle&&top-major<=3||rows[i].heading||KNOWN.test(m[2]);
        if(top===major&&level>1||level===1&&top>major&&(top===major+1||supported)){
          major=top;out.push({at:i,level,number:m[1],title:m[2]});continue
        }
      }
      if(KNOWN.test(text)||APPENDIX.test(text)||rows[i].heading&&text.length<80)out.push({at:i,level:1,number:'',title:text});
    }
    return out;
  }
  function sections(rows,figures){
    const scope=matter(rows),heads=headings(rows,scope);
    function under(level){
      const groups=[];let last=null;
      for(const f of figures){
        const hits=rows.map((r,i)=>!scope.excluded.has(r)&&!r.fig&&r.mentions?.includes(f.matchKey)?i:-1).filter(i=>i>=0);
        // A paper previews its figures in the introduction. The section that discusses a figure comes after.
        const home=i=>heads.filter(h=>h.level<=level&&h.at<=i).at(-1);
        const shown=rows.findIndex(r=>r.fig===f.matchKey),near=i=>shown<0?i:Math.abs(i-shown);
        const ranked=[...hits].sort((a,b)=>near(a)-near(b)).map(home).filter(Boolean);
        let at=ranked.find(h=>!/^(?:introduction|abstract|引言|摘要)$/i.test(h.title))||ranked[0]||null;
        // Figures are numbered in reading order, so their sections never step back.
        if(at&&last&&at.at<last.at)at=last;
        at=at||last;last=at;
        let g=groups.find(x=>x.head===at);
        if(!g){g={head:at,title:at?at.title:'',number:at?at.number:'',figures:[]};groups.push(g)}
        g.figures.push(f);
      }
      return groups;
    }
    const top=under(1);
    const real=top.filter(g=>g.head);
    let groups=top;
    if(real.length<2||Math.max(...real.map(g=>g.figures.length))>Math.max(6,figures.length*.6)){
      const deep=under(2);if(deep.filter(g=>g.head).length>real.length)groups=deep;
    }
    if(groups.filter(g=>g.head).length<2)return [{title:'',number:'',figures:[...figures]}];
    const order=new Map(figures.map((f,i)=>[f,i]));
    return groups.map(({title,number,figures})=>({title,number,figures})).sort((a,b)=>order.get(a.figures[0])-order.get(b.figures[0]));
  }

  // "(a) Text. (b–d) Text." or "a, Text. b, Text." → letter → complete sentence.
  function panelText(caption){
    const text=clean(caption),found=new Map();
    const flow=globalThis.CaptionFlow?.panelSections(text);
    if(flow?.size){
      for(const [id,s] of flow)found.set(id,{text:s.text,specific:s.specific,shared:s.ids.length>1?s.ids:null});
    }
    const mark=/(?:^|(?<=[.;:,]\s)|(?<=\s))\(([a-z])(?:\s*[–-]\s*([a-z])|((?:\s*,\s*[a-z])+))?\)\s*(?=\S)/gi;
    let marks=[...text.matchAll(mark)].map(m=>({at:m.index,end:m.index+m[0].length,from:m[1],to:m[2],more:m[3]}));
    if(marks.length<1||marks[0].from.toLowerCase()!=='a'&&marks.length<2)marks=marks.filter(m=>m.from.toLowerCase()==='a'||marks.length>1);
    if(!marks.length){
      marks=[...text.matchAll(/(?:^|[.;]\s+)([a-z])(?:\s*[–-]\s*([a-z]))?(?:,\s+|\s*[|:]\s*|\s+)(?=\p{Lu}[\p{L}]{2,})/gu)]
        .map(m=>({at:m.index,end:m.index+m[0].length,from:m[1],to:m[2]}));
      if(marks[0]?.from!=='a')marks=[];
    }
    // A label opens a description only at the start of a sentence or clause.
    marks=marks.filter(m=>m.at===0||/[.;:,|]\s*$/.test(text.slice(0,m.at))||/^[.;]/.test(text.slice(m.at)));
    marks.forEach((m,i)=>{
      const raw=text.slice(m.end,marks[i+1]?.at??text.length);
      const sentence=clean(raw.match(/^.*?[.!?](?=\s+\p{Lu}|\s*$)/u)?.[0]||raw).replace(/[\s,;.]+$/,'').replace(/\s+and$/i,'');
      const words=sentence.match(/\p{L}{2,}/gu)||[];
      // A reference such as "shown in (b) and" is not a description.
      if(words.length<2||/^\p{Ll}/u.test(sentence)&&words.length<4)return;
      const a=m.from.toLowerCase().charCodeAt(0),b=m.to?m.to.toLowerCase().charCodeAt(0):a,letters=[];
      for(let c=a;c<=b&&c-a<26;c++)letters.push(String.fromCharCode(c));
      for(const x of m.more?.match(/[a-z]/gi)||[])letters.push(x.toLowerCase());
      for(const l of letters)if(!found.has(l))found.set(l,{text:sentence,shared:letters.length>1?letters:null});
    });
    return found;
  }
  // The caption's opening sentence names the figure.
  function title(caption,label){
    let s=clean(caption).replace(new RegExp('^'+String(label||'').replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\s*[.:|]?\\s*','i'),'').replace(/^(?:Fig(?:ure)?\.?\s*S?\d+)\s*[.:|]?\s*/i,'');
    s=s.split(/\s*\(a\)\s|\s+a,\s+(?=\p{Lu})/u)[0];
    return clean(s.match(/^.*?[.!?](?=\s+\p{Lu}|\s*$)/u)?.[0]||s).replace(/[.]$/,'').slice(0,160);
  }
  // Drop the throat-clearing before a claim so the translation starts at the point.
  function claim(text){
    const s=clean(text).replace(/^(?:Here|In this (?:paper|work|study|article|report)|In summary|Overall|Together|Taken together)\s*,?\s*/i,'')
      .replace(/^(?:we|our results?|these (?:results|data)|this (?:paper|study|work))\s+(?:(?:also|further|empirically|therefore|then|have)\s+)*(?:show(?:s|ed|n)?|demonstrate[sd]?|find|found|report(?:ed|s)?|reveal(?:ed|s)?)\s+(?:that\s+)?/i,'');
    return s.charAt(0).toUpperCase()+s.slice(1);
  }
  const api={headings,sections,matter,panelText,title,claim,referenceStart};
  if(typeof module==='object'&&module.exports)module.exports=api;else globalThis.PaperOutline=Object.freeze(api);
})();
