/* Localize a reader-facing excerpt. Verbatim sources stay in the source pane. */
(() => {
  'use strict';
  const base=new URL('.',document.currentScript.src);
  let engine,labelStartup,field='auto';
  function loadModule(file){
    let pending,attempt=0;
    return ()=>{
      if(!pending){
        const url=new URL(file,base);
        if(attempt)url.searchParams.set('retry',attempt);
        pending=import(url).catch(cause=>{
          pending=null;attempt++;
          throw Object.assign(new Error('Could not load '+url.pathname,{cause}),{stage:'download'});
        });
      }
      return pending;
    };
  }
  const glossary=loadModule('discipline-glossary.js?rev=0416');
  const science=loadModule('scientific-translation.js?rev=0422');
  const runtime=loadModule('vendor/bergamot/translator.js?rev=0418');
  const logged=new WeakSet();
  function report(error,context){
    if(error instanceof Error){
      if(logged.has(error))return;
      logged.add(error);
    }
    console.error('[Reading Desk · '+context+' · '+(error?.stage||'translate')+']',error);
  }
  // Give the first interactive image a head start on the much larger translation model.
  function prioritizeLabels(ready){
    if(engine||labelStartup)return;
    let timer;
    const deadline=new Promise(resolve=>{timer=setTimeout(resolve,12000)});
    labelStartup=Promise.race([ready.catch(()=>{}),deadline]).finally(()=>{clearTimeout(timer);labelStartup=null});
  }
  const cache=new Map(),ready=new Map(),bindings=new WeakMap();
  const retryMessages=new Map();
  // While the Chinese model downloads, readers see the English source and
  // one quiet progress line beside the language switch.
  const expected=new Map(),received=new Map();
  let status,statusDelay,statusTimer=0,statusSince=0;
  function statusNode(){
    if(status?.isConnected)return status;
    const group=document.querySelector('[data-language-switch]');
    if(!group)return null;
    status=document.createElement('span');status.className='paper-language-status';
    status.setAttribute('role','status');status.hidden=true;
    const label=document.createElement('span'),bar=document.createElement('i');
    bar.setAttribute('aria-hidden','true');bar.append(document.createElement('b'));
    status.append(label,bar);group.before(status);return status;
  }
  function percent(){
    let total=0,got=0;
    for(const [url,size] of expected){total+=size;got+=Math.min(size,received.get(url)||0)}
    return total?Math.min(100,Math.floor(got/total*100)):null;
  }
  function drawStatus(){
    statusTimer=0;
    const busy=ReaderLanguage.current==='zh'&&!!document.querySelector('[data-paper-translation][aria-busy=true]');
    if(!busy){clearTimeout(statusDelay);statusDelay=0;statusSince=0;if(status)status.hidden=true;return}
    if(!statusSince)statusSince=Date.now();
    // A cached model translates within a moment: do not flash the line.
    if(Date.now()-statusSince<900){if(!statusDelay)statusDelay=setTimeout(()=>{statusDelay=0;scheduleStatus()},950);return}
    const node=statusNode();if(!node)return;
    const pct=percent(),loading=pct!==null&&pct<100;
    const text=loading?'中文译文准备中 '+pct+'%':'正在译为中文…';
    if(node.firstChild.textContent!==text)node.firstChild.textContent=text;
    node.classList.toggle('paper-language-loading',loading);
    node.lastChild.firstChild.style.width=(loading?pct:100)+'%';
    node.hidden=false;
  }
  function scheduleStatus(){if(!statusTimer)statusTimer=setTimeout(drawStatus,120)}
  function downloadProgress(url,bytes,finished){
    if(expected.has(url)){received.set(url,finished?expected.get(url):bytes);scheduleStatus()}
    if(!retryMessages.size||!url.includes('model.enzh.'))return;
    const mb=Math.floor(bytes/1048576);
    const text=finished?'正在翻译此处…':mb?'正在下载中文翻译模型 · 已接收 '+mb+' MiB':'正在下载中文翻译模型…';
    for(const message of retryMessages.values())if(message.textContent!==text)message.textContent=text;
  }
  async function translate(text,from,priority=0) {
    if(!engine&&labelStartup)await labelStartup;
    if(!engine){
      engine=runtime().then(async({BatchTranslator})=>{
        const model=new BatchTranslator({registryUrl:new URL('vendor/bergamot/models.json',base).href,workers:1,downloadTimeout:150000,cacheSize:0,useNativeIntGemm:false});
        model.backing.onprogress=downloadProgress;
        const registry=await model.backing.registry;
        for(const entry of registry)if(entry.from==='en'&&entry.to==='zh')
          for(const file of Object.values(entry.files))if(file?.name&&file.size>0)expected.set(file.name,file.size);
        return model;
      });
      const active=engine;active.catch(()=>{if(engine===active)engine=null});
    }
    const translator=await engine;
    const response=await translator.translate({from,to:from==='en'?'zh':'en',text,html:false,priority});
    if(typeof response?.target?.text!=='string'||!response.target.text.trim())
      throw Object.assign(new Error('Bergamot returned no translation'),{stage:'empty'});
    return response.target.text;
  }
  // Translate the prose in one piece. Restore each protected span only if its
  // placeholder survives exactly once. Some models lose inline HTML alignment.
  async function withTerms(parts,priority=0){
    const source=parts.map(p=>typeof p==='string'?p:p.original).join('');
    const terms=[];let start=731401;
    while(source.includes(String(start).slice(0,4)))start+=10000;
    const masked=parts.map(p=>{
      if(typeof p==='string')return p;
      const id=String(start+terms.length);terms.push([id,p.value]);return ' '+id+' ';
    }).join('');
    if(!terms.length)return null;
    let result=await translate(masked,'en',priority);
    if(parts.some(p=>typeof p==='string'&&/[a-z]{2}/i.test(p))&&!han.test(result))return null;
    for(const [id,value] of terms){
      const pattern=new RegExp('(?<!\\d)'+id+'(?!\\d)','g');
      if((result.match(pattern)||[]).length!==1)return null;
      result=result.replace(pattern,()=>value);
    }
    return result;
  }
  translate.withTerms=withTerms;
  const urgent=Object.assign((text,from,priority=-1)=>translate(text,from,priority),{withTerms:(parts,priority=-1)=>withTerms(parts,priority)});
  const keyFor=source=>(field.key??field)+'\n'+source;
  function chinese(source,retry=false) {
    const key=keyFor(source),profile=field;
    if(ready.has(key))return Promise.resolve(ready.get(key));
    if(retry||!cache.has(key)){
      const translator=retry?urgent:translate;
      const job=science().then(async({mapChinese})=>{
        if(!han.test(source))return mapChinese(source,translator,{field:profile});
        const parts=source.split(/([\u3400-\u9fff]+)/u);
        return (await Promise.all(parts.map(part=>englishPassage.test(part)?mapChinese(part,translator,{field:profile}):part))).join('');
      }).then(value=>value.replace(/(?:近邻|邻居)\s*嵌入/g,'邻域嵌入').replace(/([\u3400-\u9fff])\s+(?=[\u3400-\u9fff])/gu,'$1'));
      cache.set(key,job);
      job.then(value=>{
        if(cache.get(key)!==job)return;
        ready.set(key,value);if(ready.size>256)ready.delete(ready.keys().next().value);
      },()=>{});
      job.catch(()=>{if(cache.get(key)===job)cache.delete(key)});
      if(cache.size>256)cache.delete(cache.keys().next().value);
      return job;
    }
    return cache.get(key);
  }
  const han=/[\u3400-\u9fff]/u;
  const englishPassage=/\b[A-Za-z][\w-]*(?:\s+[A-Za-z][\w-]*){2,}/;
  function needsText(text){return han.test(text)?englishPassage.test(text):/[A-Za-z]/.test(text)}
  function identifier(text){
    if(/^(?:Fig(?:ure)?\.?|Tab(?:le)?\.?)\s*S?\d+[a-z]?$/i.test(text))return text.replace(/^(?:Fig(?:ure)?\.?)/i,'图').replace(/^Tab(?:le)?\.?/i,'表');
    if(/^(?:[A-Z]{1,8}[A-Z\d_./-]*|[a-zA-Z]\d[\w./-]*)$/.test(text))return '标记 '+text;
    return '';
  }
  function retryControl(el,binding,state){
    el.dataset.translationRetry=state;
    if(el.matches('option')||binding.button?.isConnected)return;
    const b=document.createElement('button');b.type='button';b.className='paper-translation-retry';
    b.textContent='重试此处';b.setAttribute('aria-label','重试此处的中文解读');
    b.title='只重新翻译这一段';b.addEventListener('click',e=>{
      e.preventDefault();e.stopPropagation();retry(el);
    });
    const interactive=el.closest('button,a,summary,label');
    if(interactive)interactive.after(b);else el.append(b);
    binding.button=b;
  }
  function refresh(el,again=false) {
    const binding=bindings.get(el);
    if(!binding)return;
    const {source}=binding;
    clearTimeout(binding.timer);
    retryMessages.delete(el);
    if(binding.button&&document.activeElement===binding.button){el.tabIndex=-1;el.focus({preventScroll:true})}
    binding.button?.remove();binding.button=null;
    delete el.dataset.translationRetry;delete el.dataset.sourcePending;
    const revision=binding.revision=(binding.revision||0)+1;
    const current=()=>bindings.get(el)===binding&&binding.revision===revision;
    if(ReaderLanguage.current==='en'||!needsText(source)||identifier(source)){
      el.textContent=ReaderLanguage.current==='zh'?(identifier(source)||source):source;el.lang=ReaderLanguage.current==='zh'?'zh-CN':'en';el.removeAttribute('aria-busy');return;
    }
    if(ready.has(keyFor(source))){el.textContent=ready.get(keyFor(source));el.lang='zh-CN';el.removeAttribute('aria-busy');return;}
    const retrying=again&&!binding.showSource;
    el.lang=retrying?'zh-CN':'en';el.textContent=retrying?'正在重试…':source;el.setAttribute('aria-busy','true');
    scheduleStatus();
    if(again&&!binding.showSource&&!el.matches('option')){
      const message=document.createElement('span');message.textContent='正在重试…';
      el.replaceChildren(message);retryMessages.set(el,message);
    }
    if(binding.showSource)el.dataset.sourcePending='原文 · 正在译为中文';
    binding.timer=setTimeout(()=>{if(current()&&el.isConnected)retryControl(el,binding,'slow')},45000);
    chinese(source,again).then(value=>{
      if(current()&&ReaderLanguage.current==='zh'&&el.isConnected){
        binding.button?.remove();binding.button=null;
        delete el.dataset.translationRetry;delete el.dataset.sourcePending;
        el.textContent=value;el.lang=/[\u3400-\u9fff]/u.test(value)?'zh-CN':'en';
      }
    }).catch(error=>{if(current()&&el.isConnected&&ReaderLanguage.current==='zh'){
      report(error,'paper');
      binding.button?.remove();binding.button=null;
      el.textContent=source;el.lang='en';
      retryControl(el,binding,'error');
      if(binding.showSource)el.dataset.sourcePending='原文 · 中文待重试';
    }}).finally(()=>{
      if(current()){clearTimeout(binding.timer);retryMessages.delete(el);el.removeAttribute('aria-busy')}
      scheduleStatus();
    });
  }
  function bind(el,source,{showSource=false}={}) {
    if(!el||!source)return el;
    clear(el);el.textContent=ReaderLanguage.current==='zh'&&needsText(source)?identifier(source)||ready.get(keyFor(source))||source:source;delete el.dataset.sourceText;
    bindings.set(el,{source,showSource});el.dataset.paperTranslation='';
    queueMicrotask(()=>{if(el.isConnected&&bindings.get(el)?.source===source)refresh(el)});
    return el;
  }
  function clear(el){
    const binding=bindings.get(el);clearTimeout(binding?.timer);binding?.button?.remove();bindings.delete(el);
    retryMessages.delete(el);
    delete el.dataset.translationRetry;delete el.dataset.paperTranslation;delete el.dataset.sourcePending;el.removeAttribute('aria-busy');
    if(binding)scheduleStatus();
  }
  function retry(target){
    if(target){if(bindings.has(target)&&target.hasAttribute('data-translation-retry'))refresh(target,true);return}
    document.querySelectorAll('[data-translation-retry]').forEach(el=>retry(el));
  }
  function setField(next){
    if((field.key??field)===(next.key??next))return;
    field=next;document.querySelectorAll('[data-paper-translation]').forEach(el=>refresh(el));
    document.dispatchEvent(new Event('paper-field-change'));
  }
  document.addEventListener('reader-language-change',()=>{
    document.querySelectorAll('[data-paper-translation]').forEach(el=>{
      if(ReaderLanguage.current==='en')el.lang='en';
      refresh(el);
    });
    scheduleStatus();
  });
  // A discarded document releases its dedicated translation worker. Starting
  // another asynchronous teardown in pagehide can interrupt an active batch.
  window.PaperLanguageText={bind,clear,translate:urgent,report,chinese,retry,prioritizeLabels,glossary,science,setField,get field(){return field}};
})();
