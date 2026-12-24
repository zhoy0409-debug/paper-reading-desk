/* Bring the reference list back to the sentence that cites it.
   Numbered and author–year papers. An ambiguous match is left unlinked. */
(() => {
  'use strict';
  const clean=s=>String(s??'').replace(/\s+/g,' ').trim();
  const fold=s=>clean(s).normalize('NFKD').replace(/[̀-ͯ¨´`]/g,'').toLowerCase();
  const YEAR=/\b((?:19|20)\d{2})([a-z])?\b/g;
  const outline=typeof module==='object'&&module.exports?require('./paper-outline.js'):globalThis.PaperOutline;
  const years=s=>[...s.matchAll(YEAR)].map(m=>m[1]+(m[2]||''));
  const apaAuthor=/^\p{Lu}[\p{L}’'-]+,\s+(?:[A-Z]\.\s*)+(?=[,(&]|\d)/u;
  const initials=/^\p{Lu}[\p{L}’'-]+(?:\s+[\p{L}’'-]+){0,3}\s+[A-Z]{1,4}(?:,|\.\s+(?:19|20)\d{2}[a-z]?\.)/u;
  const institution=/^(?:\p{Lu}[\p{L},'-]*\s+|and\s+){0,8}\p{Lu}[\p{L}'-]+\.\s+(?:19|20)\d{2}[a-z]?\./u;

  function list(rows,scope=outline.matter(rows)){
    const back=scope.references.filter(r=>clean(r.text)&&!/^\d{1,4}$/.test(clean(r.text)));
    const entries=[];let now=null;
    const starts=back.map(r=>outline.referenceStart(clean(r.text)));
    // Require corroboration for bare numerals. Running headers with a
    // page number have the same shape, even in the middle of a list.
    const bare=starts.filter(m=>m?.bare).map(m=>m.number);
    const plain=bare.some((n,i)=>n===1&&bare[i+1]===2);
    const markers=starts.map(m=>!m?.bare||plain?m:null);
    const labels=markers.filter(Boolean);
    const numbered=labels.length>=2||labels.length===1&&labels[0].number===1;
    const compact=!numbered&&back.filter(r=>initials.test(clean(r.text))).length>=3;
    for(const [i,r] of back.entries()){
      const text=clean(r.text),m=numbered&&markers[i];
      if(/^(?:Publisher Full Text|PubMed Abstract\|Publisher Full Text|Reference Source|Este é um artigo de acesso aberto\b.*Creative Commons|.+\bdoi\b.*\s\d+\s*(?:of|\/)\s*\d+)$/i.test(text))continue;
      let fresh=false;
      if(numbered){
        fresh=!!m&&(!m.bare||!now&&m.number===1||now&&m.number===now.number+1||/^[\p{L}’'-]+(?:\s+[\p{L}’'-]+){0,3},\s+[A-Z]\./u.test(m.text));
      }else if(compact)fresh=!now||(initials.test(text)||institution.test(text))&&years(now.text).length>0;
      else{
        const done=now&&/(?:\.|\d{4}[a-z]?\)?|[\w/]{6,})$/.test(now.text)&&years(now.text).length&&/[.)]$/.test(now.text);
        const opens=/^(?:(?:van|von|de|der|den|di|da|la|le|el)\s+)*\p{Lu}[\p{L}'’.\-]*(?:[\s,]|$)/u.test(text);
        fresh=!now||done&&opens||apaAuthor.test(text)&&years(now.text).length>0;
      }
      if(fresh){now={number:m?m.number:0,text:m?m.text:text,page:r.page,sourceLine:text};entries.push(now)}
      else if(now&&now.text.length<900){
        const splitDoi=/\b10\.\d{4,9}\/\S*[-/]$|\b10\.\d{4,9}\/$/i.test(now.text);
        now.text+=(splitDoi||/-$/.test(now.text)&&/^\p{Ll}/u.test(text)?'':' ')+text;
      }
    }
    return entries.filter(e=>e.text.length>20).map((e,i)=>{
      e.text=e.text.replace(/(\p{Ll})-\s+(?=\p{Ll})/gu,'$1');
      const doi=e.text.match(/\b10\.\d{4,9}\/[^\s"<>]+/);
      const arxiv=e.text.match(/arxiv[^\d]{0,16}(\d{4}\.\d{4,5})/i);
      return {id:'r'+i,...e,years:new Set(years(e.text)),...parts(e.text),
        url:doi?'https://doi.org/'+doi[0].replace(/[.,;)]+$/,''):arxiv?'https://arxiv.org/abs/'+arxiv[1]:''};
    });
  }
  // Authors, title and the rest. Falls back to the whole entry.
  function parts(text){
    // A final author's initial is followed by a title, not another name.
    // Delimit on capitals that start words, not the spaces between initials.
    const quoted=text.match(/^(.+?),\s*["“]([^"”]{8,}?)["”]\s*(.*)$/);
    if(quoted)return {authors:quoted[1],title:quoted[2].replace(/[.,]$/,''),venue:quoted[3]};
    const split=text.match(/^(.+?(?:\b[A-Z]{1,4}[.:]|\bet al\.:?)(?:\s+(?:19|20)\d{2}[a-z]?\.)?)\s+((?:\p{Lu}[\p{L}\d-]|\d).*)$/u);
    if(split){
      const end=split[2].search(/(?<!\b\p{Lu})[.?!]\s+(?=\p{Lu}[\p{L}. ]|eLife\b)/u);
      if(end>=8&&!/^(?:[A-Z]\.|\d{4}[\s;,])/.test(split[2])){
        return {authors:split[1].replace(/:$/,''),title:split[2].slice(0,end),venue:split[2].slice(end+1).trim()};
      }
    }
    const t=text.replace(/\s*\(((?:19|20)\d{2}[a-z]?)\)\.?/,' ($1). ');
    const cuts=[...t.matchAll(/(?<!\b\p{Lu})(?<!\bvol)(?<!\bpp)(?<!\bno)[.?!]\s+(?=["“\p{Lu}\p{N}])/gu)].map(m=>m.index+m[0].length);
    const seg=[];let from=0;for(const c of [...cuts,t.length]){seg.push(clean(t.slice(from,c)));from=c}
    if(/^\((?:19|20)\d{2}[a-z]?\)\.?$/.test(seg[1]||''))seg[0]+=' '+seg.splice(1,1)[0];
    const title=seg.slice(1).find(s=>s.length>14&&!/^(?:In |Proceedings|Advances in|arXiv|https?:|doi|\d+[,;])|\b(?:19|20)\d{2}[;,]\s*\d/i.test(s));
    if(!title)return {authors:seg[0]?.slice(0,160)||'',title:'',venue:''};
    const rest=seg.slice(seg.indexOf(title)+1).join(' ');
    return {authors:seg[0].replace(/\s*\((?:19|20)\d{2}[a-z]?\)\.?/,'').replace(/[.]$/,''),title:title.replace(/[.]$/,''),venue:rest.replace(/[.]$/,'')};
  }

  const NAME="(?:(?:van|von|de|der|den|di|da|la|le|el)\\s+)*\\p{Lu}[\\p{L}'’\\-¨´]+";
  const WHO=NAME+"(?:\\s+et\\s+al\\.?|(?:,\\s*"+NAME+")*,?\\s+(?:and|&)\\s+"+NAME+")?";
  function mentions(text){
    const found=[];
    const add=(index,raw,who,year,number)=>found.push({index,length:raw.length,raw,who,year,number});
    for(const m of text.matchAll(/\[(\d{1,3}(?:\s*[,–-]\s*\d{1,3})*)\]|[（(](\d{1,3}(?:\s*[,–-]\s*\d{1,3})*)[)）](?=\s*[.,;。；，])/g)){
      if(m[2]&&(!/\p{L}{3}[\s)]*$/u.test(text.slice(0,m.index))||/\b(?:fig(?:ure)?|table|panel|group|eq(?:uation)?|condition|case|step|grade|type|stage|model)\s*$/i.test(text.slice(0,m.index))))continue;
      const numbers=[];
      for(const part of (m[1]||m[2]).split(',')){
        const [a,b]=part.split(/[–-]/).map(Number);
        for(let n=a;n<=(b||a)&&n-a<20;n++)numbers.push(n);
      }
      add(m.index,m[0],'', '',numbers);
    }
    const narrative=new RegExp('('+WHO+')\\s*\\(((?:19|20)\\d{2}[a-z]?)(?:,\\s*[^()]{0,30})?\\)','gu');
    for(const m of text.matchAll(narrative))add(m.index,m[0],m[1],m[2]);
    const inside=new RegExp('('+WHO+'),?\\s+((?:19|20)\\d{2}[a-z]?(?:,\\s*(?:19|20)\\d{2}[a-z]?)*)','gu');
    for(const g of text.matchAll(/\([^()]*(?:19|20)\d{2}[a-z]?[^()]*\)/g)){
      for(const m of g[0].matchAll(inside))for(const y of m[2].split(/,\s*/))add(g.index+m.index,m[0],m[1],y);
    }
    return found.sort((a,b)=>a.index-b.index);
  }
  function names(who){
    return fold(who).replace(/\bet al\.?/,'').split(/,|\band\b|&/).map(s=>s.trim()).filter(Boolean);
  }
  function resolve(entries,m){
    if(m.number){
      const matching=entries.filter(e=>m.number.includes(e.number));
      return matching.filter(e=>!matching.some(v=>v!==e&&v.number===e.number));
    }
    const want=names(m.who);
    const scored=entries.filter(e=>e.years.has(m.year)||/[a-z]$/.test(m.year)&&e.years.has(m.year.slice(0,4))&&![...e.years].some(y=>/[a-z]$/.test(y))).map(e=>{
      const head=fold(e.authors||e.text.slice(0,200));
      const spots=want.map(n=>{const at=head.search(new RegExp('(?:^|[^\\p{L}])'+n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![\\p{L}])','u'));return at});
      return {e,ok:spots.every(x=>x>=0),at:spots[0],people:head.split(/,|\band\b|&/).length};
    }).filter(x=>x.ok);
    if(scored.length<2)return scored.map(x=>x.e);
    // "X and Y" names every author; "X et al." names the first of several.
    const two=want.length>1,etal=/et\s+al/i.test(m.who);
    const fit=scored.filter(x=>two?x.people===want.length:etal?x.people>2:x.people===1);
    const pool=fit.length?fit:scored,first=Math.min(...pool.map(x=>x.at));
    const best=pool.filter(x=>x.at<=first+18);
    return best.length===1?[best[0].e]:[];
  }

  function build(rows=[]){
    const scope=outline.matter(rows),entries=list(rows,scope),body=scope.body;
    const marks=new Map(),seen=new Map();
    for(const [i,r] of body.entries())if(r.printedCitations?.length){
      if(!marks.has(r.page))marks.set(r.page,[]);
      for(const {prefix,number,suffix} of r.printedCitations){
        const m=mentions('['+number.replace(/−/g,'–').replace(/(\d)\s+(?=\d)/g,'$1,')+']')[0];
        if(!m)continue;
        const escaped=prefix.replace(/[.*+?^$()|[\]{}\\]/g,'\\$&');
        const matchNumber=number.replace(/[–−-]/g,'\\s*[–−-]\\s*')+(suffix===')'?'\\)':'');
        const re=new RegExp('(?:^|[^\\p{L}])'+escaped+'\\s*('+matchNumber+')(?=\\s|[,.;:，。；]|$)','u');
        // A sentence may have been split just before its printed superscript.
        // Keep the actual source suffix rather than linking a word alone.
        let anchor='';
        if(prefix.endsWith('.')){
          const span=clean(body.slice(Math.max(0,i-3),i+1).filter(t=>t.page===r.page).map(t=>t.text).join(' ')).replace(/(\p{Ll})-\s+(?=\p{Ll})/gu,'$1');
          const match=re.exec(span);
          if(match){
            const before=span.slice(0,match.index+match[0].length-match[1].length).trim();
            const tail=before.split(/(?<=[.!?])\s+(?=\p{Lu})/u).at(-1);
            if(tail.length>=20)anchor=tail.slice(-44);
          }
        }
        if(anchor){
          const key=r.page+'|'+anchor;
          seen.set(key,(seen.get(key)||0)+1);
        }
        marks.get(r.page).push({re,anchor,entries:resolve(entries,m)});
      }
    }
    function find(text,page){
      const out=[];
      for(const m of mentions(text))for(const entry of resolve(entries,m))out.push({...m,entry});
      for(const {re,anchor,entries} of marks.get(page)||[]){
        const match=re.exec(text);
        if(!match&&(!anchor||seen.get(page+'|'+anchor)!==1||!text.endsWith(anchor)))continue;
        const raw=match?match[1]:'';
        const index=match?match.index+match[0].length-raw.length:text.length-1;
        for(const entry of entries)out.push({index,length:raw.length,raw,entry});
      }
      return out;
    }
    const sentence=(text,index)=>{
      const before=text.slice(0,index),after=text.slice(index);
      const s=Math.max(...[...before.matchAll(/[.!?]\s+(?=\p{Lu})/gu)].filter(m=>!/(?:et al|Fig|e\.g|i\.e|cf)$/.test(before.slice(0,m.index))).map(m=>m.index+m[0].length),0);
      const stop=[...after.matchAll(/[.!?](?=\s+\p{Lu}|\s*$)/gu)].find(m=>!/(?:et al|Fig|e\.g|i\.e|cf)$/.test(after.slice(0,m.index)));
      return clean(text.slice(s,index+(stop?stop.index+1:after.length))).slice(0,520);
    };
    // Paragraphs that mention this figure, joined from their lines.
    function paragraphs(key){
      const out=[],used=new Set();
      body.forEach((row,i)=>{
        if(row.fig||!row.mentions?.includes(key)||used.has(i))return;
        let a=i,b=i;
        const same=(x,y)=>body[x]&&body[y]&&body[x].page===body[y].page&&!body[x].fig&&!body[x].heading;
        while(a>0&&i-a<9&&same(a-1,i)&&!/[.!?]$/.test(body[a-1].text))a--;
        while(b+1<body.length&&b-i<9&&same(b+1,i)&&!/[.!?]$/.test(body[b].text))b++;
        for(let n=a;n<=b;n++)used.add(n);
        out.push({text:clean(body.slice(a,b+1).map(r=>r.text).join(' ').replace(/(\p{Ll})-\s+(?=\p{Ll})/gu,'$1')),page:row.page});
      });
      return out.slice(0,10);
    }
    function forFigure(f){
      const groups=new Map();
      const add=(text,page,where)=>{
        for(const hit of find(text,page)){
          const g=groups.get(hit.entry.id)||{entry:hit.entry,uses:[]};
          const quote=sentence(text,hit.index);
          if(g.uses.length<3&&!g.uses.some(u=>u.quote===quote))g.uses.push({quote,page,where});
          groups.set(hit.entry.id,g);
        }
      };
      add(clean(f.caption),f.captionPage||f.page,'caption');
      for(const p of f.authorPassages||[])add(clean(p.text),p.page,'mention');
      for(const p of f.questionAims||[])add(clean(p.text),p.page,'aim');
      for(const p of paragraphs(f.matchKey))add(p.text,p.page,'near');
      return [...groups.values()];
    }
    return {entries,find,forFigure};
  }
  const api={build,mentions,list,resolve};
  if(typeof module==='object'&&module.exports)module.exports=api;else globalThis.PaperCitations=api;
})();
