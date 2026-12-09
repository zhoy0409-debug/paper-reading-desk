/* Resolve the uploaded edition before reading its incoming citations. */
(() => {
  'use strict';
  const OA='https://api.openalex.org/works',PMC='https://www.ebi.ac.uk/europepmc/webservices/rest';
  const titleKey=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/<[^>]*>/g,'').replace(/[^\p{L}\p{N}]/gu,'');
  const doiKey=s=>String(s||'').replace(/^https?:\/\/(?:dx\.)?doi\.org\/|^doi:/i,'').toLowerCase();
  const validDoi=s=>/^10\.\d{4,9}\/[^\s"'<>]+$/i.test(s);
  const openId=s=>/^https:\/\/openalex\.org\/(W\d+)$/.exec(s||'')?.[1];
  const batch=5;
  function endpoint(base,params){
    const url=new URL(base);
    url.search=new URLSearchParams(params);
    return url;
  }
  function indexPaper(p,provider){
    const oa=provider==='OpenAlex';
    const id=oa?openId(p.id):(/^(?:MED|PMC|PPR|AGR|CBA|CTX|PAT|ETH)$/i.test(p.source)&&/^[A-Z0-9.-]{1,40}$/i.test(p.id)?p.source+'/'+p.id:null);
    if(!id||!p.title)return null;
    const doi=doiKey(p.doi);
    return {provider,id,title:p.title.replace(/<[^>]*>/g,''),year:p.publication_year||p.pubYear||'',
      doi:validDoi(doi)?doi:'',url:oa?'https://openalex.org/'+id:'https://europepmc.org/article/'+id};
  }
  const matching=(items,provider,key,doi)=>items.map(p=>indexPaper(p,provider))
    .filter(p=>p&&titleKey(p.title)===key&&(!doi||p.doi===doi));
  async function europeMatch(title,doi,request){
    const query=validDoi(doi)?'DOI:"'+doi+'"':'TITLE:"'+title.replace(/["\\]/g,' ')+'"';
    const data=await request(endpoint(PMC+'/search',{query,format:'json',pageSize:'10'}));
    return matching(data.resultList.result,'Europe PMC',titleKey(title),doi);
  }
  async function resolve(paper,request){
    const title=String(paper.title||'').trim(),key=titleKey(title);
    const ident=paper.identifier||'';
    const doi=ident.startsWith('arxiv:')?'10.48550/arxiv.'+ident.slice(6):ident.startsWith('doi:')?doiKey(ident):'';
    if(!key||(!validDoi(doi)&&key.length<8))return [];
    let error;
    try{
      if(validDoi(doi)){
        const work=await request(endpoint(OA+'/doi:'+encodeURIComponent(doi),{select:'id,title,doi,publication_year'}));
        const found=matching([work],'OpenAlex',key,doi);
        if(found.length)return found;
      }else{
        const data=await request(endpoint(OA,{search:title,per_page:'10',select:'id,title,doi,publication_year'}));
        const found=matching(data.results,'OpenAlex',key,'');
        if(found.length)return found;
      }
    }catch(e){if(e.status!==404)error=e;}
    // A second free index also works on networks that cannot reach OpenAlex.
    try{
      const found=await europeMatch(title,doi,request);
      if(found.length)return found;
    }catch(e){throw error||e;}
    if(error)throw error;
    return [];
  }
  async function citing(work,page,request){
    if(work.provider==='Europe PMC'){
      const data=await request(endpoint(PMC+'/'+work.id+'/citations',{page,pageSize:batch,format:'json'}));
      if(!Number.isInteger(data.hitCount)||data.hitCount<0||data.hitCount&&!Array.isArray(data.citationList?.citation))throw Error('Incomplete Europe PMC citation response');
      return {total:data.hitCount,records:(data.citationList?.citation||[]).map(p=>indexPaper(p,'Europe PMC')).filter(Boolean),hasMore:page*batch<data.hitCount};
    }
    let data;
    try{
      data=await request(endpoint(OA,{filter:'cites:'+work.id,page,per_page:batch,sort:'publication_date:desc',
        select:'id,title,doi,publication_year,referenced_works'}));
    }catch(err){
      if(page!==1||!work.doi)throw err;
      const matches=await europeMatch(work.title,work.doi,request);
      if(matches.length!==1)throw err;
      const alternate=matches[0];
      return {...await citing(alternate,page,request),work:alternate};
    }
    if(!Number.isInteger(data.meta?.count)||data.meta.count<0||!Array.isArray(data.results))throw Error('Incomplete OpenAlex citation response');
    const records=data.results.filter(p=>p.referenced_works?.includes(work.url)).map(p=>indexPaper(p,'OpenAlex')).filter(Boolean);
    return {total:data.meta.count,records,hasMore:page*batch<data.meta.count};
  }
  const api={resolve,citing};
  if(typeof module==='object'&&module.exports)module.exports=api;else globalThis.CitationIndex=api;
})();
