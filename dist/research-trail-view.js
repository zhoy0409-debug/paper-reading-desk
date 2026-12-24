(() => {
  'use strict';
  function element(tag,cls){
    const n=document.createElement(tag);
    if(cls)n.className=cls;
    return n;
  }
  const ui=(tag,zh,en)=>PaperUI.set(element(tag),zh,en);
  function action(zh,en,run){
    const b=ui('button',zh,en);
    b.type='button';b.addEventListener('click',run);
    return b;
  }
  function link(label,url){
    const a=element('a');
    a.textContent=label;a.href=url;a.target='_blank';a.rel='noopener noreferrer';
    return a;
  }
  function mount(container,{paper,review,data,source,figure}){
    const host=element('section','research-trail'),controller=new AbortController();
    container.append(host);
    function section(key,zh,en){
      const s=element('section','trail-section');
      s.dataset.trail=key;s.append(ui('h3',zh,en));host.append(s);
      return s;
    }
    const pageButton=(page,quote)=>action('原文 p.'+page,'Source p.'+page,()=>source(page,quote));
    function passage(parent,item){
      const card=element('article','trail-passage'),text=element('p'),actions=element('div','trail-actions');
      card.append(text,actions);parent.append(card);
      // Some PDFs encode ± as a digit, producing two decimal points in one
      // measurement. Do not infer a sign or display it as a verified number.
      const malformed=(item.text?.match(/\b\d+\.\d{2,}\.\d+\b/g)||[]).length>=2;
      if(malformed)PaperUI.set(text,'PDF 中的数值可能连在了一起。请点原文页码核对。','Some PDF values appear joined. Check the source page.');
      else if(item.zh)PaperUI.set(text,item.zh,item.en||item.text);
      else PaperLanguageText.bind(text,item.text,{showSource:true});
      if(item.figure){
        const num=item.label.replace(/^(?:Fig(?:ure)?\.?|图)\s*/i,'');
        actions.append(action('打开图 '+num,'Open figure '+num,()=>figure(item.figure)));
      }
      if(item.parts?.length){
        for(const part of item.parts)actions.append(pageButton(part.page,part.locateText||part.text));
      }else if(item.page&&item.quote)actions.append(pageButton(item.page,item.quote));
      if(item.kind==='caption')actions.append(ui('small','图注','Caption'));
      const label={
        subAim:['具体实验目的 · 取自结果段','Experiment objective from the results'],secondaryAim:['补充目标','Additional objective'],approach:['核心思路','Main approach'],
        scope:['用途与范围','Scope and use'],editorialScope:['评论议题 · 据上下文归纳','Editorial focus inferred from context'],
        commentaryAim:['评论作者的目的','Commentary objective'],
        localGap:['局部问题','Specific gap'],futureGap:['后续问题','Future question'],
        rationale:['研究依据 · 原文未直接指出缺口','Rationale · no explicit gap in this passage']
      }[item.role];
      if(label)actions.append(ui('small',...label));
      if(item.kind==='contribution')actions.append(ui('small','方法或资源贡献','Method or resource'));
      if(item.listed&&item!==q)actions.append(ui('small','作者列出的问题','Author’s question'));
      const parallel=item.quote===item.text&&/[a-z]{3,}/i.test(item.quote||'')&&!/[\u3400-\u9fff]/.test(item.quote);
      if(item.quote&&(item.quote!==item.text||parallel)&&!item.figure){
        const support=element('details',item===q&&!parallel?'trail-origin':'trail-proof');
        if(parallel)support.classList.add('trail-translation-source');
        const title=item.quote===paper.title;
        support.append(item!==q||parallel?ui('summary','查看原文表述','View original wording'):title?ui('summary','依据论文题名提炼 · 查看题名','Based on the title · View title'):
          ui('summary','查看提问依据','View the wording behind this question'));
        for(const part of [item,...(item.sources||[])]){
          if(!part.quote)continue;
          const quote=element('blockquote');
          quote.textContent=part.quote;
          support.append(quote);
          if(part!==item&&part.page)support.append(pageButton(part.page,part.quote));
        }
        card.append(support);
      }
      if(item.shared)actions.append(ui('small','正文同时讨论多张图','Passage discusses multiple figures'));
      if(item.refs?.length){
        const refs=element('details','trail-references');
        refs.append(ui('summary','这句话引用的文献（'+item.refs.length+'）','Works cited in this passage ('+item.refs.length+')'));
        for(const ref of item.refs){
          const row=element('div'),title=element('cite');
          title.textContent=(ref.number?'['+ref.number+'] ':'')+ref.text;
          row.append(title);
          if(ref.page)row.append(pageButton(ref.page,ref.sourceLine||ref.text));
          if(ref.url)row.append(link(ref.url.includes('doi.org')?'DOI':'arXiv',ref.url));
          refs.append(row);
        }
        card.append(refs);
      }
    }
    function passages(parent,items,count=2){
      items.slice(0,count).forEach(n=>passage(parent,n));
      if(items.length<=count)return;
      const more=element('details','trail-more'),left=items.length-count;
      more.append(ui('summary','再看 '+left+' 条','Show '+left+' more'));
      more.addEventListener('toggle',()=>{
        if(more.open&&more.childElementCount===1)items.slice(count).forEach(n=>passage(more,n));
      });
      parent.append(more);
    }
    const q=paper.centralQuestion,plan=data.genre==='protocol';
    review=data.genre?data.genre==='review':review;
    if(q&&!q.unresolved){
      const heading=ui('h2','核心科学问题','Central research question');host.append(heading);
      passage(host,q);
    }
    if(data.questions?.length){
      const list=element('details','trail-more trail-questions');
      list.append(ui('summary','作者列出的研究问题（'+data.questions.length+'）','Questions posed by the authors ('+data.questions.length+')'));
      list.addEventListener('toggle',()=>{
        if(list.open&&list.childElementCount===1)data.questions.forEach(item=>passage(list,item));
      });
      host.append(list);
    }
    const prior=section('prior','前人做到哪一步','What earlier work established');
    prior.append(ui('small','据本文对前人工作的叙述','As described by the authors of this paper'));
    if(data.prior.length)passages(prior,data.prior);
    else prior.append(ui('p','正文中暂未定位到有明确出处的前人工作。','No attributable account of prior work was located in the text.'));
    if(data.gaps.length)passages(section('gap','研究依据与待解问题','Rationale and open questions'),data.gaps);
    const scope=data.aims?.some(n=>['scope','editorialScope'].includes(n.role));
    if(data.aims?.length&&!plan&&!review)passages(scope?section('aim','本文关注什么','Scope'):section('aim','作者要回答什么','Study objectives'),data.aims,1);
    const advances=data.core?.role==='commentaryAim'?section('contribution','这篇评论讨论什么','What the commentary discusses'):
      section('contribution',plan?'研究方案计划怎么做':review?'这篇综述梳理了什么':'本文推进了什么',plan?'What the study plans to do':review?'What this review synthesizes':'What this paper adds');
    if(plan)advances.append(ui('small','本文为研究方案，以下内容描述拟开展的工作。','This protocol describes planned work.'));
    if(data.core)passage(advances,data.core);
    if((plan||review)&&data.aims?.length)passages(advances,data.aims,1);
    if(data.figures.length){
      advances.append(ui('h4',plan?'方案中的图与出处':review?'综述中的图与出处':'对应的图与出处',plan?'Figures in the protocol':review?'Figures in the review':'Figures and source passages'));
      passages(advances,data.figures,2);
    }else if(!data.core)advances.append(ui('p',plan?'暂未定位到能核对的方案目标或图注。':'暂未定位到能核对的结论或图注。',plan?'No verifiable objective or caption was located.':'No verifiable conclusion or caption was located.'));

    const later=section('citing','哪些论文引用了本文','Which papers cite this work');
    const note=ui('p','查询时只发送本文题名或标识符至 OpenAlex，必要时查询 Europe PMC。','Lookup sends only the title or identifier to OpenAlex and, when needed, Europe PMC.');
    const status=element('p','trail-status'),choices=element('div','trail-choices'),list=element('ol','trail-citations');
    status.setAttribute('role','status');status.setAttribute('aria-live','polite');
    let work=null,page=1,fetching=false;
    const seen=new Set();
    const request=url=>ReaderAccess.fetchIndex(url,controller.signal,'json',9000);
    const lookup=action('查询后续引用','Find citing papers',load);
    async function load(){
      if(fetching)return;
      fetching=true;lookup.disabled=true;later.setAttribute('aria-busy','true');
      PaperUI.set(status,'正在查公开引文记录…','Checking the public citation index…');
      try{
        if(!work){
          const hits=await CitationIndex.resolve(paper,request);
          if(controller.signal.aborted)return;
          if(!hits.length){
            PaperUI.set(status,'公开索引暂未匹配到本文版本。','The public indexes could not match this edition.');
            PaperUI.set(lookup,'重新查询','Check again');return;
          }
          if(hits.length>1){
            PaperUI.set(status,'找到同名论文，请按年份和 DOI 选择当前版本。','Several works share this title. Choose the edition by year and DOI.');
            choices.replaceChildren();lookup.hidden=true;
            for(const hit of hits){
              const row=element('div'),label=(hit.year?hit.year+' · ':'')+(hit.doi||hit.id);
              row.append(link(label,hit.url),action('使用此版本','Use this edition',()=>{
                work=hit;choices.replaceChildren();lookup.hidden=false;load();
              }));choices.append(row);
            }
            return;
          }
          work=hits[0];
        }
        const result=await CitationIndex.citing(work,page,request);
        if(controller.signal.aborted)return;
        if(result.work)work=result.work;
        for(const record of result.records){
          if(seen.has(record.id))continue;
          seen.add(record.id);
          const li=element('li'),a=link(record.title,record.doi?'https://doi.org/'+record.doi:record.url);
          if(record.year){const year=element('span');year.textContent=record.year;li.append(year)}
          li.append(a);list.append(li);
        }
        page++;
        const count=seen.size;
        const zh=!result.total?work.provider+' 尚未收录引用本文的记录。':count?'已列出 '+count+' 篇。索引确认了引用关系，支持或质疑本文需看引用原句。':'本页未返回可核对的引用记录。';
        const en=!result.total?'No citing records are indexed in '+work.provider+' yet.':count?count+' listed. Read the citing passage to see how the authors used this work.':'No verifiable citing records were returned on this page.';
        PaperUI.set(status,zh,en);
        if(!choices.childElementCount)choices.append(link(work.provider+' · '+work.title,work.url));
        lookup.hidden=!result.hasMore;PaperUI.set(lookup,'再看一页','Show more citing papers');
      }catch(err){
        if(controller.signal.aborted)return;
        console.warn('[Research trail] citation lookup failed',err);
        PaperUI.set(status,'引文索引暂时无法访问，可以单独重试这一项。','The citation index is unavailable. Retry this lookup.');
        PaperUI.set(lookup,'重试查询','Retry lookup');lookup.hidden=false;
      }finally{
        fetching=false;lookup.disabled=false;later.removeAttribute('aria-busy');
      }
    }
    later.append(note,choices,list,status,lookup);
    // Jump only to sections that are present. Keep navigation outside the
    // scroll area so source highlights and the first lines stay visible.
    const nav=element('nav','trail-nav'),sections=[];
    nav.setAttribute('aria-label',ReaderLanguage.choose('文献脉络导航','Research trail sections'));
    const links=[
      ['question','问题','Question'],['prior','前人研究','Prior work'],['gap','缺口','Gap'],
      ['aim','目的','Aims'],['contribution',plan?'方案':review?'综述':'本文证据',plan?'Plan':review?'Synthesis':'Evidence'],
      ['citing','后续引用','Citations']
    ];
    for(const [key,zh,en] of links){
      const target=host.querySelector(key==='question'?'h2':'[data-trail="'+key+'"]');
      if(!target)continue;
      const jump=action(zh,en,()=>{
        const offset=target.getBoundingClientRect().top-host.getBoundingClientRect().top;
        host.scrollTop+=offset-10;
        target.tabIndex=-1;target.focus({preventScroll:true});
        highlight();
      });
      jump.dataset.jump=key;
      nav.append(jump);sections.push({target,jump});
    }
    function highlight(){
      const line=host.getBoundingClientRect().top+32;
      const bottom=host.scrollTop>1&&host.scrollTop+host.clientHeight>=host.scrollHeight-2;
      const active=(bottom?sections.at(-1):sections.findLast(s=>s.target.getBoundingClientRect().top<=line))||sections[0];
      for(const s of sections){
        if(s===active)s.jump.setAttribute('aria-current','location');
        else s.jump.removeAttribute('aria-current');
      }
    }
    container.prepend(nav);
    host.addEventListener('scroll',highlight,{passive:true});highlight();
    return {destroy(){controller.abort();host.remove();nav.remove()}};
  }
  globalThis.ResearchTrailView={mount};
})();
