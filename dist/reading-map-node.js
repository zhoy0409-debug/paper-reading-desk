/* One node of the mind map. Text stays selectable for translation and questions. */
(() => {
  'use strict';
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n};
  const t=(zh,en)=>window.ReaderLanguage?.current==='en'?en:zh;
  function tap(cls,text,fn){const b=el('button',cls,text);b.type='button';b.addEventListener('click',fn);return b}
  // A run of stars before a P value belongs to the author, including in PDF captions.
  const bold=/(?<!\*)\*\*(?![\s*])([^*]*?[^*\s])\*\*(?!\*)/g;
  function rich(node,text){
    let end=0;
    for(const match of text.matchAll(bold)){
      node.append(document.createTextNode(text.slice(end,match.index)),el('b','',match[1]));
      end=match.index+match[0].length;
    }
    node.append(document.createTextNode(text.slice(end)));
  }
  function words(n,line){
    if(n.zh)PaperUI.set(line,n.zh,n.en);
    else if(n.check==='source')PaperLanguageText.bind(line,n.text);
    else if(/[㐀-鿿]/.test(n.text)){rich(line,n.text);line.dataset.sourceText=''}
    else PaperLanguageText.bind(line,n.text.replace(bold,'$1'));
  }
  function evidence(n,source){
    if(n.page&&n.quote){
      const miss=n.check==='miss';
      const scope=n.check==='scope';
      const b=tap('mm-page',scope?t('图号待核对 · p.','Check figure · p.')+n.page:miss?t('待核对','Unverified'):'p.'+n.page,()=>source(n.page,miss?'':n.quote));
      b.dataset.check=n.check||'';
      b.title=(scope?t('已找到原句，请核对它所指的图。','Quotation located. Check which figure it refers to. '):'')+n.quote;
      return b;
    }
    if(n.check==='miss'){const tag=el('span','mm-page',t('待核对','Unverified'));tag.title=n.quote;tag.dataset.check='miss';return tag}
    if(n.check==='none'){const s=el('span','mm-page',t('没有附依据','No source'));s.dataset.check='none';return s}
    return null;
  }
  function build(n,{figure,name,source,panel,thumb,refs,fold}){
    const box=el('div','mm-node mm-d'+Math.min(n.depth,3)),body=el('div','mm-words'),line=el('span','mm-text');
    box.style.setProperty('--branch',n.color);
    if(n.root){box.dataset.mapRoot='';line.title=n.text}
    if(n.topic)box.dataset.mapTopic='';
    const branch=n.key||n.parent?.el.dataset.mapBranch;
    if(branch)box.dataset.mapBranch=branch;
    if(n.fig&&!n.short){
      const pic=tap('mm-thumb','',()=>figure(n.fig)),img=el('img');
      img.alt='';pic.append(img);pic.setAttribute('aria-label',t('打开这张图','Open this figure'));box.append(pic);
      Promise.resolve(thumb(n.fig)).then(src=>{if(src)img.src=src},()=>{});
    }
    if(n.role&&!n.root){
      box.dataset.mapRole=n.role;
      const r=el('i','mm-role');
      const roles={context:['研究背景','Context'],prior:['已有证据','Prior evidence'],gap:['待解问题','Open question'],challenge:['研究难点','Challenge'],
        reviewAim:['综述目的','Review aim'],scope:['用途与范围','Scope'],translationBarrier:['转化难点','Translational barrier'],
        editorialScope:['评论议题','Editorial focus'],commentaryAim:['评论目的','Commentary aim'],subAim:['具体实验目的','Experiment objective'],
        localGap:['局部问题','Specific gap'],futureGap:['后续问题','Future question'],rationale:['研究依据','Rationale'],secondaryAim:['补充目标','Additional objective'],approach:['核心思路','Main approach'],
        aim:['研究目的','Objective'],question:['具体问题','Specific question'],why:['为什么做','Why'],found:['作者的说法','Authors say'],measure:['测量方法','Measurement'],joint:['多图合引','Joint figure reference']};
      if(!['aim','context','reviewAim'].includes(n.role)){PaperUI.set(r,...(roles[n.role]||roles.found));body.append(r)}
    }
    if(n.fig)body.append(tap('mm-fig',name(n.fig),()=>figure(n.fig)));
    if(n.panel)body.append(tap('mm-fig',n.panel,()=>panel(n.figureId||n.fig||n.parent?.fig,n.panel)));
    // Source sentences in folded branches can wait until a reader opens them.
    n.fillLabel=()=>words(n,line);body.append(line);
    const proof=evidence(n,source);if(proof)body.append(proof);
    if(n.root){
      // One page may support a question with two different quotations.
      const seen=new Map();
      if(n.page&&n.quote)seen.set(n.page,[n.quote]);
      for(const ref of n.sources||[]){
        const quotes=seen.get(ref.page)||[];
        if(ref.quote&&quotes.includes(ref.quote))continue;
        const link=evidence(ref,source);
        if(!link)continue;
        if(quotes.length&&link.textContent==='p.'+ref.page)
          link.textContent=t('同页引文 ','Same page · ')+(quotes.length+1);
        quotes.push(ref.quote);seen.set(ref.page,quotes);
        body.append(link);
      }
    }
    const count=n.fig&&!n.short?refs(n.fig):0;
    if(count)body.append(el('small','mm-refs',t(count+' 篇文献',count+' references')));
    box.append(body);
    if(n.children?.length&&!n.root){
      const dot=tap('mm-dot','',fold);dot.setAttribute('aria-label',t('收起或展开这一支','Fold or unfold'));box.append(dot);
    }
    return box;
  }
  window.ReadingMapNode=Object.freeze({build});
})();
