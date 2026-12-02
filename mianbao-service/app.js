/* Buildless patient-service prototype. Free chat can use the configured live AI backend. */
(() => {
  'use strict';
  const DISEASE = 'NT1Narcolepsy';
  const PROJECT = 'NT1Patient Benefit Program';
  const STORAGE_KEY = 'narcolepsy-english-service-v1';
  let openingView=true;
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icons = {
    chat:'<path d="M4 4h16v13H9l-5 4V4Z"/>',
    card:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/>',
    map:'<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z"/><path d="M9 3v15M15 6v15"/>',
    layers:'<path d="m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5"/>',
    support:'<path d="M20 11a8 8 0 0 1-11 7l-5 3 1-6a8 8 0 1 1 15-4Z"/>',
    send:'<path d="m3 11 18-8-6 18-4-7-8-3ZM11 14 21 3"/>',
    star:'<path d="m12 3 3 6 6 1-4.5 4.5 1 6.5-5.5-3-5.5 3 1-6.5L3 10l6-1 3-6Z"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',
    back:'<path d="m15 5-7 7 7 7"/>',
    user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
    phone:'<path d="M6 3h4l1 5-3 2c2 4 3 5 6 6l2-3 5 1v4c0 2-2 3-4 3C9 20 4 15 3 7c0-2 1-4 3-4Z"/>',
    doc:'<path d="M5 3h9l5 5v13H5V3ZM14 3v5h5M8 12h8M8 16h8"/>',
    check:'<path d="m5 12 4 4L19 6"/>',
    upload:'<path d="M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6"/>',
    pin:'<path d="M12 23S3 14 3 9a9 9 0 1 1 18 0c0 5-9 14-9 14Z"/><circle cx="12" cy="9" r="3"/>',
    location:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
    shield:'<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z"/><path d="m8 12 3 3 5-6"/>',
  };
  const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name] || icons.chat}</svg>`;
  const now = () => new Date();
  const relativeDate = days => {const d = now(); d.setDate(d.getDate() - days); return d.toISOString();};
  const dateLabel = d => new Date(d).toLocaleDateString('en-GB',{year:'numeric',month:'2-digit',day:'2-digit'}).replaceAll('/','.');
  const mask = name => name.length < 2 ? '*' : name.length === 2 ? name[0] + '*' : name[0] + '*'.repeat(name.length - 2) + name.at(-1);
  const seedSessions = () => [4,8,13,18,25,35,60].map((day,i) => {
    const questions=['How do I apply for patient benefits?',`Which narcolepsy services are available?`,'How do direct payment and reimbursement differ?','How do I use my record folder?','What if my documents are rejected?','How do I contact support?','How do I view my benefit applications?'];
    return {id:`sample-${i}`,updated:relativeDate(day),messages:[{role:'user',text:questions[i]},{role:'bot',parts:[{title:'Sample service information',text:'Ask the assistant about services and check application status in the benefit progress card. The official program information determines the available services.'}],intent:'About patient benefits'}]};
  });
  const seedOrders = () => [
    {id:'PAP-DEMO-20260927-0186',date:relativeDate(15),type:'direct',code:'95',name:'Alex Lin'},
    {id:'PAP-DEMO-20261004-0298',date:relativeDate(8),type:'reimburse',code:'15',name:'Alex Lin',proxy:true},
    {id:'PAP-DEMO-20261011-0362',date:relativeDate(1),type:'direct',code:'20',name:'Alex Lin'},
  ];
  function initialState(){return {enrollment:'approved',type:'direct',code:'20',patient:{name:'Alex Lin',age:32,gender:'Female'},orders:seedOrders(),sessions:seedSessions(),reports:[]};}
  let state = initialState();
  try {const saved=JSON.parse(localStorage.getItem(STORAGE_KEY));if(saved && Array.isArray(saved.orders) && Array.isArray(saved.sessions)) state={...state,...saved};} catch {}
  for(const session of state.sessions)for(const message of session.messages||[])if(message.kind==='demoMediaIntent'&&message.status==='saving')message.status='pending';
  // Show a rolling twelve-month conversation history from this browser.
  const cutoff=now();cutoff.setMonth(cutoff.getMonth()-12);
  state.sessions=state.sessions.filter(s=>new Date(s.updated)>=cutoff);
  let aiController=null,aiRevision=0;
  function cancelAiReply(){aiRevision++;aiController?.abort();aiController=null;}
  let recoveredAiTurn=false;
  for(const session of state.sessions)for(const message of [...session.messages])if(message.role==='user'&&message.aiStatus==='pending'){
    message.aiStatus='interrupted';let reply=session.messages.find(m=>m.aiReplyTo===message.aiTurnId);
    if(!reply){reply={role:'bot',provider:'deepseek',aiReplyTo:message.aiTurnId,parts:[{text:''}]};session.messages.push(reply);}
    reply.aiStreaming=false;reply.aiError=true;reply.aiInterrupted=true;reply.errorMessage='This reply was interrupted. You can retry.';recoveredAiTurn=true;
  }
  let care;
  let view='home', activeSession=null, historyLimit=3, modalKind='', selectedOrderId=null, toastTimer, typing=false, replyTimer=null, pendingDraft=null, selectedPharmacy='p1', currentCity='Shanghai', pharmacyQuery='', mobilePanelOverlay=null, lastFocus=null;
  const patientEnrolled=()=>['noApplication','orderRejected','orderReview','approved'].includes(state.enrollment);
  const latest=()=>state.orders.at(-1);
  const save=()=>{try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state));return true;}catch{showToast('Browser storage is full. Use fewer images or export your records.');return false;}};
  if(recoveredAiTurn)save();
  const statusOptions={
    direct:[['00','00 · Not submitted'],['10','10 · Awaiting review'],['15','15 · Documents rejected'],['20-pharmacy','20 · Service approved / Awaiting pharmacy review'],['20','20 · Pharmacy approved'],['21','21 · Rejected by pharmacist (card hidden).'],['25','25 · Pharmacy confirmation / Payment pending'],['30','30 · Payment complete / Invoice needed'],['40','40 · Invoice awaiting review'],['55','55 · Invoice not approved.'],['60','60 · Invoice approved'],['80','80 · Claim registered'],['85','85 · Claim in progress'],['90','90 · Claim completed'],['91','91 · Claim unsuccessful'],['95','95 · Completed'],['92','92 · Claim closed']],
    reimburse:[['00','00 · Not submitted'],['10','10 · Awaiting review'],['15','15 · Documents rejected'],['20','20 · Approved / Claim pending'],['80','80 · Claim registered / Claim pending'],['85','85 · Claim in progress'],['90','90 · Claim completed'],['91','91 · Claim unsuccessful'],['95','95 · Completed'],['92','92 · Claim closed'],['93','93 · Claim returned'],['94','94 · Payment details review']],
  };
  const enrollmentMap={
    unsubmitted:{tag:'Not enrolled',tone:'blue',desc:'Enroll to explore program benefits.',action:'Apply now',explain:'Open the progress card to apply for enrollment.'},
    supplement:{tag:'Coverage pending',tone:'warning',desc:'Add documents to continue your benefit application.',action:'Add documents',explain:'Open the progress card to add documents.'},
    enrollReview:{tag:'Under review',tone:'warning',desc:'Documents received. An expedited review is underway.',action:'View progress',explain:'Open the progress card to view enrollment review.'},
    enrollRejected:{tag:'Not approved',tone:'danger',desc:'Your information needs correction. Please resubmit for review.',action:'Edit details',explain:'Open the progress card to update your information.'},
    noApplication:{tag:'Not applied',tone:'blue',desc:'Your coverage is active. Explore your benefits.',action:'View details',explain:'Open the empty application list to start a benefit application.'},
    orderRejected:{tag:'Not approved',tone:'danger',desc:'This application was rejected. Please resubmit.',action:'View details',explain:'Open the rejected application to see the reason and upload again.'},
    orderReview:{tag:'Under review',tone:'warning',desc:'Application received. Watch for platform messages.',action:'View details',explain:'Open the application under review; the application button is disabled.'},
    approved:{tag:'Approved',tone:'',desc:'Your application is approved. Your benefit is ready to use.',action:'View details',explain:'Open the approved application to view the relevant progress steps.'},
  };
  function mappedOrder(o){
    if(!o) return {label:'Not applied',tone:'blue',phase:0};
    const c=o.code;
    if(c==='00')return {label:'Not submitted',tone:'blue',phase:0};
    if(c==='10')return {label:'Documents under review',tone:'warning',phase:0};
    if(c==='15')return {label:'Not approved',tone:'danger',phase:0,failed:true};
    if(o.type==='direct'){
      if(c==='20-pharmacy')return {label:'Awaiting pharmacy review',tone:'warning',phase:1,review:true};
      if(c==='21')return {label:'Card hidden',tone:'warning',phase:1,filtered:true};
      if(c==='20')return {label:'Documents approved',tone:'',phase:1};
      if(c==='25')return {label:'Payment and collection pending',tone:'',phase:1};
      return {label:'Completed',tone:'',phase:c==='30'?2:3};
    }
    if(['90','95','93','94'].includes(c))return {label:'Completed',tone:'',phase:2};
    return {label:'Documents approved; claim pending.',tone:c==='91'?'danger':'blue',phase:1,claimFailed:c==='91'};
  }
  const visibleOrders=()=>patientEnrolled()&&state.enrollment!=='noApplication'?state.orders.filter(o=>!['00','21'].includes(o.code)):[];
  function tag(text,tone=''){return `<span class="status-tag ${tone}">${esc(text)}</span>`;}
  function showToast(message){clearTimeout(toastTimer);$('#toast').textContent=message;$('#toast').hidden=false;toastTimer=setTimeout(()=>$('#toast').hidden=true,2800);}
  function assistantPaymentMeta(){
    const meta={...enrollmentMap[state.enrollment]};
    if(state.enrollment==='approved') {
      meta.desc=state.type==='direct'?'Your application is approved. Your benefit is ready to use.':'Your application is approved. Please wait for payment.';
      if(['30','40','55','60','80','85','90','91','95','92','93','94'].includes(state.code) && mappedOrder(latest()).label==='Completed')meta.tag='Completed';
    }
    return meta;
  }
  function renderPayment(){
    const meta=assistantPaymentMeta();
    $('#paymentFloat').innerHTML=`Patient Benefits <span class="action-status">${esc(meta.tag)}</span>`;
    $('#paymentFloat').setAttribute('aria-label',`Patient Benefits，${meta.tag}`);
    $('#conversationActions').hidden=view!=='chat'||!(state.sessions.find(s=>s.id===activeSession)?.messages.length);
  }
  function feature(name,desc,kind,color,action,status=''){return `<button class="feature" data-action="${action}">${status?`<span class="assistant-feature-status">${esc(status)}</span>`:''}<span class="feature-icon ${color}">${icon(kind)}</span><strong>${name}</strong><small>${desc}</small></button>`;}
  function homeMarkup(){
    return `${care?.dailyMarkup()||''}<div class="feature-grid">${feature('Patient Benefits','Medication cost support','card','','payment',assistantPaymentMeta().tag)}${feature('Record Symptoms','Image and voice records','doc','green','recordJourney')}${feature('Health Articles','Read health information','layers','purple','education')}${feature('Contact support','One-to-one support','support','pink','call')}</div><h4 class="section-label">${icon('star')} You may want to ask</h4><button class="question-card" data-question="What are the symptoms of narcolepsy?"><strong>What are the symptoms of narcolepsy?</strong><small>Popular questions · About narcolepsy</small></button><button class="question-card" data-question="What should I know about taking medication?"><strong>What should I know about taking medication?</strong><small>Popular questions · About medication</small></button><button class="question-card" data-question="How do I apply for patient benefits?"><strong>How do I apply for patient benefits?</strong><small>Popular questions · About patient benefits</small></button>`;
  }
  let assistantWorkflowMode='',assistantMediaBusy=false,assistantMediaRevision=0;
  const voiceExample='Last night while watching TV, I laughed and suddenly felt my legs go weak and became unsteady. It happened about three times, and each episode passed quickly.';
  const mediaId=()=>crypto.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2);
  function findMediaPrompt(id){for(const s of state.sessions){const m=s.messages.find(m=>m.id===id&&m.kind==='demoMediaIntent');if(m)return {s,m}}return {};}
  function imageIntentMarkup(m){
    const busy=assistantMediaBusy||m.status==='saving';
    return `<div class="message"><span class="bot-dot"><img src="assets/mianbao-guide-red.png" alt="Mianbao"></span><div class="bubble assistant-intent-card assistant-image-choice-card"><p class="assistant-image-question">I received your image. What would you like me to help with?</p>${m.error?`<p class="assistant-intent-error" role="alert">${esc(m.error)}</p>`:''}${m.imageRecorded?`<p class="assistant-intent-result">Image saved to your symptom records.</p><button class="secondary-button" type="button" data-native-journey="${esc(m.imageRecordId)}">View this entry</button>`:''}${busy?'<p class="assistant-image-progress" role="status">Mianbao is organizing and saving your image. Please wait...</p>':''}<div class="assistant-image-choices"><button type="button" class="primary-button" data-chat-image-choice="record-and-benefit" data-chat-media-id="${esc(m.id)}" ${busy?'disabled':''}>Save to records and start a new benefit application</button><button type="button" class="secondary-button" data-chat-image-choice="record-only" data-chat-media-id="${esc(m.id)}" ${busy||m.imageRecorded?'disabled':''}>Save to records only</button><button type="button" class="secondary-button" data-chat-image-choice="claim-only" data-chat-media-id="${esc(m.id)}" ${busy?'disabled':''}>Apply for a claim only</button></div>${m.imageApplicationStatus==='opened'?`<small class="assistant-intent-note">Opened${m.imageApplicationKind==='claim'?'Claim':'Patient Benefits'} application page. Check the documents before submitting.</small>`:''}</div></div>`;
  }
  async function demoImageJpeg(source){
    return await new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>{try{const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;canvas.getContext('2d').drawImage(image,0,0);resolve(canvas.toDataURL('image/jpeg',.82))}catch{reject(new Error('Could not extract image details. Please retry.'))}};image.onerror=()=>reject(new Error('Could not read the image. Please send again.'));image.src=source});
  }
  function openImageApplication(m,source,kind){
    const block=aidBlock(false);if(block){m.error=(m.imageRecorded?'Symptoms recorded；':'')+block;save();render();return false;}
    care.beforeNavigate();closeModal();pendingDraft=draftFor('apply');pendingDraft.rx=source.src;pendingDraft.entryFromImage=kind;if(kind==='claim')pendingDraft.type='reimburse';
    const oldStatus=m.status;m.status='opened';m.imageApplicationStatus='opened';m.imageApplicationKind=kind;m.error='';
    if(!save()){m.status=oldStatus;m.imageApplicationStatus='';m.error='Could not save the application page state. Please retry.';render();return false;}
    assistantWorkflowMode='payment';render();renderApplicationForm();return true;
  }
  async function chooseImageAction(id,choice){
    if(!['record-and-benefit','record-only','claim-only'].includes(choice)||assistantMediaBusy)return;
    const {s,m}=findMediaPrompt(id);if(!m||m.intent!=='payment'||m.status==='saving')return;const source=s.messages.find(v=>v.id===m.sourceMessageId);if(!source)return showToast('The image message was not found. Please send again.');
    if(choice==='claim-only'){openImageApplication(m,source,'claim');return;}
    if(choice==='record-only'&&m.imageRecorded)return;
    assistantMediaBusy=true;m.status='saving';m.error='';m.imageRecordId||='assistant-image-'+source.id;render();
    try{
      if(!m.imageRecorded){
        const dataUrl=await demoImageJpeg(source.src),host=window.parent!==window?window.parent.mianbaoJourneyHost:null;let record;
        if(host?.saveImageRecord){const result=await host.saveImageRecord({id:m.imageRecordId,dataUrl,at:source.at});if(!result.ok)throw new Error(result.error);record=result.record;m.imageNativeSaved=true;}
        else record={id:m.imageRecordId,inputMode:'image',createdAt:source.at,updatedAt:source.at,description:'Image-based record, awaiting review.',facts:{date:new Date(source.at).toLocaleDateString('sv-SE')},images:[{id:source.id,name:'Chat image.jpg',dataUrl}],originalText:''};
        await care.saveNativeJourneyRecord(record);m.imageRecorded=true;
      }
      m.status='saved';if(!save())throw new Error('Entry saved, but the conversation status was not saved. Please retry.');render();
      if(choice==='record-and-benefit')openImageApplication(m,source,'benefit');else showToast('Image saved to your symptom records.');
    }catch(error){m.status='pending';m.error=m.imageNativeSaved&&!m.imageRecorded?'Entry saved, but folder sync failed. Please retry.':error.message||'Could not record the image. Please retry.';save();render();}
    finally{assistantMediaBusy=false;render();}
  }
  function openNativeMedication(){
    care.beforeNavigate();closeModal();const params=new URLSearchParams({assistantMedication:'1',v:'mobile-large-20261202'});
    renderAssistantWorkflow('Medication Log',`<iframe id="assistantJourneyFrame" title="Medication Log" src="../index.html?${params.toString()}"></iframe>`,'','medication');
  }

  function mediaMessageMarkup(m){
    if(m.kind==='demoChatImage')return `<div class="message user"><div class="bubble assistant-image-bubble"><img src="${esc(m.src)}" alt="Sample prescription image sent."><small>Image sent</small></div></div>`;
    if(m.kind==='demoChatVoice')return `<div class="message user"><div class="bubble assistant-voice-bubble"><button type="button" data-chat-voice-play="${esc(m.id)}" aria-label="Play sample voice note"><span class="assistant-audio-waves" aria-hidden="true">▂ ▅ ▇ ▅ ▂</span><strong>8″</strong></button><p>Voice transcript：${esc(m.text)}</p></div></div>`;
    if(m.kind==='nativeJourneySaved')return `<div class="message"><span class="bot-dot"><img src="assets/mianbao-guide-red.png" alt="Mianbao"></span><div class="bubble assistant-intent-card"><strong>Entry saved</strong><p>${esc(m.description||'This entry has been saved. You can view and edit it later.')}</p><button type="button" class="secondary-button" data-native-journey="${esc(m.recordId)}">View this entry</button></div></div>`;
    if(m.kind!=='demoMediaIntent')return null;
    if(m.intent==='payment')return imageIntentMarkup(m);
    const voice=m.intent==='journey',saved=m.status==='saved',declined=m.status==='declined',saving=m.status==='saving',opened=m.status==='opened';
    return `<div class="message"><span class="bot-dot"><img src="assets/mianbao-guide-red.png" alt="Mianbao"></span><div class="bubble assistant-intent-card"><div class="assistant-intent-heading"><span aria-hidden="true">${voice?'✎':'♧'}</span><strong>${'Add this voice note to your records?'}</strong></div><p>${'I received your voice note. Would you like me to add the time and details to your symptom records?'}</p>${m.error?`<p class="assistant-intent-error" role="alert">${esc(m.error)}</p>`:''}${saved?`<p class="assistant-intent-result">Added to symptom records</p><button type="button" class="secondary-button" data-native-journey="${esc(m.recordId)}">View symptom record</button>`:declined?'<p class="assistant-intent-result">Okay, we will leave it for now.</p>':`<div class="assistant-intent-actions"><button type="button" class="primary-button" data-chat-media-confirm="${esc(m.id)}" ${saving?'disabled':''}>${saving?'Saving...':voice?(m.nativeSaved?'Retry sync':'Yes, save to records'):(opened?'Continue application':'Yes, start application')}</button><button type="button" class="secondary-button" data-chat-media-decline="${esc(m.id)}" ${saving?'disabled':''}>Not needed now</button></div>${opened?'<small class="assistant-intent-note">Application page opened. Nothing has been submitted yet.</small>':''}`}</div></div>`;
  }
  function sendDemoChatMedia(kind){
    if(typing||assistantMediaBusy)return showToast('Wait for the current action to finish.');
    care.pauseForChatMedia();const s=ensureSession();view='chat';const id=mediaId(),at=now().toISOString();
    const message=kind==='voice'?{id,kind:'demoChatVoice',role:'user',text:voiceExample,at}:{id,kind:'demoChatImage',role:'user',src:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(documentSvg('prescription')),at};
    const prompt={id:'prompt-'+id,kind:'demoMediaIntent',role:'bot',intent:kind==='voice'?'journey':'payment',sourceMessageId:id,recordId:'assistant-voice-'+id,status:'pending',at};
    const old=s.messages.slice(),updated=s.updated;s.messages.push(message,prompt);s.updated=at;
    if(!save()){s.messages=old;s.updated=updated;render();return;}render();
  }
  function renderAssistantWorkflow(title,body,footer='',mode='payment'){
    const dialog=$('#assistantWorkflowDialog');assistantWorkflowMode=mode;dialog.dataset.mode=mode;
    dialog.innerHTML=`<header class="assistant-workflow-header"><h2 id="assistantWorkflowTitle">${esc(title)}</h2><button type="button" data-assistant-workflow-close aria-label="Close${esc(title)}">×</button></header><div class="assistant-workflow-body sheet-body">${body}</div>${footer?`<footer class="assistant-workflow-footer">${footer}</footer>`:''}`;
    if(!dialog.open)dialog.showModal();
  }
  function closeAssistantWorkflow(){
    const dialog=$('#assistantWorkflowDialog');if(!dialog?.open)return true;
    const nested=$('#assistantJourneyFrame');if(nested?.contentWindow?.prepareAssistantJourneyClose&&!nested.contentWindow.prepareAssistantJourneyClose()){showToast('The draft has not been saved. Please retry later.');return false;}
    assistantWorkflowMode='';dialog.close();dialog.innerHTML='';return true;
  }
  function openNativeJourney(caseId=''){
    care.beforeNavigate();closeModal();const params=new URLSearchParams({assistantJourney:'1',v:'mobile-large-20261202'});if(caseId)params.set('caseId',caseId);
    renderAssistantWorkflow('Record Symptoms',`<iframe id="assistantJourneyFrame" title="Symptom Records" src="../index.html?${params.toString()}"></iframe>`,'','journey');
  }
  async function confirmChatMedia(id){
    const {s,m}=findMediaPrompt(id);if(!m||['saving','saved','declined'].includes(m.status))return;
    const source=s.messages.find(v=>v.id===m.sourceMessageId);if(!source)return showToast('The original message was not found. Please send it again.');
    if(m.intent==='payment'){
      const block=aidBlock(false);if(block)return showToast(block);
      care.beforeNavigate();closeModal();pendingDraft=draftFor('apply');pendingDraft.rx=source.src;assistantWorkflowMode='payment';m.status='opened';delete m.error;save();render();renderApplicationForm();return;
    }
    m.status='saving';m.error='';assistantMediaBusy=true;render();
    try{
      let record;const host=window.parent!==window?window.parent.mianbaoJourneyHost:null;
      if(host){const result=host.saveVoiceRecord({id:m.recordId,text:source.text,at:source.at});if(!result.ok)throw new Error(result.error);record=result.record;m.nativeSaved=true;}
      else record={id:m.recordId,inputMode:'voice',originalText:source.text,description:source.text,createdAt:source.at,updatedAt:source.at,facts:{date:new Date(source.at).toLocaleDateString('sv-SE')},images:[]};
      await care.saveNativeJourneyRecord(record);m.status='saved';m.error='';
      if(!save())showToast('Entry saved. Conversation status has not yet been saved.');else showToast('Voice note added to your symptom records.');
    }catch(error){m.status='pending';m.error=m.nativeSaved?'Entry saved, but folder sync failed. Please retry.':error.message||'Could not save. Please retry.';save();}
    finally{assistantMediaBusy=false;render();}
  }
  document.addEventListener('click',event=>{
    const button=event.target.closest('button');if(!button)return;
    if(button.id==='assistantVoiceButton')sendDemoChatMedia('voice');
    if(button.id==='assistantImageButton')sendDemoChatMedia('image');
    if(button.hasAttribute('data-chat-image-choice'))chooseImageAction(button.dataset.chatMediaId,button.dataset.chatImageChoice);
    if(button.hasAttribute('data-chat-media-confirm'))confirmChatMedia(button.dataset.chatMediaConfirm);
    if(button.hasAttribute('data-chat-media-decline')){const {m}=findMediaPrompt(button.dataset.chatMediaDecline);if(m&&!['saved','saving','declined'].includes(m.status)){const old=m.status;m.status='declined';if(!save())m.status=old;render();}}
    if(button.hasAttribute('data-native-journey'))openNativeJourney(button.dataset.nativeJourney);
    if(button.hasAttribute('data-assistant-workflow-close'))closeAssistantWorkflow();
    if(button.hasAttribute('data-chat-voice-play')){button.classList.add('playing');button.setAttribute('aria-label','Playing sample voice note.');setTimeout(()=>{if(button.isConnected){button.classList.remove('playing');button.setAttribute('aria-label','Play sample voice note')}},1200);}
  });
  $('#assistantWorkflowDialog').addEventListener('cancel',event=>{event.preventDefault();closeAssistantWorkflow()});
  window.addEventListener('message',async event=>{
    if(event.origin!==location.origin||event.source!==$('#assistantJourneyFrame')?.contentWindow)return;
    if(event.data?.type==='mianbao-journey-close')closeAssistantWorkflow();
    if(event.data?.type==='mianbao-medication-saved')showToast('Medication record settings saved.');
    if(event.data?.type==='mianbao-journey-saved'){
      const r=event.data.record;if(!r?.id)return;const revision=assistantMediaRevision;
      try{await care.saveNativeJourneyRecord(r);if(revision!==assistantMediaRevision)return;const s=ensureSession();view='chat';const existing=s.messages.find(m=>m.kind==='nativeJourneySaved'&&m.recordId===r.id);if(existing)existing.description=r.description;else s.messages.push({id:'saved-'+r.id,kind:'nativeJourneySaved',role:'bot',recordId:r.id,description:r.description||r.originalText});s.updated=now().toISOString();save();render();showToast('Entry saved. Close this panel to continue chatting.');}
      catch{showToast('Entry saved, but folder sync is pending. Try again later.');}
    }
  });

  function pharmacyPreviewData(){
    try{if(window.parent!==window&&typeof window.parent.getMianbaoPharmacyPreview==='function')return window.parent.getMianbaoPharmacyPreview();}catch{}
    return window.JinqiaoPharmacies.preview();
  }
  function pharmacyPreviewMarkup(m){
    const map=window.JinqiaoPharmacies,center=map.station,pos=map.position(center),places=(m.pharmacies||[]).filter(p=>p&&Number.isFinite(p.distance)).slice(0,5);
    return `<div class="message"><span class="bot-dot"><img src="assets/mianbao-guide-red.png" alt="Mianbao"></span><article class="bubble assistant-pharmacy-card"><button type="button" class="assistant-pharmacy-open" data-chat-pharmacy-map="${esc(m.id)}" aria-label="Open Pharmacy Map near Jinqiao Metro Station"><header><span class="assistant-pharmacy-icon">${icon('map')}</span><div><h3>Pharmacy Map</h3><p>Pharmacies near Jinqiao</p></div></header><div class="assistant-pharmacy-map"><div class="assistant-pharmacy-map-image"><img src="../assets/jinqiao-pharmacy-map.svg" alt="Street map around Jinqiao Metro Station"><span class="assistant-pharmacy-pin" style="left:${pos.left}%;top:${pos.top}%"><i>M</i><b>Jinqiao Metro Station</b></span></div><span class="assistant-pharmacy-map-label">Search center</span></div><div class="assistant-pharmacy-location"><strong>${esc(center.name)}</strong><small>${esc(center.city)} · ${esc(center.line)} · ${center.lat.toFixed(5)}, ${center.lon.toFixed(5)}</small></div><div class="assistant-pharmacy-list-heading">${places.length?`Nearest ${places.length} pharmacies`:'Nearby pharmacies'}</div><ol class="assistant-pharmacy-list">${places.map((p,i)=>`<li data-chat-pharmacy-id="${esc(p.id)}"><span class="assistant-pharmacy-rank">${i+1}</span><span class="assistant-pharmacy-place"><strong title="${esc(p.address||map.direction(p))}">${esc(p.name)}</strong></span><span class="assistant-pharmacy-distance">${p.distance.toFixed(1)} km</span></li>`).join('')}</ol>${places.length?'':'<p class="assistant-pharmacy-empty">Open the map to refresh nearby pharmacy locations.</p>'}<div class="assistant-pharmacy-cta">Open Pharmacy Map</div></button><footer class="assistant-pharmacy-source"><span>Within 3 km · straight-line distance${m.updatedAt?`<br>Map data: ${esc(String(m.updatedAt).slice(0,10))}`:''}</span><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a></footer></article></div>`;
  }
  function sendPharmacyPreview(text){
    if(assistantMediaBusy)return showToast('Wait for the current entry to finish saving.');
    const data=pharmacyPreviewData(),previous=JSON.parse(JSON.stringify(state)),previousActive=activeSession,previousView=view,session=ensureSession();
    const turn='turn-'+(crypto.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2)),at=now().toISOString();
    const summary=`Pharmacy Map search center: ${data.center.name}, ${data.center.city}, ${data.center.line} (${data.center.lat}, ${data.center.lon}). Map data as of ${data.updatedAt||'the available snapshot'}. Nearest pharmacies by straight-line distance within 3 km:\n`+data.pharmacies.map((p,i)=>`${i+1}. ${p.name}, ${p.distance.toFixed(1)} km, ${p.address||window.JinqiaoPharmacies.direction(p)} (${p.lat}, ${p.lon}).`).join('\n')+'\nThese are public map locations, not medication stock or opening-hour confirmation.';
    session.messages.push({role:'user',text,aiTurnId:turn,aiStatus:'answered'},{id:'pharmacy-'+turn,role:'bot',kind:'pharmacyPreview',provider:'local-service',aiReplyTo:turn,at,...data,parts:[{text:summary}]});session.updated=at;
    if(!save()){state=previous;activeSession=previousActive;view=previousView;return;}
    closeModal();view='chat';care?.clearComposer();render();scrollToPharmacyCard('pharmacy-'+turn);
  }
  function scrollToPharmacyCard(id){requestAnimationFrame(()=>$$('[data-chat-pharmacy-map]').find(el=>el.dataset.chatPharmacyMap===id)?.closest('.message')?.scrollIntoView({block:'start'}));}
  function openChatPharmacyMap(cardId){
    const session=state.sessions.find(s=>s.messages.some(m=>m.id===cardId&&m.kind==='pharmacyPreview'));if(session){activeSession=session.id;state.activeSessionId=session.id;if(!save())return;}
    try{if(window.parent!==window&&typeof window.parent.getMianbaoPharmacyPreview==='function'){window.parent.postMessage({type:'mianbao-open-pharmacy',cardId},location.origin);return;}}catch{}
    location.assign('../?entry=pharmacy&v=chat-pharmacy-20261202');
  }
  function renderMessage(m){
    if(m.aiError){const partial=m.provider==='deepseek'?(m.parts||[]).map(p=>p.text||'').join('\n\n'):'';return `<div class="message"><span class="bot-dot"><img src="assets/mianbao-guide-red.png" alt="Mianbao"></span><div class="bubble assistant-reply-error" data-ai-reply-to="${esc(m.aiReplyTo)}">${partial?`<small class="assistant-ai-label">AI-generated · Incomplete</small><p class="assistant-stream-text">${esc(partial)}</p>`:''}<p role="status">${esc(m.errorMessage||(!partial&&m.parts?.[0]?.text)||'Mianbao could not reply. Please retry.')}</p><button type="button" class="inline-action" data-ai-retry="${esc(m.aiReplyTo)}">Retry reply</button></div></div>`;}
    if(m.kind==='pharmacyPreview')return pharmacyPreviewMarkup(m);
    const media=mediaMessageMarkup(m);if(media!==null)return media;
    if(care&&m.kind)return care.message(m);
    if(m.role==='user')return `<div class="message user"><div class="bubble">${esc(m.text)}</div></div>`;
    return `<div class="message"><span class="bot-dot"><img src="assets/mianbao-guide-red.png" alt="Mianbao"></span><div class="bubble ${m.provider==='deepseek'?'assistant-ai-response':''}" data-ai-reply-to="${esc(m.aiReplyTo||'')}" aria-busy="${Boolean(m.aiStreaming)}">${m.provider==='deepseek'?`<small class="assistant-ai-label">AI-generated${m.needsClarification?' · A quick clarification':''}</small>`:''}${(m.parts||[]).map(p=>`<p ${m.provider==='deepseek'?'class="assistant-stream-text" data-ai-stream-text':''}>${p.title?`<span class="bubble-title">${esc(p.title)}</span><br>`:''}${esc(p.text)}</p>`).join('')}${m.aiStreaming?`<div class="assistant-stream-controls"><span class="assistant-stream-status" role="status">${m.parts?.[0]?.text?'Generating…':'Connecting to Mianbao…'}</span><button type="button" class="inline-action" data-ai-stop="${esc(m.aiReplyTo)}">Stop generating</button></div>`:''}${(m.actions||[]).filter(a=>a.action!=='ae').map(a=>`<button class="inline-action" data-action="${a.action}">${icon(a.icon||'card')}${esc(a.label)}</button>`).join('')}${!m.aiStreaming&&m.suggestedQuestions?.length?questionSuggestionsMarkup(m.suggestedQuestions):''}</div></div>`;
  }
  function renderChat({preserveScroll=false}={}){
    const body=$('#appBody'),previousScroll=body.scrollTop,nearBottom=body.scrollHeight-body.scrollTop-body.clientHeight<120,startAtTop=openingView||view==='home';
    const session=state.sessions.find(s=>s.id===activeSession),hasStreaming=session?.messages.some(m=>m.aiStreaming);
    body.innerHTML=`<div class="conversation" aria-live="polite">${homeMarkup()}${session?.messages.map(renderMessage).join('')||''}${care?care.flowMarkup(session):''}${typing&&!hasStreaming?`<div class="message"><span class="bot-dot"><img src="assets/mianbao-guide-red.png" alt="Mianbao"></span><div class="bubble typing-dot">Mianbao is preparing a reply...</div></div>`:''}</div>`;
    care?.updateComposer();
    requestAnimationFrame(()=>{care?.hydrate();body.scrollTop=preserveScroll&&!nearBottom?previousScroll:startAtTop?0:body.scrollHeight;});
  }
  function serviceMarkup(){
    const submitted=state.enrollment!=='unsubmitted';
    const ss=[...state.sessions].sort((a,b)=>new Date(b.updated)-new Date(a.updated));
    const orders=visibleOrders().slice().reverse();
    return `<div class="profile-card"><span class="profile-avatar">${icon('user')}</span><div class="profile-info"><h3>${submitted?esc(mask(state.patient.name)):'Patient profile not created yet.'}</h3><small>${submitted?`${state.patient.gender} · ${state.patient.age} years`:'Complete your profile to get started.'}</small></div>${submitted?`<span class="profile-tag">${patientEnrolled()?'Enrolled':state.enrollment==='supplement'?'Additional documents needed':'Enrollment pending'}</span>`:'<button class="inline-action" data-action="enroll">Create profile</button>'}</div><section class="service-section"><h3>Past conversations <span class="section-count">last12 months</span></h3>${ss.slice(0,historyLimit).map(s=>{const user=s.messages.filter(m=>m.role==='user').at(-1);const bot=s.messages.filter(m=>m.role==='bot').at(-1);return `<button class="history-card" data-session="${esc(s.id)}"><time>${dateLabel(s.updated)}</time><strong>${esc(user?.text||(user?.kind==='demoChatImage'?'Sent an image.':'New question'))}</strong><p>${esc(bot?.parts?.at(-1)?.text||bot?.text||bot?.title||(bot?.kind==='articles'?'Health articles selected by Mianbao.':bot?.kind==='demoMediaIntent'?(bot.intent==='journey'?'Confirm voice symptom entry':'Confirm benefit application'):bot?.kind==='nativeJourneySaved'?'Symptom entry saved.':'No reply yet'))}</p></button>`;}).join('')||'<p class="quiet-note">No conversations yet. Ask the assistant your first question.</p>'}${ss.length>historyLimit?'<button class="load-more" data-action="loadMore">Load more conversations</button>':'<p class="quiet-note">All conversations shown.</p>'}</section><section class="service-section"><h3>Benefit records <span class="section-count">${orders.length} applications</span></h3>${orders.map(o=>`<button class="record-card" data-order="${esc(o.id)}"><div class="record-top"><strong>${o.type==='direct'?'Direct-payment application':'Reimbursement application'}</strong>${tag(mappedOrder(o).label,mappedOrder(o).tone)}</div><p>Application date：${dateLabel(o.date)}</p><p>Application ID：${esc(o.id)}</p><p>Applicant：${esc(mask(o.name))}${o.proxy?'（collected on behalf)':''}</p></button>`).join('')||'<div class="detail-card"><p class="quiet-note">No benefit applications yet.</p><button class="secondary-button" data-action="payment">View patient benefit plan</button></div>'}</section><section class="service-section"><h3>Common features</h3><div class="service-functions"><button data-action="call">${icon('phone')}Support</button><button data-action="education">${icon('layers')}Health Articles</button></div></section>`;
  }
  function render(){
    $('#device').dataset.view='chat';
    $('#appLogo').hidden=false;
    $('#headerTitle').textContent='Ask Mianbao';
    $('#headerBadge').textContent='Narcolepsy Home';
    $('#chatBottom').hidden=false;
    renderChat();renderPayment();
  }
  function openService(){historyLimit=3;care.openPanel('My services',serviceMarkup(),'','service');}
  function setEnrollment(value){
    state.enrollment=value;
    if(value==='orderRejected')state.code='15';else if(value==='orderReview')state.code='10';else if(value==='approved')state.code='20';else if(value==='noApplication')state.code='00';
    syncLatest();closeModal();render();
  }
  function setOrderStatus(value){
    state.code=value;
    state.enrollment=value==='00'?'noApplication':value==='15'?'orderRejected':['10','20-pharmacy','21'].includes(value)?'orderReview':'approved';
    syncLatest();closeModal();render();
  }
  function ensureSession(force=false){
    if(force)activeSession=null;
    if(activeSession&&state.sessions.some(s=>s.id===activeSession)){const selected=state.sessions.find(s=>s.id===activeSession);if(now()-new Date(selected.updated)<3*86400000)return selected;activeSession=null;force=true;}
    const recent=state.sessions.filter(s=>!s.id.startsWith('sample-')).sort((a,b)=>new Date(b.updated)-new Date(a.updated))[0];
    if(!force&&recent&&now()-new Date(recent.updated)<3*86400000){activeSession=recent.id;state.activeSessionId=recent.id;return recent;}
    const s={id:'session-'+(crypto.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2)),updated:now().toISOString(),messages:[]};state.sessions.unshift(s);activeSession=s.id;state.activeSessionId=s.id;return s;
  }
  function faqAnswer(text){
    text=text.toLowerCase();
    const ae=/(?:medication|medicine|drug|injection).*(?:unwell|rash|dizz|nausea|vomit|allergy)|adverse (?:event|reaction)|side effects?/i.test(text);
    if(/suicide|self-harm|overdose|double dose|increase dose/.test(text))return {role:'bot',parts:[{title:'Professional confirmation needed.',text:'This question concerns medication or personal safety. This assistant cannot give individual treatment instructions. Contact your doctor or professional support. In an emergency, contact local emergency services.'}],actions:[{label:'Contact professional support',action:'call',icon:'phone'}],intent:'Sensitive intent check'};
    if(/insult|abuse|sexual content|gambling/.test(text))return {role:'bot',parts:[{text:'Please use respectful language and ask about the condition, medication or patient benefits.'}],intent:'Sensitive language check (local sample).'};
    const payment=/benefit|payment|reimburse|financial|apply|application|insurance|review|enroll|reject|document|cost|claim/.test(text);
    const drug=/medication|medicine|drug|dose|missed|storage|effectiveness|side effect|adverse reaction/.test(text)&&!/pharmacy/.test(text)||ae;
    const disease=/nt1|narcolepsy|sleepiness|symptom|condition|cause|recurrence|daily life|diet|test|diagnos/.test(text);
    const pharmacy=/pharmacy|pharmacies|buy medication|buy medicine/.test(text);
    let parts=[],actions=[],intents=[];
    if(drug){intents.push('About medication');parts.push({title:'Medication questions',text:ae?'If you feel unwell after taking medication, contact your doctor or pharmacist and describe what happened and what you took.':'Here is the sample medication information. The full service will use an approved medication knowledge base for indications, dosing, missed doses and storage. This version does not give medication or dose recommendations.'});}
    if(disease){intents.push('About narcolepsy');parts.push({title:`${DISEASE} information`,text:'A relevant knowledge category has been matched. The full service will provide approved information about the condition, symptoms, tests and daily management. This illustrates information retrieval and answers. Do not use it to diagnose a condition or choose treatment.'});}
    if(payment){intents.push('About patient benefits');parts.push({title:'Patient benefit services',text:/reject|add|document/.test(text)?'Open the benefit progress card to see the review outcome and reason. If documents are rejected, choose Re-upload to provide updated documents and resubmit.':'Sample flow: apply for enrollment. → Submit information → Approved → Apply for direct payment or reimbursement. Open the card below to view your status. Eligibility, coverage and amounts depend on the official program rules.'.replace('eligibility','Eligibility')});actions.push({label:'View benefit progress',action:'payment'});}
    if(pharmacy){intents.push('Service questions');parts.push({title:'Service entry updated',text:'Use Record Symptoms on the home screen to add photos or voice notes. Partner pharmacy details for direct payment remain in the application details.'});actions.push({label:'Record Symptoms',action:'recordJourney',icon:'doc'});}
    if(/support|hotline|customer service/.test(text)){parts.push({title:'Human support',text:'Choose the button below to view the WeCom support QR code and add a support contact.'});actions.push({label:'Contact support',action:'call',icon:'phone'});intents.push('Service questions');}
    if(!parts.length)return {role:'bot',parts:[{text:`I can help you explore ${DISEASE}, medication questions and patient benefit services. This question is outside the current knowledge base. Try a related question or contact support.`}],actions:[{label:'Contact support',action:'call',icon:'phone'}],intent:'Unknown intent · Fixed response'};
    return {role:'bot',parts,actions,intent:[...new Set(intents)].join(' + ')};
  }
  function questionSuggestions(text){
    const groups=/payment|benefit|appl|reimburse|claim|document|enroll|review/i.test(text)?['How do I check my benefit application status?','Which documents are needed for a benefit application?','How do direct payment and reimbursement differ?']:/medication|medicine|drug|take|missed/i.test(text)?['What should I know about taking medication?','What should I discuss with my doctor if I feel unwell after taking medication?','How do I check my benefit application status?']:['What are the symptoms of narcolepsy?','What should I know about daily life with narcolepsy?','How do I apply for patient benefits?'];
    const pool=[...groups,'Which documents are needed for a benefit application?','What should I ask my doctor about persistent daytime sleepiness?','What should I know about taking medication?'];
    return [...new Set(pool)].filter(q=>q!==text).slice(0,3);
  }
  function questionSuggestionsMarkup(questions){
    questions=window.mianbaoAi?.allowedSuggestedQuestions?.(questions)||[];if(!questions.length)return '';
    return `<section class="assistant-followup" aria-label="You may want to ask"><h4>${icon('star')}You may want to ask</h4>${questions.slice(0,3).map(q=>`<button type="button" data-question="${esc(q)}"><span>${esc(q)}</span><span aria-hidden="true">›</span></button>`).join('')}</section>`;
  }
  async function answerWithAi(session,user,replacing=null){
    const revision=++aiRevision,controller=new AbortController();aiController=controller;typing=true;user.aiStatus='pending';
    const answer={role:'bot',provider:'deepseek',aiReplyTo:user.aiTurnId,aiStreaming:true,parts:[{text:''}],suggestedQuestions:[]},index=replacing?session.messages.indexOf(replacing):-1;
    if(index>=0)session.messages[index]=answer;else session.messages.push(answer);
    let checkpointTimer=null,paintFrame=null,checkpointBlocked=false;
    const active=()=>revision===aiRevision&&state.sessions.includes(session);
    function paint(){paintFrame=null;if(!active()||view!=='chat'||activeSession!==session.id)return;const node=$$('[data-ai-reply-to]').find(el=>el.dataset.aiReplyTo===user.aiTurnId),text=node?.querySelector('[data-ai-stream-text]');if(!text)return;const body=$('#appBody'),nearBottom=body.scrollHeight-body.scrollTop-body.clientHeight<120;text.textContent=answer.parts[0].text;const status=node.querySelector('.assistant-stream-status');if(status)status.textContent=answer.parts[0].text?'Generating…':'Connecting to Mianbao…';if(nearBottom)body.scrollTop=body.scrollHeight;}
    function delta(text){if(!active())return;answer.parts[0].text=text;if(!paintFrame)paintFrame=requestAnimationFrame(paint);if(!checkpointTimer&&!checkpointBlocked)checkpointTimer=setTimeout(()=>{checkpointTimer=null;if(active())checkpointBlocked=!save();},350);}
    renderChat();
    try{
      if(!save())throw new Error('The reply could not be saved. Please retry.');
      const result=await window.mianbaoAi.complete(session.messages.slice(0,session.messages.indexOf(user)+1),{signal:controller.signal,onDelta:delta});
      if(!active())return;
      user.aiStatus='answered';const rules=faqAnswer(user.text);Object.assign(answer,{aiStreaming:false,model:result.model,requestId:result.requestId,parts:[{text:result.text}],needsClarification:result.needsClarification,suggestedQuestions:result.suggestedQuestions,actions:result.needsClarification||rules.intent==='Unknown intent · Fixed response'?[]:(rules.actions||[])});session.updated=now().toISOString();save();
    }catch(error){
      if(!active())return;
      const stopped=controller.signal.aborted&&controller.signal.reason==='user-stop';user.aiStatus=stopped?'interrupted':'failed';Object.assign(answer,{aiStreaming:false,aiError:true,aiInterrupted:stopped,errorMessage:stopped?'Generation stopped. You can retry this reply.':error.message||'Mianbao could not reply. Please retry.',suggestedQuestions:[]});save();
    }finally{clearTimeout(checkpointTimer);if(paintFrame)cancelAnimationFrame(paintFrame);if(active()){aiController=null;typing=false;if(view==='chat'&&activeSession===session.id)renderChat({preserveScroll:true});}}
  }
  function retryAiReply(id){
    if(typing)return showToast('Wait for the current reply to finish.');
    const session=state.sessions.find(s=>s.messages.some(m=>m.role==='user'&&m.aiTurnId===id));if(!session)return;
    if(!window.mianbaoAi?.enabled)return showToast('Mianbao is not connected yet.');
    const user=session.messages.find(m=>m.role==='user'&&m.aiTurnId===id),error=session.messages.find(m=>m.aiError&&m.aiReplyTo===id);activeSession=session.id;view='chat';answerWithAi(session,user,error);
  }
  function sendQuestion(text){
    text=text.trim();if(!text)return;if(typing)return showToast('Processing your last question. Please wait.');if(care?.interceptText(text))return;
    if(/^(?:pharmacy(?:\s+map)?|pharmacies)[.!?]*$/i.test(text))return sendPharmacyPreview(text);
    closeModal();view='chat';const session=ensureSession(),updated=session.updated,user={role:'user',text,aiTurnId:'turn-'+(crypto.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2))};session.messages.push(user);session.updated=now().toISOString();
    if(!save()){session.messages.pop();session.updated=updated;return;}care?.clearComposer();render();
    if(window.mianbaoAi?.enabled){answerWithAi(session,user);return;}
    typing=true;renderChat();replyTimer=setTimeout(()=>{const answer=faqAnswer(text);answer.suggestedQuestions=questionSuggestions(text);answer.aiReplyTo=user.aiTurnId;answer.provider='demo';session.messages.push(answer);typing=false;save();if(view==='chat'&&activeSession===session.id)renderChat();},550);
  }
  document.addEventListener('click',event=>{const button=event.target.closest('[data-ai-retry]');if(button)retryAiReply(button.dataset.aiRetry);const stop=event.target.closest('[data-ai-stop]');if(stop&&typing)aiController?.abort('user-stop');});
  window.addEventListener('pagehide',()=>{cancelAiReply();clearTimeout(replyTimer);});
  let paymentPageActive=false,paymentPageStack=[],paymentPageFocus=null;
  function renderPaymentPage(title,body,footer='',kind='payment'){
    if(!paymentPageActive){
      care.beforeNavigate();closeModal();paymentPageActive=true;paymentPageFocus=document.activeElement;
      $('#device').classList.add('assistant-payment-page-active');
      window.parent.postMessage({type:'mianbao-payment-page-state',open:true},location.origin);
    }
    const entry={title,body,footer,kind,orderId:selectedOrderId,scrollTop:0};
    if(paymentPageStack.length)paymentPageStack.at(-1).scrollTop=$('#assistantPaymentPage .assistant-payment-body')?.scrollTop||0;
    if(kind==='success'||(kind==='payment'&&paymentPageStack.at(-1)?.kind==='success'))paymentPageStack=[];
    if(paymentPageStack.at(-1)?.kind===kind)paymentPageStack[paymentPageStack.length-1]=entry;else paymentPageStack.push(entry);
    paintPaymentPage(entry);
  }
  function paintPaymentPage(entry){
    const page=$('#assistantPaymentPage');page.hidden=false;
    page.innerHTML=`<header class="assistant-payment-header"><button type="button" data-payment-page-back aria-label="Back">${icon('back')}</button><h2 tabindex="-1">${esc(entry.title)}</h2></header><div class="assistant-payment-body sheet-body">${entry.body}</div>${entry.footer?`<footer class="assistant-payment-footer">${entry.footer}</footer>`:''}`;
    page.querySelector('.assistant-payment-body').scrollTop=entry.scrollTop||0;
    page.querySelector('h2').focus({preventScroll:true});
  }
  function closePaymentPage(){
    if(!paymentPageActive)return;
    paymentPageActive=false;paymentPageStack=[];pendingDraft=null;
    $('#assistantPaymentPage').hidden=true;$('#assistantPaymentPage').innerHTML='';$('#device').classList.remove('assistant-payment-page-active');
    window.parent.postMessage({type:'mianbao-payment-page-state',open:false},location.origin);
    render();if(paymentPageFocus?.isConnected)paymentPageFocus.focus({preventScroll:true});paymentPageFocus=null;
  }
  function backPaymentPage(){
    if(paymentPageStack.length<2)return closePaymentPage();
    paymentPageStack.pop();const entry=paymentPageStack.at(-1);selectedOrderId=entry.orderId;
    if(entry.kind==='payment'){if(selectedOrderId)openOrder();else openEmptyPayment();}else paintPaymentPage(entry);
  }
  function openSheet(title,body,footer='',kind='generic'){
    if(paymentPageActive)return renderPaymentPage(title,body,footer,kind);
    if(assistantWorkflowMode==='payment')return renderAssistantWorkflow(title,body,footer,'payment');
    return care.openPanel(title,body,footer,kind);
  }
  function closeModal(){if(!closeAssistantWorkflow())return;modalKind='';$('#modalRoot').innerHTML='';if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});lastFocus=null;}
  function openBenefitIntroduction(){renderPaymentPage('Patient Benefits',window.MianbaoBenefitsView.markup({assetBase:'../',status:assistantPaymentMeta().tag}),window.MianbaoBenefitsView.footer(),'benefitIntroduction');}
  function handleBenefitIntent(intent){
    if(intent==='orders')return openPayment();
    if(intent==='pharmacy'){window.parent.postMessage({type:'mianbao-open-pharmacy'},location.origin);return;}
    if(intent==='hotline')return openSheet('Program helpline',`<div class="call-content"><h4>400-962-2181</h4><p>09:00–21:00 daily, excluding public holidays.</p><a class="primary-button" href="tel:4009622181">Call helpline</a></div>`,'','benefitHotline');
    if(intent==='enroll'){if(patientEnrolled()){showToast('You are already enrolled. View your application progress.');return openPayment();}if(!paymentPageActive)openBenefitIntroduction();return openEnrollment();}
    if(intent==='apply'){if(!paymentPageActive)openBenefitIntroduction();if(!patientEnrolled())return openPayment();const block=aidBlock(false);if(block){showToast(block);return openPayment();}return openApplication(false);}
  }
  document.addEventListener('click',event=>{const button=event.target.closest('[data-benefit-intent]');if(button)handleBenefitIntent(button.dataset.benefitIntent)});
  function openPayment(orderId){
    if(!paymentPageActive){care.beforeNavigate();closeModal();renderPaymentPage('Patient Benefits','','','payment');}
    if(orderId){selectedOrderId=orderId;return openOrder();}
    if(state.enrollment==='enrollReview'){paymentPageStack=[];return openSheet('Benefit enrollment progress',`<div class="empty-state"><div class="empty-icon">${icon('shield')}</div><h4>Enrollment under review</h4><p>Your documents have been received. Please wait for the review outcome.</p></div>`,'','enrollmentReview');}
    if(!patientEnrolled()){paymentPageStack=[];return openEnrollment();}
    const orders=visibleOrders();selectedOrderId=orders.at(-1)?.id;
    if(!orders.length)return openEmptyPayment();
    openOrder();
  }
  function openEmptyPayment(){
    openSheet('Benefit application details',`<div class="empty-state"><div class="empty-icon">${icon('card')}</div><h4>No patient benefit applications yet.</h4><p>You have joined ${PROJECT}<br>Complete these steps to start your benefit application.</p></div><div class="guide"><h4>Application guide</h4>${[['Choose payment option','Use direct payment at a partner pharmacy, or submit an invoice for reimbursement.'],['Submit documents','Complete the application and upload a prescription and supporting documents.'],['View review progress','The review outcome will appear in your progress card and service records.']].map(([t,p],i)=>`<div class="guide-step"><span class="step-num">${i+1}</span><div><strong>${t}</strong><p>${p}</p></div></div>`).join('')}</div>`,`<button class="primary-button" data-action="apply">Submit benefit application</button>`,'payment');
  }
  function orderMaterial(o,kind){const exists=kind==='prescription'?!!o.rx:!!o.invoice,name=kind==='prescription'?'Prescription':'Invoice';const sample=o.id.startsWith('PAP-DEMO-2026')&&!o.rx&&!o.updated;if(exists||sample)return `<button class="doc-thumb" data-doc="${kind}">${icon('doc')}${sample?'Sample': 'Uploaded'} ${name} · View</button>`;return `<span class="doc-thumb missing-material">${icon('doc')}${name}: Not uploaded</span>`;}
  function aidBlock(reupload=false,id=selectedOrderId){if(!patientEnrolled())return 'Complete enrollment before applying for benefits.';const pending=state.orders.find(o=>['10','20-pharmacy'].includes(o.code));if(pending)return 'An application is already under review. Check its progress first.';if(reupload&&!state.orders.some(o=>o.id===id&&o.code==='15'))return 'This application does not need additional documents. Refresh the details.';return '';}
  function orderTimeline(o){
    const s=mappedOrder(o);
    const list=o.type==='direct'?[['Documents under review','Your documents have been received and are under review. Please wait for the outcome.'],['Documents approved. Please visit the pharmacy to pay and collect.','Your documents have been approved. Please visit the listed pharmacy to collect your medication.'],['Collected; awaiting pharmacy documents.','Medication has been collected. The pharmacist will upload follow-up documents.'],['Completed','This application is complete.']]:[['Documents under review','Your documents have been received and are under review. Please wait for the outcome.'],['Documents approved; claim pending.','Documents approved. Please wait for claim processing.'],['Completed','This application is complete.']];
    if(s.failed)list[0]=['Document review failed','The documents were not approved. Reason: the prescription image is unclear. Please upload complete, clear documents again.'];
    if(o.code==='20-pharmacy')list[1]=['Awaiting pharmacy review','Your documents are awaiting pharmacy review. Please watch for updates.'];
    if(s.claimFailed)list[1]=['Claim unsuccessful','The claim was unsuccessful. Contact support for help.'];
    return `<div class="timeline"><h4>Review milestones</h4>${list.map(([t,p],i)=>`<div class="timeline-step ${i<s.phase?'done':i===s.phase?(s.failed||s.claimFailed?'failed':'current'):'future'}"><span class="node"></span><div><strong>${t}</strong>${i<=s.phase?`<p>${p}</p>${i===s.phase&&o.type==='direct'&&s.phase===1&&!s.review?'<button class="inline-action" data-action="orderPharmacy">View collection pharmacy</button>':''}${i===s.phase&&s.claimFailed?'<button class="inline-action" data-action="call">Contact support</button>':''}<time>${dateLabel(o.date)}</time>`:''}</div></div>`).join('')}</div>`;
  }
  function openOrder(){
    const orders=visibleOrders();const o=orders.find(o=>o.id===selectedOrderId);if(!o){if(selectedOrderId)return openSheet('Application records are unavailable.','<div class="call-content"><h4>This application could not be found.</h4><p>This application may not exist or may not be visible in its current state. Check your benefit records.</p></div>','<button class="primary-button" data-action="myService">View my services</button>','missingOrder');return openEmptyPayment();}selectedOrderId=o.id;
    const s=mappedOrder(o);const row=(label,val)=>`<div class="detail-row"><span>${label}</span><span>${val}</span></div>`;
    const data=o.type==='direct'?row('Application date',dateLabel(o.date))+row('Medication quantity',`${o.quantity||1} boxes (sample)`)+row('Application type','Direct payment')+row('Pharmacy name','Yikang Specialist Pharmacy · Jing’an branch (sample)')+row('Pharmacy address','128 Example Road, Jing’an, Shanghai (fictional)')+row('Contact details','Not configured · Sample pharmacy'):row('Insured person',esc(mask(o.name))+(o.proxy?'（collected on behalf)':''))+row('Bank','Sample bank')+row('Bank card number','6225 **** **** 1938')+row('Benefit amount','<span class="money">¥ 3,870.00（sample)</span>')+row('Application type','Reimbursement');
    const review=!!state.orders.find(v=>['10','20-pharmacy'].includes(v.code));
    const footer=s.failed?`<button class="primary-button" data-action="reupload" ${review?'disabled':''}>${review?'Another application is under review. Please wait.':'Re-upload'}</button>`:`<button class="primary-button" data-action="apply" ${review?'disabled':''}>${review?'An application is under review. Please wait.':'Start a new application'}</button>`;
    openSheet('Benefit application details',`<div class="order-tabs">${orders.map(v=>`<button class="order-tab ${v.id===o.id?'active':''}" data-switch-order="${esc(v.id)}">${dateLabel(v.date)} · ${mappedOrder(v).label}</button>`).join('')}</div><div class="detail-card"><h4>Service status ${tag(s.label,s.tone)}</h4>${row('Application ID',esc(o.id))}${data}<div class="doc-grid">${orderMaterial(o,'prescription')}${orderMaterial(o,'invoice')}</div></div>${orderTimeline(o)}`,footer,'payment');
    requestAnimationFrame(()=>$('.order-tab.active')?.scrollIntoView({block:'nearest',inline:'end'}));
  }
  function draftFor(kind){
    const o=state.orders.find(o=>o.id===selectedOrderId);
    return {kind,name:state.patient.name,age:state.patient.age,gender:state.patient.gender,type:o&&kind==='reupload'?o.type:state.type,rx:null,invoice:null};
  }
  function openEnrollment(){
    pendingDraft=draftFor('enroll');
    const supplement=state.enrollment==='supplement';const rejected=state.enrollment==='enrollRejected';
    openSheet(supplement?'Add enrollment documents':rejected?'Edit enrollment details':'Apply for the Patient Benefit Program.',`<div class="form-banner">${rejected?'Rejection reason (sample): diagnostic documents are incomplete. Update and resubmit.':supplement?'Add diagnostic documents to complete this enrollment application.':`Welcome to ${PROJECT}。This is a sample enrollment form.`}</div><form id="enrollmentForm" novalidate><label class="form-field"><span>Patient’s name *</span><input name="patientName" maxlength="12" value="${state.enrollment==='unsubmitted'?'':esc(state.patient.name)}" placeholder="Enter a sample name" required></label><label class="form-field"><span>Sample ID number *</span><input name="demoIdentity" maxlength="18" inputmode="numeric" value="310000199404120020" placeholder="18-digit sample number"><small>The sample ID illustrates age and gender calculations. Do not enter a real national ID number.</small></label><div class="button-row"><label class="form-field"><span>Age (calculated)</span><input name="age" value="32" readonly></label><label class="form-field"><span>Gender (calculated)</span><input name="gender" value="Female" readonly></label></div><label class="form-field"><span>Condition</span><input value="${DISEASE}" readonly></label><label class="form-field"><span>Diagnostic documents *</span><label class="upload-box">${icon('upload')}<span id="rxUploadLabel">Upload a sample image or use the example document.</span><input name="rxFile" type="file" accept="image/*"></label></label><button class="secondary-button" type="button" data-action="sampleRx">Use sample diagnostic document</button><label class="consent"><input type="checkbox" name="consent">I have checked the information in this application.</label><div id="formErrors" role="alert"></div></form>`,`<button class="primary-button" data-submit="enrollmentForm">Submit enrollment</button>`,'enroll');
  }
  function openApplication(reupload=false){
    pendingDraft=draftFor(reupload?'reupload':'apply');
    renderApplicationForm();
  }
  function renderApplicationForm(){
    const d=pendingDraft;
    openSheet(d.entryFromImage==='claim'?'Submit a claim':d.entryFromImage==='benefit'?'Patient benefit application':d.kind==='reupload'?'Re-upload application documents':'Apply for patient benefits',`<div class="form-banner">${d.kind==='reupload'?'Upload clear, complete documents and resubmit.':'Choose a payment option and upload supporting documents. You can check review progress after submission.'}</div><form id="applicationForm" novalidate><label class="form-field"><span>Payment option</span><select name="paymentType">${d.entryFromImage==='claim'?'':`<option value="direct" ${d.type==='direct'?'selected':''}>Direct payment · Use at a partner pharmacy.</option>`}<option value="reimburse" ${d.type==='reimburse'?'selected':''}>Reimbursement · Submit invoice application</option></select></label><label class="form-field"><span>Applicant</span><input value="${esc(mask(state.patient.name))}" readonly></label>${d.type==='direct'?'<label class="form-field"><span>Partner pharmacy</span><select name="pharmacy"><option>Yikang Specialist Pharmacy · Jing’an branch (sample)</option><option>Huimin Pharmacy · Xuhui branch (sample)</option></select></label><label class="form-field"><span>Medication quantity *</span><input name="quantity" type="number" min="1" max="99" value="1"></label>':'<label class="form-field"><span>Receiving bank</span><input value="Sample bank" readonly></label><label class="form-field"><span>Receiving account</span><input value="6225 **** **** 1938（sample)" readonly></label>'}<label class="form-field"><span>Prescription document *</span><label class="upload-box">${icon('upload')}<span id="rxUploadLabel">${d.rx?'Sample prescription is ready.':'Upload a sample image or use the example prescription.'}</span><input name="rxFile" type="file" accept="image/*"></label></label>${d.type==='reimburse'?`<label class="form-field"><span>Invoice document *</span><label class="upload-box">${icon('upload')}<span id="invoiceUploadLabel">${d.invoice?'Sample invoice is ready.':'Upload a sample invoice or use the example document.'}</span><input name="invoiceFile" type="file" accept="image/*"></label></label>`:''}<button class="secondary-button" type="button" data-action="sampleAll">Use all sample documents</button><label class="consent"><input type="checkbox" name="consent">I understand that this is a sample application and no actual payment or insurance claim will occur.</label><div id="formErrors" role="alert"></div></form>`,`<button class="primary-button" data-submit="applicationForm">${d.kind==='reupload'?'Resubmit application':'Submit benefit application'}</button>`,'apply');
  }
  function handleForm(id){
    const form=$('#'+id);if(!form)return;const fd=new FormData(form);let errors=[];
    if(id==='enrollmentForm'){
      if(!String(fd.get('patientName')).trim())errors.push('Enter the patient’s name.');
      if(!parseIdentity(String(fd.get('demoIdentity'))))errors.push('Enter an ID with a valid birth date:18-digit sample number');
    }
    if(!pendingDraft.rx)errors.push('Upload documents or choose examples.');
    if(id==='applicationForm'&&pendingDraft.type==='reimburse'&&!pendingDraft.invoice)errors.push('Choose an invoice document.');
    if(id==='applicationForm'&&pendingDraft.type==='direct'){const q=Number(fd.get('quantity'));if(!Number.isInteger(q)||q<1||q>99)errors.push('Medication quantity must be1–99 as a whole number');}
    if(!fd.get('consent'))errors.push('Select the sample confirmation.');
    if(errors.length){$('#formErrors').innerHTML=errors.map(e=>`<p class="form-error">${e}</p>`).join('');$('.sheet-body').scrollTop=$('.sheet-body').scrollHeight;return;}
    if(id==='enrollmentForm'){
      state.patient={name:String(fd.get('patientName')).trim(),age:Number(fd.get('age')),gender:String(fd.get('gender'))};state.enrollment='enrollReview';save();render();
      openSheet('Enrollment submitted',`<div class="success-view"><div class="success-illustration">${icon('check')}</div><h4>Information received</h4><p>Your enrollment documents are under review.<br>The review outcome will appear in the home progress card.</p></div>`,`<button class="primary-button" data-action="done">View progress</button>`,'success');
    }else{
      const before=JSON.parse(JSON.stringify(state)),oldSelected=selectedOrderId;
      const d=pendingDraft;let o;
      if(d.kind==='reupload')o=state.orders.find(o=>o.id===selectedOrderId);
      if(!o){o={id:'PAP-DEMO-'+Date.now()+'-'+Math.random().toString(36).slice(2,6),date:now().toISOString(),name:state.patient.name,type:d.type,code:'10'};state.orders.push(o);}
      Object.assign(o,{code:'10',date:now().toISOString(),type:d.type,rx:d.rx,invoice:d.invoice,quantity:Number(fd.get('quantity'))||1});
      // When an older rejected order is resubmitted, it becomes the latest order.
      state.orders=state.orders.filter(v=>v.id!==o.id).concat(o);state.enrollment='orderReview';state.type=d.type;state.code='10';selectedOrderId=o.id;if(!save()){state=before;selectedOrderId=oldSelected;$('#formErrors').innerHTML='<p class="form-error">Could not save the application. Your information is kept. Please retry.</p>';return;}render();
      openSheet('Benefit application submitted.',`<div class="success-view"><div class="success-illustration">${icon('check')}</div><h4>Application received and under review.</h4><p>You can check the progress card or benefit records at any time to<br>View the latest status of this application.</p></div><div class="detail-card"><div class="detail-row"><span>Application ID</span><span>${esc(o.id)}</span></div><div class="detail-row"><span>Payment option</span><span>${d.type==='direct'?'Direct payment':'Reimbursement'}</span></div></div>`,`<button class="primary-button" data-action="submittedOrder">View application details</button>`,'success');
    }
  }
  function documentSvg(kind){
    const title=kind==='invoice'?'Benefit application invoice · Sample':kind==='diagnosis'?'Diagnostic documents · Sample':'Prescription document · Sample';
    return `<svg xmlns="http://www.w3.org/2000/svg" width="700" height="860" viewBox="0 0 700 860"><rect width="700" height="860" fill="#fff"/><rect x="32" y="32" width="636" height="796" rx="6" fill="#fff" stroke="#dce5ef" stroke-width="2"/><text x="350" y="103" text-anchor="middle" font-family="sans-serif" font-size="28" fill="#29496d">${title}</text><path d="M70 177h560" stroke="#dce5ef"/><g font-family="sans-serif" font-size="19" fill="#7890ac"><text x="75" y="236">Patient: Lin * Ning (fictional)</text><text x="75" y="283">Condition：${DISEASE}</text><text x="75" y="330">Document ID：DEMO-2026-001</text></g><g stroke="#e5ecf3" stroke-width="2"><path d="M75 390h550M75 448h550M75 506h550M75 564h550M75 622h550"/></g><g transform="rotate(-25 350 440)"><text x="350" y="450" text-anchor="middle" font-family="sans-serif" font-size="72" fill="#cbdcf1" opacity=".65">Sample documents</text></g></svg>`;
  }
  function showDocument(kind){
    const o=state.orders.find(o=>o.id===selectedOrderId);const src=kind==='prescription'?o?.rx:kind==='invoice'?o?.invoice:null;
    if(!src&&!(o?.id.startsWith('PAP-DEMO-2026')&&!o.rx&&!o.updated))return showToast('This document has not been uploaded.');
    openSheet(kind==='invoice'?'Invoice document':'Prescription document',`<img class="inline-document" alt="${kind==='invoice'?'Invoice':'Prescription'}Documents" src="${esc(src||'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(documentSvg(kind)))}">`,'','document');
  }
  const pharmacies=[
    {id:'p1',city:'Shanghai',name:'Yikang Specialist Pharmacy · Jing’an branch',address:'Example Road, Jing’an128 No.',distance:'1.2 km',hours:'09:00–21:00',x:36,y:32},
    {id:'p2',city:'Shanghai',name:'Huimin Pharmacy · Xuhui branch',address:'Demo Road, Xuhui56 No.',distance:'3.6 km',hours:'08:30–20:30',x:65,y:63},
    {id:'p3',city:'Shanghai',name:'Renhe Specialist Pharmacy · Pudong branch',address:'88 Sample Road, Pudong',distance:'5.8 km',hours:'09:00–20:00',x:78,y:21},
    {id:'p4',city:'Beijing',name:'Yikang Specialist Pharmacy · Chaoyang branch',address:'Example Road, Chaoyang101 No.',distance:'2.1 km',hours:'09:00–21:00',x:43,y:33},
    {id:'p5',city:'Hangzhou',name:'Huimin Pharmacy · Xihu branch',address:'66 Sample Road, Xihu',distance:'1.8 km',hours:'08:30–20:00',x:55,y:44},
  ];
  function pharmacyItems(){return pharmacies.filter(p=>p.city===currentCity&&(p.name+p.address).includes(pharmacyQuery));}
  function mapMarkup(items){return `<svg viewBox="0 0 350 180" preserveAspectRatio="none" aria-hidden="true"><rect width="350" height="180" fill="#edf2ef"/><path d="M250 0c-20 40 35 60 20 100s-20 65-6 80" fill="none" stroke="#b7dce9" stroke-width="31"/><path d="M0 45 240 70l110-16M80 0 65 180M160 0 192 180M0 136l350-22M17 0l37 180" fill="none" stroke="#fff" stroke-width="9"/><path d="M0 45 240 70l110-16M80 0 65 180M160 0 192 180M0 136l350-22" fill="none" stroke="#dce5e2" stroke-width="1.5"/><rect x="94" y="77" width="55" height="43" rx="7" fill="#d1e7d3"/><rect x="10" y="63" width="40" height="48" rx="5" fill="#e2e9e3"/><text x="102" y="102" fill="#8db497" font-size="10">City Park</text><text x="298" y="145" fill="#87bac9" font-size="10">River</text></svg>${items.map(p=>`<button class="map-pin ${p.id===selectedPharmacy?'active':''}" style="left:${p.x}%;top:${p.y}%" data-pharmacy="${p.id}" aria-label="Choose${p.name}">${icon('pin')}</button>`).join('')}<span class="map-label">Illustrative map · Distance is sample data.</span><button class="map-location" data-action="locate" aria-label="Use sample location">${icon('location')}</button>`;}
  function pharmacyList(items){return items.map(p=>`<article class="pharmacy-card ${p.id===selectedPharmacy?'selected':''}" data-pharmacy-card="${p.id}"><h4>${p.name}<small>${p.distance}</small></h4><p>${p.city} City${p.address}（fictional)<br>Opening hours ${p.hours} · Partner direct-payment pharmacy (sample).</p><div class="pharmacy-actions"><button data-nav="${p.id}">${icon('location')}Simulate navigation</button><button data-action="pharmacyCall">${icon('phone')}Contact pharmacy</button></div></article>`).join('')||'<div class="empty-state"><h4>No matching pharmacies found.</h4><p>Try another city or pharmacy name.</p></div>';}
  function openPharmacy(){
    const items=pharmacyItems();openSheet('Find direct-payment pharmacies',`<div class="map-toolbar"><select id="citySelect" aria-label="Choose city">${['Shanghai','Beijing','Hangzhou'].map(c=>`<option ${c===currentCity?'selected':''}>${c}</option>`).join('')}</select><input id="pharmacySearch" value="${esc(pharmacyQuery)}" placeholder="Search pharmacy name or address." aria-label="Search pharmacies"></div><div class="map-canvas" id="mapCanvas">${mapMarkup(items)}</div><div id="pharmacyList">${pharmacyList(items)}</div>`,'','pharmacy');
  }
  function refreshPharmacy(){const items=pharmacyItems();$('#mapCanvas').innerHTML=mapMarkup(items);$('#pharmacyList').innerHTML=pharmacyList(items);}
  function openCall(pharmacy=false){
    if(!pharmacy)return openSheet('WeCom support',`<section class="assistant-wecom-card"><div class="assistant-wecom-heading"><img src="assets/mianbao-guide-red.png" alt="Mianbao"><div><h3>Add WeCom support</h3><p>Mianbao helps you put your questions into words.</p></div></div><div class="assistant-wecom-qr"><img src="assets/wecom-qr-placeholder.svg" alt="Sample WeCom support QR code"><span>Sample QR code</span></div><p class="assistant-wecom-hint">Add support for help with patient benefits and using the service.</p></section>`,'','customerService');
openSheet(pharmacy?'Contact sample pharmacy':'Support',`<div class="call-content"><div class="call-circle">${icon('phone')}</div><h4>${pharmacy?'Pharmacy phone number is not configured.':'400Support phone number not configured.'}</h4><p>${pharmacy?'The full version will use pharmacy phone numbers maintained by the service.':'The full version will open your device’s phone dialer.'}<br>This sample does not make real calls.</p></div>`,`<button class="primary-button" data-action="simulateCall">Simulate opening the phone dialer.</button>`,'call');}
  function actions(name,el){
    const map={payment:()=>openBenefitIntroduction(),myService:openService,pharmacy:()=>care.openRecords(),orderPharmacy:()=>{showToast('See this application’s details for the pharmacy and contact information.');},records:()=>care.openRecords(),recordJourney:()=>openNativeJourney(),medications:()=>openNativeMedication(),newMedication:()=>openNativeMedication(),education:()=>care.showEducation(),call:()=>openCall(),pharmacyCall:()=>openCall(true),enroll:()=>paymentPageActive?openEnrollment():care.beginEnrollment(),apply:()=>{if(!paymentPageActive)return care.beginAid(false);const block=aidBlock(false);if(block)return showToast(block);openApplication(false)},reupload:()=>{if(!paymentPageActive)return care.beginAid(true);const block=aidBlock(true);if(block)return showToast(block);openApplication(true)},newChat:startNewConversation,loadMore:()=>{historyLimit+=3;care.openPanel('My services',serviceMarkup(),'','service');},sampleRx:()=>{pendingDraft.rx='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(documentSvg('diagnosis'));$('#rxUploadLabel').textContent='Sample diagnostic document is ready.';},sampleAll:()=>{pendingDraft.rx='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(documentSvg('prescription'));pendingDraft.invoice='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(documentSvg('invoice'));$('#rxUploadLabel').textContent='Sample prescription is ready.';if($('#invoiceUploadLabel'))$('#invoiceUploadLabel').textContent='Sample invoice is ready.';},done:()=>paymentPageActive?openPayment():care.collapsePanel(el.closest('[data-panel-id]')?.dataset.panelId),submittedOrder:openOrder,backToOrder:openOrder,simulateCall:()=>{showToast('Phone dialer simulated. No real call was made.');closeModal();},locate:()=>{currentCity='Shanghai';pharmacyQuery='';selectedPharmacy='p1';openPharmacy();showToast('Using the sample Shanghai location. Device location was not accessed.');}};
    map[name]?.();
  }
  document.addEventListener('click',e=>{
    const el=e.target.closest('button,[data-dismiss]');if(!el)return;
    if(el.hasAttribute('data-chat-pharmacy-map')){openChatPharmacyMap(el.dataset.chatPharmacyMap);return;}
    if(el.hasAttribute('data-payment-page-back')){backPaymentPage();return;}
    if(el.dataset.dismiss){closeModal();return;}
    if(el.dataset.action)actions(el.dataset.action,el);
    if(el.dataset.question)sendQuestion(el.dataset.question);
    if(el.dataset.order)openPayment(el.dataset.order);
    if(el.dataset.switchOrder){selectedOrderId=el.dataset.switchOrder;openOrder();}
    if(el.dataset.session){const history=state.sessions.find(s=>s.id===el.dataset.session);if(history)care.openPanel('Conversations · '+dateLabel(history.updated),history.messages.filter(m=>m.kind!=='appPanel').map(renderMessage).join('')||'<p>This conversation has no messages yet.</p>','','history');}
    if(el.dataset.doc)showDocument(el.dataset.doc);
    if(el.dataset.submit){handleForm(el.dataset.submit);}
    if(el.dataset.pharmacy){selectedPharmacy=el.dataset.pharmacy;refreshPharmacy();$(`[data-pharmacy-card="${selectedPharmacy}"]`)?.scrollIntoView({behavior:'smooth',block:'nearest'});}
    if(el.dataset.nav){const p=pharmacies.find(p=>p.id===el.dataset.nav);openSheet('Directions · Sample',`<div class="call-content"><div class="call-circle">${icon('map')}</div><h4>${p.name}</h4><p>Sample location → ${p.city} City${p.address}<br>Sample distance ${p.distance} · Estimated 15 min<br>The full version will open a map navigation app.</p></div>`,`<button class="primary-button" data-action="pharmacy">Back to pharmacy search</button>`,'nav');}
    if(el.dataset.type){state.type=el.dataset.type;if(!statusOptions[state.type].some(([v])=>v===state.code))state.code='20';syncLatest();closeModal();render();}
    if(el.dataset.demo){
      if(mobilePanelOverlay)closeMobilePanel();
      const sample={multi:`What should I know about narcolepsy medication, and how do I apply for benefits?`,unknown:'Show me today’s stock prices.'};
      if(el.dataset.demo==='link'){view='home';state.enrollment='approved';state.code='20';syncLatest();render();openPayment(latest().id);showToast('Opened the selected application from a message card.');}else sendQuestion(sample[el.dataset.demo]);
    }
  });
  document.addEventListener('change',async e=>{
    const el=e.target;
    if(el.id==='enrollmentSelect')setEnrollment(el.value);
    if(el.id==='orderStatusSelect')setOrderStatus(el.value);
    if(el.id==='citySelect'){currentCity=el.value;selectedPharmacy=pharmacyItems()[0]?.id;refreshPharmacy();}
    if(el.name==='paymentType'){pendingDraft.type=el.value;renderApplicationForm();}
    if(el.type==='file'&&pendingDraft&&['rxFile','invoiceFile'].includes(el.name)){
      const f=el.files[0];if(!f)return;
      if(!f.type.startsWith('image/')){showToast('Choose an image file.');el.value='';return;}
      if(f.size>5*1024*1024){showToast('Sample images must be smaller than 5 MB');el.value='';return;}
      const draft=pendingDraft;const reader=new FileReader();reader.onload=()=>{if(draft!==pendingDraft)return;const key=el.name==='invoiceFile'?'invoice':'rx';pendingDraft[key]=reader.result;$('#'+(key==='rx'?'rxUploadLabel':'invoiceUploadLabel')).textContent=f.name+' · Selected';};reader.readAsDataURL(f);
    }
  });
  function parseIdentity(value){
    if(!/^\d{17}[\dXx]$/.test(value))return null;
    const year=Number(value.slice(6,10)),month=Number(value.slice(10,12)),day=Number(value.slice(12,14));
    const birth=new Date(year,month-1,day),today=now();
    if(year<1900||birth.getFullYear()!==year||birth.getMonth()!==month-1||birth.getDate()!==day||birth>today)return null;
    const age=today.getFullYear()-year-((today.getMonth()+1<month||(today.getMonth()+1===month&&today.getDate()<day))?1:0);
    if(age>120)return null;
    return {age,gender:Number(value[16])%2?'Male':'Female'};
  }
  document.addEventListener('input',e=>{
    if(e.target.id==='pharmacySearch'){pharmacyQuery=e.target.value;refreshPharmacy();}
    if(e.target.name==='demoIdentity'){const result=parseIdentity(e.target.value);$('[name=age]').value=result?.age??'';$('[name=gender]').value=result?.gender??'';}
  });
  document.addEventListener('submit',e=>{if(['enrollmentForm','applicationForm'].includes(e.target.id)){e.preventDefault();handleForm(e.target.id);}});
  $('#chatForm').addEventListener('submit',e=>{e.preventDefault();sendQuestion($('#chatInput').value);});
  function startNewConversation(){
    if(typing||assistantMediaBusy){showToast('Wait for the current reply or record to finish.');return;}
    const previous=JSON.parse(JSON.stringify(state)),previousActive=activeSession,previousView=view;
    care.beforeNavigate();care.pauseForChatMedia();ensureSession(true);view='chat';
    if(!save()){state=previous;activeSession=previousActive;view=previousView;render();return;}
    closePaymentPage();closeModal();care.clearComposer();$('#chatInput').value='';render();$('#appBody').scrollTop=0;$('#chatInput').focus();showToast('New conversation started.');
  }
  $('#profileButton').addEventListener('click',startNewConversation);
  $('.send-button').innerHTML=icon('send');
  $('#paymentFloat').addEventListener('click',openBenefitIntroduction);
  function clearChatHistory(){
    if(assistantMediaBusy){showToast('An entry is being saved. Wait before clearing chats.');return false;}
    const previous=JSON.parse(JSON.stringify(state));
    care.clearChats();state.sessions=[];delete state.activeSessionId;
    if(!save()){state=previous;render();return false;}
    assistantMediaRevision++;cancelAiReply();clearTimeout(replyTimer);replyTimer=null;typing=false;activeSession=null;view='home';historyLimit=3;$('#chatInput').value='';
    closePaymentPage();closeModal();if(mobilePanelOverlay)closeMobilePanel();render();$('#appBody').scrollTop=0;showToast('Chat history cleared.');return true;
  }
  window.clearMianbaoChatHistory=clearChatHistory;
  $('#clearChatButton')?.addEventListener('click',clearChatHistory);
  $('#resetButton')?.addEventListener('click',()=>{if(mobilePanelOverlay)closeMobilePanel();openSheet('Reset sample data',`<div class="call-content"><h4>Restore the initial sample scenario?</h4><p>Chats, applications, symptom entries, medication records and events created in this browser will be cleared.</p></div>`,`<div class="button-row"><button class="secondary-button" data-action="done">Keep data</button><button class="primary-button" id="confirmReset">Reset sample</button></div>`,'reset');});
  document.addEventListener('click',async e=>{if(e.target.id==='confirmReset'){e.target.disabled=true;await care?.reset();cancelAiReply();clearTimeout(replyTimer);typing=false;state=initialState();activeSession=null;view='home';save();closeModal();if(mobilePanelOverlay)closeMobilePanel();render();showToast('Sample data reset.');}});
  function closeMobilePanel(){if(!mobilePanelOverlay)return;$('.mobile-panel-close')?.remove();$('.desktop-layout').append($('#demoPanel'));mobilePanelOverlay.remove();mobilePanelOverlay=null;}
  $('#mobileDemoButton')?.addEventListener('click',()=>{closeModal();mobilePanelOverlay=document.createElement('div');mobilePanelOverlay.className='mobile-panel-overlay';const panel=$('#demoPanel');mobilePanelOverlay.append(panel);const close=document.createElement('button');close.className='mobile-panel-close';close.textContent='Close sample scenario';close.addEventListener('click',closeMobilePanel);panel.append(close);close.addEventListener('click',()=>close.remove());$('#device').append(mobilePanelOverlay);mobilePanelOverlay.addEventListener('click',e=>{if(e.target===mobilePanelOverlay){close.remove();closeMobilePanel();}});});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){if(paymentPageActive){backPaymentPage();return;}if(mobilePanelOverlay)closeMobilePanel();else if(modalKind==='doc')openOrder();else closeModal();}
    if(e.key==='Tab'&&(modalKind||mobilePanelOverlay)){const list=$$('button:not(:disabled),input:not([type="file"]),select,textarea,a[href]',mobilePanelOverlay||$('#modalRoot')).filter(el=>el.getClientRects().length);if(!list.length)return;const first=list[0],last=list.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}
  });
  care=window.createCareExperience({
    getState:()=>state,getView:()=>view,getActive:()=>state.sessions.find(s=>s.id===activeSession),
    session:()=>ensureSession(),save,render,renderChat,esc,icon,showToast,closeModal,openSheet,
    changeView:()=>{view='chat';render();},
    setSession:id=>{activeSession=id;state.activeSessionId=id;view='chat';},
    documentSvg,parseIdentity,aidBlock,openNativeJourney,
    submitEnrollment:v=>{const before=JSON.parse(JSON.stringify(state));state.patient={name:v.name,age:v.age,gender:v.gender};state.enrollment='enrollReview';if(!save()){state=before;return false;}return true;},
    submitAid:(flow)=>{
      if(aidBlock(flow.reupload,flow.orderId))return null;const before=JSON.parse(JSON.stringify(state));const v=flow.values;
      let o=flow.reupload?state.orders.find(o=>o.id===flow.orderId):null;
      if(!o)o={id:'PAP-DEMO-'+Date.now()+'-'+Math.random().toString(36).slice(2,6),date:now().toISOString(),name:v.name,type:v.type,code:'10'};
      Object.assign(o,{code:'10',updated:now().toISOString(),type:v.type,name:v.name,region:v.region,phone:v.phone,rx:v.rx,invoice:v.invoice||null,quantity:Number(v.quantity)||1});
      state.orders=state.orders.filter(x=>x.id!==o.id).concat(o);state.enrollment='orderReview';state.type=v.type;state.code='10';selectedOrderId=o.id;
      if(!save()){state=before;return null;}return o;
    },
    getOrder:()=>state.orders.find(o=>o.id===selectedOrderId),
    openOrder:id=>{selectedOrderId=id;openOrder();}
  });
  care.prepareInitialView();
  const savedConversation=state.sessions.find(s=>s.id===state.activeSessionId)||state.sessions.filter(s=>!s.id.startsWith('sample-')&&s.messages.length).sort((a,b)=>new Date(b.updated)-new Date(a.updated))[0];
  if(savedConversation){activeSession=savedConversation.id;view='chat';}
  render();openingView=false;
  // Demo deep links: index.html?order=latest or ?entry=wechat / ?entry=drug-search.
  const params=new URLSearchParams(location.search);
  if(params.get('returnPharmacyCard'))scrollToPharmacyCard(params.get('returnPharmacyCard'));
  if(['apply','orders','enroll'].includes(params.get('benefitEntry')))handleBenefitIntent(params.get('benefitEntry'));
  if(params.has('order')){const o=latest();if(o){state.type=o.type;state.code=o.code;state.enrollment=o.code==='00'?'noApplication':o.code==='15'?'orderRejected':['10','20-pharmacy','21'].includes(o.code)?'orderReview':'approved';}render();openPayment(params.get('order')==='latest'?latest()?.id:params.get('order'));}
  if(params.get('entry')==='recordJourney')care.beginRecord();
  else if(params.has('entry'))showToast(params.get('entry')==='wechat'?'Opened from the official account welcome message.':'Opened from the direct-payment medication search.');
})();
