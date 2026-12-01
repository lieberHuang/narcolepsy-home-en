/* Browser-to-backend adapter. Model credentials exist only on the backend. */
(() => {
  const tokenKey='narcolepsy-english-ai-access-v1';
  let accessToken='';try{accessToken=sessionStorage.getItem(tokenKey)||'';}catch{}
  const config=()=>window.MIANBAO_AI_CONFIG||{};
  const messages=(history)=>{
    const list=history.filter(m=>m.role==='user'?Boolean(m.aiTurnId)&&m.aiStatus!=='failed':m.provider==='deepseek'&&!m.aiError).map(m=>({role:m.role==='user'?'user':'assistant',content:m.role==='user'?m.text:(m.parts||[]).map(p=>p.text||'').join('\n\n')})).filter(m=>typeof m.content==='string'&&m.content.trim());
    const result=[];let total=0;
    for(const message of list.slice(-20).reverse()){if(total+message.content.length>24000)break;result.unshift(message);total+=message.content.length;}
    return result;
  };
  class ChatError extends Error{constructor(code,message){super(message);this.code=code;}}
  function address(){const c=config();if(!c.endpoint)throw new ChatError('NOT_CONFIGURED','Mianbao is not connected yet.');const url=new URL(c.endpoint,location.href);if(url.hostname==='api.deepseek.com')throw new ChatError('INVALID_CONFIG','Mianbao must connect through its backend.');if(url.protocol!=='https:'&&!(url.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(url.hostname)))throw new ChatError('INVALID_CONFIG','Mianbao needs a secure connection.');return url.href;}
  async function complete(history,{signal}={}){
    const c=config(),url=address(),controller=new AbortController();const abort=()=>controller.abort();signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)controller.abort();
    const timeout=setTimeout(abort,Math.min(120000,Math.max(1000,Number(c.timeoutMs)||55000)));
    try{
      const payload=JSON.stringify({messages:messages(history)});
      for(let attempt=0;attempt<2;attempt++){
        const headers={'Content-Type':'application/json'};if(accessToken)headers.Authorization=`Bearer ${accessToken}`;
        let response;try{response=await fetch(url,{method:'POST',headers,body:payload,signal:controller.signal,credentials:c.credentials==='include'?'include':'omit'});}catch(error){if(controller.signal.aborted)throw new ChatError(signal?.aborted?'CANCELED':'TIMEOUT',signal?.aborted?'Reply canceled.':'The reply took too long. Please retry.');throw new ChatError('CONNECTION_FAILED','Could not connect to Mianbao. Please retry.');}
        if(response.status===401&&c.authMode==='access-code'&&attempt===0){
          accessToken='';try{sessionStorage.removeItem(tokenKey);}catch{}
          if(controller.signal.aborted)throw new ChatError('CANCELED','Reply canceled.');
          const entered=window.prompt('Enter the Mianbao access code shared with you.');
          if(!entered?.trim())throw new ChatError('ACCESS_REQUIRED','An access code is required to chat.');
          if(entered.trim().length>512)throw new ChatError('ACCESS_REQUIRED','The access code is not valid.');
          accessToken=entered.trim();try{sessionStorage.setItem(tokenKey,accessToken);}catch{}
          continue;
        }
        let data;try{data=await response.json();}catch{throw new ChatError('INVALID_RESPONSE','Mianbao could not complete this reply. Please retry.');}
        if(!response.ok){const code=data?.error?.code||'UNAVAILABLE';const message=response.status===401?'The access code is not valid.':response.status===429?'Mianbao is busy. Please try again shortly.':response.status===504?'The reply took too long. Please retry.':response.status===503?'Mianbao is not connected yet.':'Mianbao is temporarily unavailable. Please retry.';throw new ChatError(code,message);}
        const reply=data.reply??data.answer??data.choices?.[0]?.message?.content;
        if(typeof reply!=='string'||!reply.trim()||reply.length>30000)throw new ChatError('INVALID_RESPONSE','Mianbao returned an empty or invalid reply. Please retry.');
        return {text:reply.trim(),model:typeof data.model==='string'?data.model:'',requestId:typeof data.requestId==='string'?data.requestId:''};
      }
      throw new ChatError('ACCESS_REQUIRED','Please check your access code.');
    }finally{clearTimeout(timeout);signal?.removeEventListener('abort',abort);}
  }
  window.mianbaoAi={get enabled(){return config().enabled===true;},complete,messages,clearAccess(){accessToken='';try{sessionStorage.removeItem(tokenKey);}catch{}}};
})();
