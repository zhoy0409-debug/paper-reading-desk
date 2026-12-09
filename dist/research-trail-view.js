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
      if(item.zh)PaperUI.set(text,item.zh,item.en||item.text);
      else PaperLanguageText.bind(text,item.text,{showSource:true});
      if(item.figure){
        const num=item.label.replace(/^(?:Fig(?:ure)?\.?|图)\s*/i,'');
        actions.append(action('打开图 '+num,'Open figure '+num,()=>figure(item.figure)));
      }
      if(item.parts?.length){
        for(const part of item.parts)actions.append(pageButton(part.page,part.locateText||part.text));
      }else if(item.page&&item.quote)actions.append(pageButton(item.page,item.quote));
      if(item.kind==='caption')actions.append(ui('small','图注','Caption'));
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
    const q=paper.centralQuestion;
    if(q&&!q.unresolved){
      const heading=ui('h2','核心科学问题','Central research question');host.append(heading);
      passage(host,q);
    }
    const prior=section('prior','前人做到哪一步','What earlier work established');
    prior.append(ui('small','据本文对前人工作的叙述','As described by the authors of this paper'));
    if(data.prior.length)passages(prior,data.prior);
    else prior.append(ui('p','正文中暂未定位到有明确出处的前人工作。','No attributable account of prior work was located in the text.'));
    if(data.gaps.length)passages(section('gap','当时还有什么问题','What remained open'),data.gaps);
    const advances=section('contribution',review?'这篇综述梳理了什么':'本文推进了什么',review?'What this review synthesizes':'What this paper adds');
    if(data.core)passage(advances,data.core);
    if(data.figures.length){
      advances.append(ui('h4',review?'综述中的图与出处':'对应的图与出处',review?'Figures in the review':'Figures and source passages'));
      passages(advances,data.figures,2);
    }else if(!data.core)advances.append(ui('p','暂未定位到能核对的结论或图注。','No verifiable conclusion or caption was located.'));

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
    return {destroy(){controller.abort();host.remove()}};
  }
  globalThis.ResearchTrailView={mount};
})();
