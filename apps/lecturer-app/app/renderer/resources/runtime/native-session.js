/* Client-safe session data stays on the server, outside immutable generations. */
(() => {
  'use strict';
  const raw=document.documentElement.dataset.lecturerContext;
  if(!raw||!/^https?:$/.test(location.protocol))return;
  const uuid=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
  let stop=()=>{};
  function bind(context){
    if(!/^[0-9a-f]{64}$/.test(context.graphKey)||!uuid.test(context.publicationUuid)||!uuid.test(context.generationId))throw Error('Invalid publication context');
    stop();
    delete document.documentElement.dataset.lecturerSession;
    const endpoint='/api/session/'+context.graphKey+'/'+context.publicationUuid+'/'+context.generationId;
    const pin=new URLSearchParams(location.search).get('pin');
    const scope=pin && uuid.test(pin) ? '?pin='+pin : '';
    let stopped=false,timer,expiry,stepTimer,request=0;
    function revoke(){
      clearTimeout(stepTimer);
      clearTimeout(expiry);
      window.LecturerSession.current=null;
      document.documentElement.dataset.lecturerSession='unavailable';
      window.dispatchEvent(new CustomEvent('lecturer-session-config',{detail:null}));
    }
    async function refresh(){
      const sequence=++request;
      try{return await readConfig(sequence);}
      catch(error){
        if(!stopped && sequence===request)revoke();
        throw error;
      }
    }
    async function readConfig(sequence){
      if(stopped)return;
      const response=await fetch(endpoint+scope,{credentials:'same-origin',cache:'no-store'});
      if(!response.ok)throw Error('Runtime session unavailable');
      const config=await response.json();
      if(stopped||sequence!==request)return;
      if(config.graphKey!==context.graphKey||config.publicationUuid!==context.publicationUuid||config.generationId!==context.generationId||config.state!=='active'||!Number.isFinite(config.expiresAt)||config.expiresAt*1000<=Date.now())throw Error('Runtime session context mismatch');
      clearTimeout(stepTimer);
      clearTimeout(expiry);
      window.LecturerSession.current=config;
      // Desktop approvals can switch the editor between regular lease renewals.
      if(config.projectSteps)stepTimer=setTimeout(()=>refresh().catch(()=>{}),2000);
      expiry=setTimeout(revoke,Math.min(2147483647, config.expiresAt*1000-Date.now()));
      document.documentElement.dataset.lecturerSession='ready';
      window.dispatchEvent(new CustomEvent('lecturer-session-config',{detail:config}));
      return config;
    }
    async function heartbeat(){
      if(stopped)return;
      try {
        const response=await fetch(endpoint+'/renew'+scope,{method:'POST',credentials:'same-origin',cache:'no-store'});
        if(!response.ok)throw Error('Runtime session unavailable');
        await refresh();
      } catch { if(!stopped)revoke(); }
      if(!stopped)timer=setTimeout(heartbeat,20000);
    }
    stop=()=>{revoke();stopped=true;clearTimeout(timer);};
    window.LecturerSession={refresh,rebind:bind,context:Object.freeze({...context})};
    refresh().catch(()=>{});
    timer=setTimeout(heartbeat,20000);
  }
  bind(JSON.parse(raw));
  window.addEventListener('pagehide',()=>stop(),{once:true});
})();
