/* Resolve interleaved text streams from the geometry of the printed page. */
(() => {
  'use strict';

  function fragments(items,view,referenceRuns) {
    const parts=[];
    let line=0, part, previous, ink, spaces='';
    function endLine() { line++;part=null;ink=null;spaces=''; }
    for(const item of items){
      if(typeof item.str!=='string')continue;
      const m=item.transform;
      if(!m||m.length!==6){endLine();if(item.str.trim())parts.push({line,text:item.str});endLine();continue}
      const point=view.convertToViewportPoint(m[4],m[5]);
      const direction=view.transform[1]*m[0]+view.transform[3]*m[1];
      const size=Math.max(1,Math.abs(item.height)||Math.hypot(m[2],m[3]));
      if(previous&&Math.abs(m[5]-previous[5])>Math.max(2,Math.abs(m[3])*.35))endLine();
      previous=m;
      if(item.str.trim()){
        const x=point[0],y=point[1],width=item.width||0;
        const horizontal=Math.abs(direction)<size*.15&&item.dir!=='rtl'&&item.dir!=='ttb';
        const gap=ink?x-ink.right:0;
        const separator=spaces||(part&&!/\s$/.test(part.text)&&!/^\s/.test(item.str)&&gap>Math.max(.7,size*.09)?' ':'');
        if(!part||gap>Math.max(7,size*.95)||gap< -Math.max(12,size*1.5)||!horizontal){
          part={line,text:item.str,separator,x,right:x+width,y,size,horizontal};
          parts.push(part);
        }else{
          part.text+=separator+item.str;part.right=Math.max(part.right,x+width);
        }
        const reference=referenceRuns?.get(item);
        if(reference)(part.references??=[]).push(reference);
        ink={right:x+width};spaces='';
      }else spaces+=item.str;
      if(item.hasEOL)endLine();
    }
    return parts;
  }

  function prose(p){
    return p.horizontal && p.text.length>=14 &&
      ((p.text.match(/\p{L}{2,}/gu)||[]).length>=3||/\p{Script=Han}{6}/u.test(p.text));
  }

  // A narrow bibliography gutter may be written after its corresponding
  // entry, e.g. "authors / year / [1]". Pair only a contiguous series
  // of numbered, dated entries at matching baselines before column sorting.
  function attachNumbers(parts){
    const start=parts.findIndex(p=>/^(?:参考文献|references|bibliography)$/i.test(p.text.trim()));
    if(start<0)return parts;
    const matched=[],remove=new Set();
    let from=start+1;
    for(let i=from;i<parts.length&&i-from<12;i++){
      const mark=parts[i],number=mark.text.trim().match(/^\[(\d{1,3})\]$/);
      if(!number)continue;
      const head=parts[from],size=head.size,entry=parts.slice(from,i);
      if(+number[1]!==matched.length+1||!head.horizontal||!mark.horizontal||
        Math.abs(mark.y-head.y)>size*.3||head.x-mark.right<0||head.x-mark.right>size*2||
        entry.some(p=>Math.abs(p.x-head.x)>size||!p.horizontal)||
        !entry.some(p=>/\b(?:19|20)\d{2}\b/.test(p.text)))break;
      matched.push([head,mark]);remove.add(mark);from=i+1;
    }
    if(matched.length<3)return parts;
    for(const [head,mark] of matched)head.text=mark.text.trim()+' '+head.text;
    for(const p of parts.slice(start,from))p.pinned=true;
    return parts.filter(p=>!remove.has(p));
  }

  function columnOrder(parts,width){
    // Find a repeated start of right-column prose. A lone table header, axis
    // label or indented paragraph cannot establish a second text column.
    const words=parts.filter(p=>!p.pinned&&prose(p)),bins=new Map(),step=Math.max(4,width*.01);
    for(const p of words){
      if(p.x<width*.37||p.x>width*.73)continue;
      const key=Math.round(p.x/step);
      if(!bins.has(key))bins.set(key,[]);
      bins.get(key).push(p);
    }
    const candidates=[...bins.values()].filter(g=>g.length>=3).sort((a,b)=>b.length-a.length);
    const changed=new Set();
    for(const group of candidates.slice(0,5)){
      const start=group.map(p=>p.x).sort((a,b)=>a-b)[Math.floor(group.length/2)];
      const cut=start-Math.max(2,group[0].size*.45);
      if(words.filter(p=>p.right<=cut&&p.x<cut-width*.15).length<3)continue;
      const bands=[];
      const sorted=parts.filter(p=>p.horizontal&&!p.pinned).sort((a,b)=>a.y-b.y||a.x-b.x);
      let band=[],baseline=[],lastY;
      function closeBand(){if(band.length)bands.push(band);band=[];}
      function takeBaseline(){
        if(!baseline.length)return;
        const cells=baseline.filter(p=>p.text.trim());
        // Full-width text and rows of separate numeric cells divide reading bands.
        const numbers=cells.filter(p=>/^[+−-]?\d+(?:[.,]\d+)?%?$/.test(p.text.trim()));
        if(cells.some(p=>p.x<cut&&p.right>cut)||cells.length>=3&&numbers.length>=2)closeBand();
        else band.push(...cells);
        baseline=[];
      }
      for(const p of sorted){
        if(baseline.length&&p.y-baseline[0].y>Math.max(1.4,p.size*.28))takeBaseline();
        if(lastY!==undefined&&p.y-lastY>Math.max(32,p.size*4))closeBand();
        baseline.push(p);lastY=p.y;
      }
      takeBaseline();closeBand();
      for(const span of bands){
        const left=span.filter(p=>prose(p)&&p.right<=cut),right=span.filter(p=>prose(p)&&p.x>=cut);
        if(left.length<3||right.length<3)continue;
        const top=Math.max(left[0].y,right[0].y)-2,bottom=Math.min(left.at(-1).y,right.at(-1).y)+2;
        const aligned=side=>new Set(side.filter(p=>p.y>=top&&p.y<=bottom).map(p=>Math.round(p.y/3))).size;
        if(aligned(left)<3||aligned(right)<3)continue;
        // Some publishers already write complete columns, then append page
        // furniture. Reordering those slots would move prose across the footer.
        const body=new Set([...left,...right].filter(p=>p.y>=top&&p.y<=bottom&&
          !/^https?:|\bdoi\.org\/|^[^a-z]*[A-Z]{3}[^a-z]*$/u.test(p.text)));
        const stream=parts.filter(p=>body.has(p));
        const interleaved=stream.some((p,i)=>i&&p.x<cut&&stream[i-1].x>=cut&&Math.abs(p.y-stream[i-1].y)<p.size*3);
        const reversed=stream[0]?.x>=cut&&stream.at(-1)?.x<cut;
        if(!interleaved&&!reversed)continue;
        for(const p of span){p.column=p.x>=cut?1:0;p.band=span;changed.add(p)}
      }
      if(changed.size)break;
    }
    if(!changed.size)return parts;
    // Preserve each column's PDF stream order, including superscripts. Leave
    // headings, table bands and other spanning material in their original slots.
    const slots=new Map();
    for(const p of parts)if(changed.has(p)){
      if(!slots.has(p.band))slots.set(p.band,{sides:[[],[]],i:0});
      slots.get(p.band).sides[p.column].push(p);
    }
    for(const group of slots.values())group.ordered=group.sides[0].concat(group.sides[1]);
    return parts.map(p=>{
      const group=slots.get(p.band);
      return group?group.ordered[group.i++]:p;
    });
  }

  // Keep the measured baseline as evidence for numbered citations without changing selectable text.
  function printedReferences(items,view){
    const runs=items.filter(p=>p.str?.trim()&&p.transform?.length===6),marks=new Map();
    for(let i=1;i<runs.length;i++){
      const p=runs[i],left=runs[i-1];
      if(!/^\d{1,3}(?:\s*[,–−-]\s*\d{1,3})*\)?$/.test(p.str.trim()))continue;
      const prefix=left.str.trim().match(/(?:[\p{L}][\p{L}’'-]{3,}[.)，,;]?|\p{L}{3,}\)\.)$/u)?.[0];
      if(!prefix||/^(?:meters?|metres?|centimeters?|centimetres?|millimeters?|millimetres?|seconds?|minutes?|hours?|pixels?|figure|table|equation|panel|group|stage)\b/i.test(prefix))continue;
      if([left,p].some(r=>Math.abs(view.transform[1]*r.transform[0]+view.transform[3]*r.transform[1])>1))continue;
      const size=left.height||Math.abs(left.transform[3]),small=p.height||Math.abs(p.transform[3]);
      if(small>size*.86||small<size*.4)continue;
      const at=r=>view.convertToViewportPoint(r.transform[4],r.transform[5]);
      const [x,y]=at(p),[lx,ly]=at(left);
      if(ly-y<size*.14||ly-y>size*.75||Math.abs(x-lx-left.width)>size*.65)continue;
      const suffix=p.str.trim().endsWith(')')?')':'';
      let number=p.str.trim().replace(/\)$/,''),right=runs[i+1],end=x+p.width;
      // Ranges such as 8−11 may be three separate text operators.
      if(right&&/^[–−-]$/.test(right.str.trim())&&/^\d{1,3}$/.test(runs[i+2]?.str.trim()||'')){
        if([right,runs[i+2]].some(r=>Math.abs(at(r)[1]-y)>small*.2||Math.abs(r.height-small)>small*.2))continue;
        number+=right.str.trim()+runs[i+2].str.trim();
        end=at(runs[i+2])[0]+runs[i+2].width;
        right=runs[i+3];
      }
      // A space-separated superscript group is a single citation cluster.
      // Do not join a following baseline quantity or a different text line.
      if(prefix.endsWith('.')&&!suffix){
        for(let j=i+1;j<runs.length&&j<i+10;j++){
          const t=runs[j];
          if(!/^\d{1,3}$/.test(t.str.trim())||Math.abs(t.height-small)>small*.15)break;
          const [nx,ny]=at(t);
          if(Math.abs(ny-y)>small*.2||nx-end<small*.08||nx-end>small)break;
          number+=' '+t.str.trim();end=nx+t.width;right=runs[j+1];
        }
      }
      const beforePunctuation=right&&/^\s*[.,;:，。；]/.test(right.str)&&Math.abs(at(right)[1]-ly)<=size*.35&&Math.abs(at(right)[0]-end)<=size*.8;
      // Accept trailing citations after sentence punctuation, and
      // multi-reference groups between words. A lone exponent is unsafe.
      if(!beforePunctuation&&!/[.,;，]$/.test(prefix)&&!/[–−,-]/.test(number))continue;
      if(!beforePunctuation&&/^\p{Lu}[\p{Ll}’'-]+,$/u.test(prefix)&&!/[,–−-]/.test(number))continue;
      marks.set(p,suffix?{prefix,number,suffix}:{prefix,number});
    }
    return marks;
  }
  function lines(items,view,marks){
    const parts=columnOrder(attachNumbers(fragments(items,view,marks&&printedReferences(items,view))),view.width),out=[];
    let previous;
    for(const p of parts){
      if(previous&&p.line===previous.line&&p.column===previous.column&&p.band===previous.band)
        out[out.length-1]+=(p.separator||'')+p.text;
      else out.push(p.text);
      if(p.references)(marks[out.length-1]??=[]).push(...p.references);
      previous=p;
    }
    return out;
  }
  if(typeof module==='object'&&module.exports)module.exports={lines};
  else globalThis.PdfReadingOrder={lines};
})();
