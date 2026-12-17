/* Client-safe session data stays on the server, outside immutable generations. */
(() => {
  'use strict';
  const raw=document.documentElement.dataset.lecturerContext;
  if(!raw||!/^https?:$/.test(location.protocol))return;
  const context=JSON.parse(raw),uuid=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
  if(!/^[0-9a-f]{64}$/.test(context.graphKey)||!uuid.test(context.publicationUuid)||!uuid.test(context.generationId))throw Error('Invalid publication context');
  const endpoint='/api/session/'+context.graphKey+'/'+context.publicationUuid+'/'+context.generationId;
  let stopped=false,timer;
  async function refresh(){
    if(stopped)return;
    const response=await fetch(endpoint,{credentials:'same-origin',cache:'no-store'});
    if(!response.ok)throw Error('Runtime session unavailable');
    const config=await response.json();
    if(config.graphKey!==context.graphKey||config.publicationUuid!==context.publicationUuid||config.generationId!==context.generationId||config.state!=='active'||!Number.isFinite(config.expiresAt)||config.expiresAt*1000<=Date.now())throw Error('Runtime session context mismatch');
    for(const pane of document.querySelectorAll('[data-browser-node]')){
      const settings=config.browsers[pane.dataset.browserNode],frame=pane.querySelector('iframe.pub-browser-frame');
      if(!settings||!frame||!settings.url)continue;
      const url=new URL(settings.url,location.href);
      if(!['http:','https:'].includes(url.protocol)||url.username||url.password)throw Error('Invalid browser destination');
      if(frame.src!==url.href)frame.src=url.href;
      pane.dataset.runtimeState='ready';
    }
    document.documentElement.dataset.lecturerSession='ready';
    window.dispatchEvent(new CustomEvent('lecturer-session-config',{detail:config}));
    return config;
  }
  async function heartbeat(){
    if(stopped)return;
    try{await fetch(endpoint+'/renew',{method:'POST',credentials:'same-origin',cache:'no-store'});await refresh();}
    catch{document.documentElement.dataset.lecturerSession='unavailable';}
    timer=setTimeout(heartbeat,20000);
  }
  window.LecturerSession={refresh,context:Object.freeze({...context})};
  refresh().catch(()=>{document.documentElement.dataset.lecturerSession='unavailable';});
  timer=setTimeout(heartbeat,20000);
  window.addEventListener('pagehide',()=>{stopped=true;clearTimeout(timer);},{once:true});
})();
