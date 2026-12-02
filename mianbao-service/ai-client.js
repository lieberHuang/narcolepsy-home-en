/* Streaming browser adapter. Model credentials and completeness checks stay on the backend. */
(() => {
  const tokenKey='narcolepsy-english-ai-access-v1';
  let accessToken='';try{accessToken=sessionStorage.getItem(tokenKey)||'';}catch{}
  const config=()=>window.MIANBAO_AI_CONFIG||{};
  const clip=(value,max)=>{let text=String(value||'');if(text.length<=max)return text;text=text.slice(0,max-40);if(/[\uD800-\uDBFF]$/.test(text))text=text.slice(0,-1);return text+'\n[Earlier reply shortened for context.]';};
// Scope recommendation cards separately from the answer: direct feature questions may still be answered.
function allowedSuggestedQuestions(values){
  const featureNames=/record symptoms|medication (?:log|record)|record folder|health articles?|pharmacy map|patient education|sleep (?:diary|log)|nap (?:timer|clock)|attention (?:game|challenge)|(?:wecom|wechat).*(?:support|service)|(?:customer|human) (?:support|service)|(?:contact|reach|message|call).{0,30}(?:support|service)|(?:personal|health) profile|(?:account|notification|reminder) settings?|病程记录|记录病程|用药记录|病历夹|健康科普|知识中心|药房地图|患者教育|睡眠日志|小憩时钟|注意力挑战|(?:真人|人工|企业微信|微信)客服|个人资料|健康档案|建立档案|消息通知|提醒设置/i;
  const navigation=/\b(?:how|where|open|tap|click|select|find|view|access|navigate|use|ask|upload|send|save|edit|delete|clear|add|create|start|enable|disable|set|export|share|book|reserve|watch|play|switch)\b|打开|点击|进入|查看|找到|哪里|在哪|怎么|如何|怎样|使用|上传|发送|保存|编辑|删除|清空|添加|新增|开启|设置|导出|分享|预约|观看|切换/i;
  const tools=/\b(?:app|features?|buttons?|screens?|pages?|tabs?|menus?|chat|conversations?|folders?|profiles?|accounts?|settings?|notifications?|reminders?|support|wecom|wechat|articles?|livestreams?|replays?|timers?|camera|microphone|voice|images?|photos?|pictures?|recordings?|records?|documents?|files?|history|diary|journal|calendar|map|tools?)\b|功能|按钮|界面|页面|入口|聊天|会话|资料|账号|账户|设置|通知|提醒|客服|文章|直播|回放|计时|拍照|相册|录音|语音|图片|照片/i;
  const recordAction=/\b(?:record|log|track)\b.{0,45}\b(?:symptoms?|medications?|episodes?|notes?)\b|(?:记录|打卡).{0,20}(?:病程|病情|症状|用药|服药|发作)|(?:病程|病情|症状|用药|服药).{0,20}(?:记录|打卡)/i;
  const benefits=/patient\s+benefit|benefit.{0,35}(?:appl|enroll|claim|document|status|direct.payment|reimburs)|(?:apply|application|enroll|claim).{0,35}benefit|financial assistance|patient assistance|direct[- ]payment|enroll|reimburse|claim|患者福利|福利申请|援助申请|入组|理赔|直付|报销/i;
  const otherExplicit=/\b(?:profile|account|settings|notifications|reminders|support|articles|livestream|replay|timer|pharmacy|chat|conversation)\b|资料设置|账号|账户|设置|通知|提醒|客服|文章|直播|回放|计时|药房地图|聊天|会话/i;
  const selfGuide=/(?:how|what|where|can).{0,45}\bmianbao\b|(?:眠宝).{0,20}(?:怎么用|如何用|能做什么|功能)/i;
  return [...new Set((Array.isArray(values)?values:[]).filter(q=>typeof q==='string').map(q=>q.trim()).filter(q=>q&&q.length<=220))].filter(q=>{
    if(featureNames.test(q)||(selfGuide.test(q)&&!benefits.test(q)))return false;
    if(benefits.test(q)&&!otherExplicit.test(q))return true;
    return !(recordAction.test(q)||(navigation.test(q)&&tools.test(q)));
  }).slice(0,3);
}

  function messages(history){
    const users=history.filter(m=>m.role==='user'&&m.aiTurnId&&typeof m.text==='string'&&m.text.trim()),current=users.at(-1);
    if(!current)return [];
    const replies=new Map(history.filter(m=>(m.provider==='deepseek'||m.kind==='pharmacyPreview')&&m.aiReplyTo&&!m.aiError&&!m.aiStreaming).map(m=>[m.aiReplyTo,m]));
    const turns=[];
    for(const user of users){
      if(user===current)continue;const answer=replies.get(user.aiTurnId);if(!answer||['failed','interrupted'].includes(user.aiStatus))continue;
      const text=(answer.parts||[]).map(p=>p.text||'').join('\n\n');if(!text.trim())continue;
      const questions=allowedSuggestedQuestions(answer.suggestedQuestions);
      // Preserve the same JSON shape the model emits: plain prior answers can destabilize JSON mode.
      let limit=4000,content;do{content=JSON.stringify({reply:clip(text,limit),needsClarification:answer.needsClarification===true,suggestedQuestions:questions});limit=Math.floor(limit*.8);}while(content.length>4900&&limit>100);
      turns.push([{role:'user',content:clip(user.text,5000)},{role:'assistant',content}]);
    }
    let result=[{role:'user',content:clip(current.text,5000)}],total=result[0].content.length;
    for(const turn of turns.reverse()){const count=turn.reduce((n,m)=>n+m.content.length,0),candidate=[...turn,...result];if(candidate.length>29||total+count>24000||new TextEncoder().encode(JSON.stringify({messages:candidate,stream:true})).byteLength>31000)break;result=candidate;total+=count;}
    return result;
  }
  class ChatError extends Error{constructor(code,message){super(message);this.code=code;}}
  function address(){const c=config();if(!c.endpoint)throw new ChatError('NOT_CONFIGURED','Mianbao is not connected yet.');const url=new URL(c.endpoint,location.href);if(url.hostname==='api.deepseek.com')throw new ChatError('INVALID_CONFIG','Mianbao must connect through its backend.');if(url.protocol!=='https:'&&!(url.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(url.hostname)))throw new ChatError('INVALID_CONFIG','Mianbao needs a secure connection.');return url.href;}
  function normalize(data){const text=data.reply??data.answer??data.choices?.[0]?.message?.content;if(typeof text!=='string'||!text.trim()||text.length>30000)throw new ChatError('INVALID_RESPONSE','Mianbao returned an empty or invalid reply. Please retry.');return {text,model:typeof data.model==='string'?data.model:'',requestId:typeof data.requestId==='string'?data.requestId:'',needsClarification:data.needsClarification===true,suggestedQuestions:allowedSuggestedQuestions(data.suggestedQuestions)};}
  async function readStream(response,onDelta){
    if(!response.body?.getReader)throw new ChatError('STREAM_UNAVAILABLE','Streaming is unavailable in this browser. Please retry.');
    const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='',fields=[],eventName='message',text='',result=null,metadata={};
    const event=()=>{const payload=fields.join('\n'),name=eventName;fields=[];eventName='message';if(!payload)return;let data;try{data=JSON.parse(payload);}catch{throw new ChatError('INVALID_RESPONSE','Mianbao returned an invalid response. Please retry.');}if(name==='error')throw new ChatError(data.error?.code||'STREAM_INTERRUPTED',typeof data.error?.message==='string'&&data.error.message.length<=400?data.error.message:'The reply was interrupted. Please retry.');if(result)return;if(name==='meta'){metadata=data;return;}if(name==='delta'){if(typeof data.text!=='string'||text.length+data.text.length>30000)throw new ChatError('INVALID_RESPONSE','Mianbao could not complete this reply.');text+=data.text;onDelta?.(text);return;}if(name==='done'){result=normalize({...metadata,...data});if(result.text!==text)throw new ChatError('INVALID_RESPONSE','The reply was interrupted. Please retry.');}}
    const line=value=>{if(value.endsWith('\r'))value=value.slice(0,-1);if(!value){event();return;}if(value.startsWith('event:'))eventName=value.slice(6).trim();else if(value.startsWith('data:'))fields.push(value.slice(5).replace(/^ /,''));};
    try{while(true){const {done,value}=await reader.read();buffer+=done?decoder.decode():decoder.decode(value,{stream:true});if(buffer.length>262144)throw new ChatError('INVALID_RESPONSE','Mianbao returned an invalid response.');let at;while((at=buffer.indexOf('\n'))>=0){line(buffer.slice(0,at));buffer=buffer.slice(at+1);}if(result)break;if(done)break;}if(buffer)line(buffer);if(fields.length)event();if(!result)throw new ChatError('STREAM_INTERRUPTED','The reply was interrupted. Please retry.');return result;}finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
  }
  async function complete(history,{signal,onDelta}={}){
    const c=config(),url=address(),controller=new AbortController(),abort=()=>controller.abort();signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)controller.abort();
    const timeout=setTimeout(abort,Math.min(120000,Math.max(1000,Number(c.timeoutMs)||55000)));
    try{
      const payload=JSON.stringify({messages:messages(history),stream:true});
      for(let attempt=0;attempt<2;attempt++){
        const headers={'Content-Type':'application/json','Accept':'text/event-stream'};if(accessToken)headers.Authorization=`Bearer ${accessToken}`;
        const response=await fetch(url,{method:'POST',headers,body:payload,signal:controller.signal,credentials:c.credentials==='include'?'include':'omit'});
        if(response.status===401&&c.authMode==='access-code'&&attempt===0){accessToken='';try{sessionStorage.removeItem(tokenKey);}catch{}if(controller.signal.aborted)throw new ChatError('CANCELED','Reply canceled.');const entered=window.prompt('Enter the Mianbao access code shared with you.');if(!entered?.trim())throw new ChatError('ACCESS_REQUIRED','An access code is required to chat.');if(entered.trim().length>512)throw new ChatError('ACCESS_REQUIRED','The access code is not valid.');accessToken=entered.trim();try{sessionStorage.setItem(tokenKey,accessToken);}catch{}continue;}
        if(response.ok&&response.headers.get('content-type')?.includes('text/event-stream'))return await readStream(response,onDelta);
        let data;try{data=await response.json();}catch{throw new ChatError('INVALID_RESPONSE','Mianbao could not complete this reply. Please retry.');}
        if(!response.ok){const code=data?.error?.code||'UNAVAILABLE',message=response.status===401?'The access code is not valid.':response.status===429?'Mianbao is busy. Please try again shortly.':response.status===504?'The reply took too long. Please retry.':response.status===503?'Mianbao is not connected yet.':'Mianbao is temporarily unavailable. Please retry.';throw new ChatError(code,message);}
        const result=normalize(data);onDelta?.(result.text);return result;
      }
      throw new ChatError('ACCESS_REQUIRED','Please check your access code.');
    }catch(error){if(controller.signal.aborted)throw new ChatError(signal?.aborted?'CANCELED':'TIMEOUT',signal?.aborted?'Reply canceled.':'The reply took too long. Please retry.');if(error instanceof ChatError)throw error;throw new ChatError('CONNECTION_FAILED','The connection was interrupted. Please retry.');}finally{clearTimeout(timeout);signal?.removeEventListener('abort',abort);}
  }
  window.mianbaoAi={get enabled(){return config().enabled===true;},complete,messages,allowedSuggestedQuestions,clearAccess(){accessToken='';try{sessionStorage.removeItem(tokenKey);}catch{}}};
})();
