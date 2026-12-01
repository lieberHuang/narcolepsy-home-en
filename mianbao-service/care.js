/* Mianbao care journeys: articles, guided applications, and locally stored records. */
window.createCareExperience = function(api) {
  'use strict';
  const {esc,icon} = api;
  const $ = s => document.querySelector(s);
  const uid = prefix => prefix+'-'+(globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2));
  const localTime = (date = new Date()) => {const d=new Date(date.getTime()-date.getTimezoneOffset()*60000);return d.toISOString().slice(0,16);};
  const dateText = value => new Date(value).toLocaleString('en-GB',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'});
  const sheep = (className='') => `<img class="${className}" src="../assets/mianbao-assistant-user-22.gif" alt="Mianbao">`;
  const bot = content => `<div class="message"><span class="bot-dot">${sheep()}</span><div class="bubble care-bubble">${content}</div></div>`;
  const articles = [
    {id:'visit',category:'Appointments',title:'Prepare for your appointment with Mianbao.',summary:'Keep symptom entries, medication records and visit documents easy to find.',read:'3 min',color:'blue',sections:[['Organize the timeline first.','Arrange your records by date. Include when it happened, the situation and what you would like your doctor to know. Add related photos or voice notes to the same entry.'],['Keep medication information together.','Collect the names of medications you actually use, the times taken and your prescription documents. Record facts and do not change your prescribed treatment based on an article.'],['Prepare your questions.','Write down questions before your appointment, such as unclear entries or test results you would like explained. Your clinician will assess these in context.']]},
    {id:'journey',category:'Daily Records',title:'How to record symptoms: start with one small entry.',summary:'Text, voice and images can all help you look back on your day.',read:'2 min',color:'green',sections:[['Record what happened','Describe what happened in your own words. You do not need medical terms. The time, duration and circumstances can help you look back later.'],['Choose a convenient recording method.','Type when convenient, save a voice note, or upload a photo of your visit documents. Check your text and selected images before saving.'],['Save, then review later','Your folder lists entries by date. The number of entries reflects what has been recorded and does not indicate disease severity or treatment response.']]},
    {id:'med',category:'Medication Log',title:'Medication records: keep track of what actually happened.',summary:'Keep medication names, times and notes together.',read:'2 min',color:'purple',sections:[['Enter what happened.','Enter the medication you actually used and the date and time. Refer to your prescription when recording details. This tool does not recommend medication or calculate or adjust doses.'],['Distinguish record statuses.','Select Taken, Missed or Paused based on what happened, and add notes for your doctor. These statuses are records rather than medication instructions.'],['Use your records when asking for help.','For questions about missed doses, side effects or your medication schedule, contact your doctor or professional support. Your records can help describe the situation accurately.']]},
    {id:'aid',category:'Support Services',title:'How should I organize benefit application documents?',summary:'Check your information, then confirm the prescription and supporting documents.',read:'3 min',color:'blue',sections:[['Explore the application process','The sample process includes choosing direct payment or reimbursement, completing an application, uploading documents and confirming submission. Actual eligibility and benefits depend on the official program rules.'],['Upload clear documents.','Check document types and clarity before uploading. This sample reimbursement flow requires a prescription and invoice; actual programs may differ.'],['View results','Check progress in Patient Benefits after submitting. If documents are rejected, review the reason and update them. Successful submission does not mean approval or payment.']]},
    {id:'questions',category:'Appointments',title:'Write down the questions you want to ask your doctor.',summary:'Organize your questions so important details are not missed at your appointment.',read:'2 min',color:'green',sections:[['Keep your questions.','Save questions in your record folder as they occur, then review them before your appointment. Focus on your own experiences and existing care plan.'],['Link existing documents.','Gather relevant records, prescriptions or visit documents. Your doctor will explain them in the context of your care.']]},
    {id:'organize',category:'Daily Records',title:'Keep images, voice and text together in your records.',summary:'Give each entry a date and a clear note.',read:'2 min',color:'purple',sections:[['One situation per entry.','Try to describe one experience per entry. Save separate dates as separate entries so they are easier to review.'],['Make sure documents are clear.','Use clear, complete images. You can play voice notes back before saving.']]},
  ];
  let articleFilter='All', articleId='visit', recordsFilter='All', records=[], dbPromise, busy=false, pageFrom='chat', recorder=null, stream=null, recordingFlow=null, recordStarted=0, voiceTimer=null, autoStop=null, voiceSaving=false, voiceStarting=false, recordPageRevision=0, resetRevision=0, dataResetRevision=0;
  const mediaUrls=new Map();
  function db() {
    if(dbPromise)return dbPromise;
    dbPromise=new Promise((resolve,reject)=>{
      if(!window.indexedDB)return reject(new Error('This browser does not support local record storage.'));
      const req=indexedDB.open('narcolepsy-english-care-records-v1',1);
      req.onupgradeneeded=()=>{req.result.createObjectStore('records',{keyPath:'id'});req.result.createObjectStore('media',{keyPath:'id'});};
      req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
    });return dbPromise;
  }
  async function transact(store,mode,perform) {
    const database=await db();return new Promise((resolve,reject)=>{const tx=database.transaction(store,mode);const req=perform(tx.objectStore(store));tx.oncomplete=()=>resolve(req?.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});
  }
  const put=(store,value)=>transact(store,'readwrite',s=>s.put(value));
  const read=(store,id)=>transact(store,'readonly',s=>s.get(id));
  function session() {return api.getActive()||api.session();}
  function activeFlow(s=session()) {return s?.careFlows?.find(f=>f.id===s.activeCareFlowId&&f.phase==='active'&&f.kind!=='ae');}
  function push(s,message){s.messages.push(message);s.updated=new Date().toISOString();}
  function addBot(s,text,actions=[]){push(s,{role:'bot',parts:[{text}],actions,intent:'Mianbao service guidance',demo:false});}
  function addSuccess(s,title,text,actions=[]){push(s,{role:'bot',kind:'companionSuccess',title,text,parts:[{text}],actions});}
  function pauseCurrent(s){const f=activeFlow(s);if(f)f.phase='cancelled';return f;}
  function enterChat(label) {
    api.closeModal();const s=api.getActive()&&activeFlow(api.getActive())?api.getActive():api.session();if(label)push(s,{role:'user',text:label});api.setSession(s.id);return s;
  }
  function refresh(s){api.save();api.changeView('chat');}
  const articleCards = (list=articles.slice(0,3)) => list.map(a=>`<button type="button" class="article-item" data-care-action="article" data-article="${a.id}"><span class="article-cover ${a.color}">${icon(a.category==='Medication Log'?'card':a.category==='Daily Records'?'doc':'layers')}</span><span><small>${a.category} · ${a.read}</small><strong>${esc(a.title)}</strong><em>${esc(a.summary)}</em></span><span class="article-chevron">›</span></button>`).join('');
  function message(m) {
    if(m.kind==='aidResume'){if(m.resolved)return bot(`<p>${esc(m.resolved)}</p>`);const d=(api.getState().aidDrafts||[]).find(f=>f.id===m.draftId);return bot(`<div class="aid-resume-card">${sheep()}<div><h3>Continue your previous benefit application?</h3><p>${d?esc(guide(d).text):'You have an unfinished application.'}</p></div></div><div class="aid-resume-actions"><button type="button" class="primary-button" data-care-action="resumeAid" data-draft-id="${esc(m.draftId)}" data-prompt-id="${esc(m.id)}">Continue</button><button type="button" class="secondary-button" data-care-action="freshAid" data-draft-id="${esc(m.draftId)}" data-prompt-id="${esc(m.id)}">Start over</button></div>`);}
    if(m.kind==='appPanel')return panelMarkup(m);
    if(m.kind==='companionSuccess')return bot(`<div class="mianbao-result"><img src="../assets/mianbao-assistant-user-22.gif" alt="Mianbao has kept it for you."><div><span class="result-check">${icon('check')} ${esc(m.title)}</span><p>${esc(m.text)}</p></div></div>${(m.actions||[]).filter(a=>a.action!=='ae').map(a=>`<button class="inline-action" data-action="${a.action}">${esc(a.label)}</button>`).join('')}`);
    if(m.kind==='uploadedMaterial'){const f=session().careFlows?.find(f=>f.id===m.flowId);return `<div class="message user"><div class="bubble">${esc(m.text)}${m.media?.length?m.media.map(item=>`<button class="image-attachment" data-care-action="previewMedia" data-media-id="${esc(item.id)}"><img class="uploaded-chat-image" data-media="${esc(item.id)}" alt="${esc(m.text)}"></button>`).join(''):f?.values[m.purpose]?`<img class="uploaded-chat-image" src="${esc(f.values[m.purpose])}" alt="${esc(m.text)}">`:''}</div></div>`;}
    if(m.kind==='articles')return bot(`<span class="bubble-title">Mianbao found these articles for you.</span><p class="article-intro">Start with records and documents, and understand your days a little better.</p><div class="article-list">${articleCards()}</div><button class="view-more" data-care-action="articles">View more</button>`);
    if(m.kind==='recordInput')return `<div class="message user"><div class="bubble record-input-card"><div class="record-input-heading">${icon('doc')}Symptom Records · ${m.media?.some(x=>x.kind==='audio')?'Voice':m.media?.length?'Image':'Text'}</div>${m.text?`<p class="record-input-text">${esc(m.text)}</p>`:''}${mediaMarkup(m.media||[])}</div></div>`;
    return bot(`<p>${esc(m.text||'Mianbao recorded it')}</p>`);
  }
  function showEducation() {
    stopVoice(false);const s=enterChat('Explore health articles');push(s,{role:'bot',kind:'articles'});refresh(s);
  }
  function findPanel(id){for(const s of api.getState().sessions){const m=s.messages.find(m=>m.id===id&&m.kind==='appPanel');if(m)return {s,m};}return {};}
  function panelMarkup(m){return bot(`<section class="inline-panel ${m.collapsed?'collapsed':''}" data-panel-id="${esc(m.id)}"><header class="inline-panel-header"><h3>${esc(m.title)}</h3><button type="button" data-care-action="togglePanel" data-panel-id="${esc(m.id)}" aria-expanded="${!m.collapsed}">${m.collapsed?'Expand':'Collapse'}</button></header>${m.collapsed?'':`<div class="inline-panel-body">${m.body}</div>${m.footer?`<footer class="inline-panel-footer">${m.footer}</footer>`:''}`}</section>`);}
  function openPanel(title,body,footer='',panelType='generic'){
    captureFields();const s=enterChat();for(const m of s.messages)if(m.kind==='appPanel'&&m.panelType===panelType)m.collapsed=true;
    const m={id:uid('panel'),role:'bot',kind:'appPanel',title,body,footer,panelType};push(s,m);refresh(s);focusPanel(m.id);return m;
  }
  function focusPanel(id){requestAnimationFrame(()=>document.querySelector(`[data-panel-id="${id}"]`)?.scrollIntoView({block:'start',behavior:'instant'}));}
  function updatePanel(id,body){const {s,m}=findPanel(id);if(!m)return;m.body=body;api.save();if(s.id===session().id){api.renderChat();focusPanel(id);}}
  function collapsePanel(id){const {m}=findPanel(id);if(!m)return;m.collapsed=true;api.save();api.renderChat();}
  function articleListMarkup(id){return `<p class="inline-panel-intro">Learn about records, appointments and support with Mianbao.</p><div class="article-filters">${['All','Daily Records','Appointments','Medication Log','Support Services'].map(t=>`<button class="${articleFilter===t?'active':''}" data-care-action="articleFilter" data-panel-id="${id}" data-filter="${t}">${t}</button>`).join('')}</div><div class="article-module-list">${articleCards(articles.filter(a=>articleFilter==='All'||a.category===articleFilter))}</div>`;}
  function openArticles(){articleFilter='All';const m=openPanel('Health Articles · All articles','','','articles');updatePanel(m.id,articleListMarkup(m.id));}
  function openArticle(id){const a=articles.find(a=>a.id===id);if(!a)return api.showToast('Article not found');openPanel(a.title,`<article class="article-detail"><span class="record-type">${a.category}</span><p class="article-byline">Organized by Mianbao · ${a.read}</p>${a.sections.map(([title,text])=>`<section><h4>${esc(title)}</h4><p>${esc(text)}</p></section>`).join('')}</article>`,'','article');}
  async function loadRecords(){records=(await transact('records','readonly',s=>s.getAll())).sort((a,b)=>new Date(b.when)-new Date(a.when));return records;}
  function openRecords(){stopVoice(false);recordsFilter='All';renderRecordPanel('records');}
  function openMedications(){stopVoice(false);renderRecordPanel('medications');}
  function mediaMarkup(media){return `<div class="care-attachments">${media.map(m=>m.kind==='audio'?`<div class="voice-attachment">${icon('support')}<span>Voice entry ${m.duration?m.duration+' s':''}</span><audio controls preload="metadata" data-media="${esc(m.id)}"></audio></div>`:`<button type="button" class="image-attachment" data-care-action="previewMedia" data-media-id="${esc(m.id)}"><img data-media="${esc(m.id)}" alt="${esc(m.name||'Record image')}"></button>`).join('')}</div>`;}
  async function hydrate(){
    const elements=[...document.querySelectorAll('[data-media]')];for(const el of elements){
      const id=el.dataset.media;
      try{if(!mediaUrls.has(id)){const item=await read('media',id);if(item?.blob)mediaUrls.set(id,URL.createObjectURL(item.blob));}if(el.isConnected&&mediaUrls.has(id)&&el.src!==mediaUrls.get(id))el.src=mediaUrls.get(id);}catch{}
    }
  }
  function recordCard(r){return `<article class="care-record-card"><div class="care-record-top"><span class="record-type ${r.type==='med'?'purple':''}">${r.type==='med'?'Medication Log':'Symptom Records'}</span><time>${r.nativeJourneyId&&r.recordDate?esc(r.recordDate):dateText(r.when)}</time></div><h4>${esc(r.title)}</h4><p>${esc(r.text||'')}</p>${r.type==='med'?`<div class="med-record-fields">${esc(r.status)}${r.dose?' · '+esc(r.dose):''}</div>`:''}${mediaMarkup(r.media||[])}<div class="record-card-actions"><button type="button" data-care-action="editRecord" data-record-id="${esc(r.id)}">Edit this entry</button></div></article>`;}
  async function renderRecordPanel(v,id){
    const revision=++recordPageRevision,epoch=resetRevision;
    const m=id?findPanel(id).m:openPanel(v==='medications'?'Medication Log':'My record folder','<p>Loading records...</p>','',v);
    if(!m)return;
    try{await loadRecords();if(epoch!==resetRevision||revision!==recordPageRevision)return;
      const list=records.filter(r=>v==='medications'?r.type==='med':recordsFilter==='Symptom record'?r.type==='journey':recordsFilter==='Medication'?r.type==='med':true);
      const html=`<p class="inline-panel-intro">${v==='medications'?'Record what you actually took for future reference.':'Text, voice and images help preserve the details of each day.'}</p><button class="primary-button care-new-record" data-action="${v==='medications'?'newMedication':'recordJourney'}">＋ ${v==='medications'?'Add medication entry':'Create a new entry'}</button>${v==='records'?`<div class="article-filters">${['All','Symptom record','Medication'].map(t=>`<button class="${recordsFilter===t?'active':''}" data-care-action="recordFilter" data-panel-id="${m.id}" data-filter="${t}">${t}</button>`).join('')}</div>`:''}<div class="record-list">${list.map(recordCard).join('')||`<div class="care-empty"><img src="../assets/mianbao-assistant-user-22.gif" alt="Mianbao"><h4>No ${v==='medications'?'medication':'symptom'} records yet</h4><p>Start with one entry. Mianbao will keep it organized.</p></div>`}</div>`;
      updatePanel(m.id,html);
    }catch{updatePanel(m.id,'<p class="care-error">Unable to read records right now. Please retry.</p><button data-action="'+(v==='records'?'records':'medications')+'">Reload</button>');}
  }
  function createFlow(kind,label,values={},extra={}){
    captureFields();stopVoice(false);const s=enterChat(label);const old=activeFlow(s);if(old)pauseCurrent(s);
    const f={id:uid('flow'),kind,step:kind==='aid'?'type':kind==='med'?'medName':'record',phase:'active',values,...extra};
    s.careFlows||=[];s.careFlows.push(f);s.activeCareFlowId=f.id;return [s,f];
  }
  function rememberAid(f){const state=api.getState();state.aidDrafts=(state.aidDrafts||[]).filter(d=>d.id!==f.id);state.aidDrafts.push(JSON.parse(JSON.stringify({...f,phase:'paused',pausedAt:new Date().toISOString()})));}
  function aidDraft(reupload=false,id=api.getOrder()?.id){const state=api.getState();const matches=f=>f.kind==='aid'&&['paused','cancelled'].includes(f.phase)&&!!f.reupload===!!reupload&&(!reupload||f.orderId===id);return [...(state.aidDrafts||[])].reverse().find(matches)||state.sessions.flatMap(s=>[...(s.careFlows||[])].reverse()).find(matches);}
  function forgetAid(id,phase='completed'){api.getState().aidDrafts=(api.getState().aidDrafts||[]).filter(f=>f.id!==id);for(const s of api.getState().sessions)for(const f of s.careFlows||[])if(f.id===id)f.phase=phase;}
  function interruptAid(){const s=api.getActive(),f=s&&activeFlow(s);if(f?.kind!=='aid')return;captureFields();f.phase='paused';rememberAid(f);$('#chatInput').value='';addBot(s,'This application is paused and your information has been kept. You can use other features and return to finish later.');api.save();return f.id;}
  function startAid(reupload=false){
    imagePurpose='rx';const o=api.getOrder();const [s,f]=createFlow('aid',reupload?'Re-upload benefit documents':'Start a new application',{type:reupload?o?.type||api.getState().type:api.getState().type},{reupload,orderId:reupload?o?.id:null});
    addBot(s,reupload?'I will help complete your application documents. Confirm your payment option, then follow the steps to add information and images.':'I will help organize your application step by step. Choose a payment option, enter your name, region and phone number, then upload documents and confirm.');refresh(s);
  }
  function beginAid(reupload=false){
    if(api.aidBlock?.(reupload))return api.showToast(api.aidBlock(reupload));
    const draft=aidDraft(reupload);if(!draft)return startAid(reupload);
    rememberAid(draft);const s=enterChat();push(s,{id:uid('aid-prompt'),role:'bot',kind:'aidResume',draftId:draft.id,reupload,orderId:draft.orderId});refresh(s);
  }
  function resumeAid(id,promptId,fresh=false){
    if(busy)return api.showToast('Wait until document processing finishes.');
    const draft=(api.getState().aidDrafts||[]).find(f=>f.id===id);if(!draft)return api.showToast('This application was already processed. Reopen the application.');
    const block=api.aidBlock?.(draft.reupload,draft.orderId);if(block)return api.showToast(block);
    const s=enterChat();const prompt=s.messages.find(m=>m.id===promptId);if(prompt)prompt.resolved=fresh?'Chose to start over.':'Continued your previous application.';
    if(fresh){forgetAid(id,'discarded');return startAid(draft.reupload);}
    captureFields();pauseCurrent(s);const f=JSON.parse(JSON.stringify(draft));f.phase='active';const existing=s.careFlows?.find(f=>f.id===id);if(existing)Object.assign(existing,f);else{ s.careFlows||=[];s.careFlows.push(f); }s.activeCareFlowId=id;imagePurpose=f.values.type==='reimburse'&&f.values.rx&&!f.values.invoice?'invoice':'rx';composerKey='';
    addBot(s,'Resumed your previous application.'+guide(f).text);refresh(s);
  }
  function beginRecord(){const [s,f]=createFlow('record','Create a new entry',{when:localTime(),text:'',media:[]});addBot(s,'What would you like to record today? Type a note, record your voice or upload an image. You can review and edit before saving.');refresh(s);}
  function beginMedication(){const [s,f]=createFlow('med','Add medication entry',{when:localTime(),status:'Taken',dose:'',note:''});addBot(s,'Let us record what you actually took. Start with the medication name. This records facts and does not recommend medication or doses.');refresh(s);}
  function aidSteps(f){return ['type','name','region','phone',...(f.values.type==='direct'?['quantity']:[]),'images','confirm'];}
  const prompts={name:'Enter the applicant’s name.',region:'Enter the applicant’s region, for example Jing’an District, Shanghai.',phone:'Enter an 11-digit phone number to illustrate information validation.',quantity:'How many boxes are included in this application? Enter the quantity shown in your documents.',images:'Next, add your images. Upload a prescription; reimbursement also requires an invoice.',confirm:'Your information is ready. Review and confirm submission. This sample application does not make a real payment.',medDetails:'Next, enter the date and time, what you actually took, and any notes, then confirm and save.'};
  function advance(f){const steps=aidSteps(f);let i=steps.indexOf(f.step)+1;while(f.editingAid&&i<steps.length&& !['images','confirm'].includes(steps[i])&&f.values[steps[i]])i++;f.step=steps[i]||'confirm';}
  function field(title,value){return `<div class="detail-row"><span>${title}</span><span>${esc(value)}</span></div>`;}
  const choice=(label,action,value,active=false)=>`<button type="button" class="care-choice ${active?'selected':''}" data-care-action="${action}" data-value="${esc(value)}">${label}</button>`;
  const edit=(label,key)=>`<button type="button" class="care-link" data-care-action="editField" data-field="${key}">${label}</button>`;
  const uploadSummary=(v,keys)=>`<div class="flow-materials">${keys.map(key=>`<div class="flow-upload">${v[key]?`<img src="${esc(v[key])}" alt="${key==='invoice'?'Invoice':key==='diagnosis'?'Diagnostic documents':'Prescription'}Preview">${icon('check')}`:icon('upload')}<span>${key==='invoice'?'Invoice':key==='diagnosis'?'Diagnostic documents':'Prescription'}${v[key]?'Received':'Upload needed'}</span></div>`).join('')}</div>`;
  function recordControls(){return `<button type="button" data-care-action="chooseImage">${icon('upload')}Image</button><button type="button" class="${recorder?'recording':''}" data-care-action="${recorder?'stopVoice':'startVoice'}">${icon('support')}<span id="voiceControlLabel">${voiceStarting?'Authorizing...':voiceSaving?'Saving recording...':recorder?'Stop recording':'Voice'}</span></button>`;}
  function materialButtons(v,enroll=false){return `<div class="material-upload-buttons"><button type="button" data-care-action="chooseImage" data-purpose="${enroll?'diagnosis':'rx'}">${icon('upload')}Upload${enroll?'Diagnostic documents':'Prescription'}</button>${!enroll&&v.type==='reimburse'?`<button type="button" data-care-action="chooseImage" data-purpose="invoice">${icon('upload')}Upload invoice</button>`:''}</div>`;}

  function flowMarkup(s){
    if(!s)return '';const f=activeFlow(s);if(!f)return '';const v=f.values;let content='',title='',button='',allowSubmit=true;
    if(f.kind==='aid'){
      title='Application documents · '+(aidSteps(f).indexOf(f.step)+1)+' / '+aidSteps(f).length;
      if(f.step==='type'){content=`<p>Which payment option would you like to use?</p><div class="care-choices">${choice('Direct payment','aidType','direct')}${choice('Reimbursement','aidType','reimburse')}</div>`;allowSubmit=false;}
      else if(['name','region','phone','quantity'].includes(f.step)){content=`<p>${prompts[f.step]}</p>`;allowSubmit=false;}
      else if(f.step==='images'){content=uploadSummary(v,['rx',...(v.type==='reimburse'?['invoice']:[])])+materialButtons(v)+`<button type="button" class="secondary-button" data-care-action="sampleAid">Use sample documents</button>`;button='Documents ready. Continue.';}
      else{content=`<div class="care-summary">${field('Payment option',v.type==='direct'?'Direct payment':'Reimbursement')}${field('Applicant',v.name)}${edit('Edit name','name')}${field('Region',v.region)}${edit('Edit region','region')}${field('Phone number',String(v.phone).replace(/(\d{3})\d{4}(\d{4})/,'$1****$2'))}${edit('Edit phone number','phone')}${v.type==='direct'?field('Quantity',v.quantity+' boxes')+edit('Edit quantity','quantity'):''}</div><label class="consent"><input type="checkbox" name="careConsent">I confirm this is a sample application.</label><button type="button" class="care-link" data-care-action="editAid">Edit payment option or documents.</button>`;button='Confirm and submit';}
    }else if(f.kind==='record'){
      if(!f.directTextInput){v.text=[v.text,f.cardDraft].filter(Boolean).join('\n');delete f.cardDraft;f.directTextInput=true;}
      title='Symptom Records';content=`<div class="record-entry-intro">${sheep()}<p>${recorder?'Mianbao is listening. Take your time. Stop when ready, then play it back to check.':'Write down what happened today, or add an image or voice note.'}</p></div><label class="record-text-label" for="recordTextInput">Text entry</label><textarea id="recordTextInput" class="record-text-input" maxlength="2000" placeholder="Describe what happened and anything else you want to add...">${esc(v.text||'')}</textarea><div id="recordMediaTools" class="record-media-tools">${recordControls()}</div>${v.media?.length?mediaMarkup(v.media):''}`;button='Save this entry';
    }else if(f.kind==='med'){
      if(f.step==='medDetails')f.step='medReview';title='Medication Log';
      if(f.step==='medName'){content='<p>Enter the medication name below.</p>';allowSubmit=false;}
      else if(f.step==='medDose'||f.step==='medNote'){content=`<p>${f.step==='medDose'?'Enter what you actually took below (optional), referring to your prescription.':'Add a note below (optional).'}</p>`;button='Skip';}
      else{content=`<div class="care-summary">${field('Medication',v.drugName)}${edit('Edit medication name','drugName')}${field('Time',dateText(v.when))}${edit('Edit time','when')}${field('Actual medication details',v.dose||'Not entered')}${edit('Edit medication details','dose')}${field('Notes',v.note||'Not entered')}${edit('Edit note','note')}</div><div class="care-choices">${['Taken','Missed','Pause'].map(t=>choice(t,'medStatus',t,v.status===t)).join('')}</div>`;button='Save medication entry';}
    }else if(f.kind==='enroll'){
      title='Enrollment documents';
      if(f.step==='enrollName'||f.step==='enrollIdentity'){content=`<p>${f.step==='enrollName'?'Enter the patient’s name below.':'Enter below18-digit sample ID number to calculate age and gender.'}</p>${f.step==='enrollIdentity'?'<button type="button" class="secondary-button" data-care-action="sampleIdentity">Use sample number</button>':''}`;allowSubmit=false;}
      else if(f.step==='enrollImages'){content=uploadSummary(v,['diagnosis'])+materialButtons(v,true)+'<button type="button" class="secondary-button" data-care-action="sampleEnrollment">Use sample documents</button>';button='Documents ready. Continue.';}
      else{content=`${field('Name',v.name)}${field('Age / Gender',v.age+' years / '+v.gender)}${field('Condition','NT1Narcolepsy')}<label class="consent"><input type="checkbox" name="careConsent">I confirm I am submitting sample documents only.</label>`;button='Submit enrollment';}

    }
    return bot(`<form id="careFlowForm" novalidate data-flow="${f.id}"><div class="care-flow-progress">${title}</div>${content}<div id="careFlowError" role="alert"></div>${f.editField?`<div class="edit-notice">Editing ${esc(fieldName(f.editField))}，Send it below.<button type="button" data-care-action="cancelEdit">Cancel edit</button>${['dose','note','drugName'].includes(f.editField)&&!(f.kind==='med'&&f.editField==='drugName')?'<button type="button" data-care-action="clearOptional">Clear field</button>':''}</div>`:allowSubmit?`<button type="submit" class="primary-button">${button}</button>`:''}</form>`);
  }
  const fieldName=key=>({when:'Record time',text:'Symptom note',drugName:'Medication name',dose:'Actual medication details',note:'Notes',description:'Event description',name:'Applicant’s name',region:'Region',phone:'Contact phone number',quantity:'Medication quantity'}[key]||'Information');
  function error(message){if($('#careFlowError')){ $('#careFlowError').innerHTML=`<div class="mianbao-error">${sheep()}<div><strong>Let Mianbao help you check.</strong><p class="form-error">${esc(message)}</p></div></div>`;$('#careFlowError').scrollIntoView({block:'nearest'});}else api.showToast(message);}
  const limitFor=(f,key=f.editField||f.step)=>({text:2000,description:500,drugName:f.kind==='ae'?50:60,dose:80,note:1000,when:16,name:40,region:40,phone:11,quantity:2,medName:60,medDose:80,medNote:1000,enrollName:12,enrollIdentity:18,aeDescription:500,aeDrug:50}[key]||2000);
  function captureFields(){const s=api.getActive(),f=s&&activeFlow(s),input=$('#recordTextInput');if(f?.kind==='record'&&input){f.values.text=input.value;delete f.cardDraft;f.directTextInput=true;}}
  function clearInput(f=activeFlow()){if(f?.kind==='record')return;$('#chatInput').value='';if(f)delete f.composerDraft;else if(api.getActive())delete api.getActive().chatDraft;}
  function accepted(s,text,f=activeFlow(s)){push(s,{role:'user',text});clearInput(f);}
  function validTime(value){const match=String(value).trim().match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})$/);if(!match)return null;const [y,m,d,h,min]=match.slice(1).map(Number);const date=new Date(y,m-1,d,h,min);return y>=1900&&date.getFullYear()===y&&date.getMonth()===m-1&&date.getDate()===d&&date.getHours()===h&&date.getMinutes()===min&&date<=new Date(Date.now()+60000)?localTime(date):null;}
  async function submitStep(value,fd){
    if(busy)return error('Saving attachments. Please wait.');captureFields();const s=session(),f=activeFlow(s);if(!f)return;const v=f.values;value=String(value||'').trim();if(fd&&(!value)&&(f.editField||['medDose','medNote','aeDescription','aeDrug'].includes(f.step)))value=$('#chatInput').value.trim();if(value.length>limitFor(f))return error('This field allows up to'+limitFor(f)+' characters. Please shorten it and retry.');
    if(f.editField){const key=f.editField;if(!value)return error('Enter your information below.');if(key==='phone'&&!/^1\d{10}$/.test(value))return error('Enter an 11-digit sample phone number starting with 1.');if(key==='quantity'&&(!/^\d+$/.test(value)||Number(value)<1||Number(value)>99))return error('Medication quantity must be 1–99 as a whole number');if(key==='when'){value=validTime(value);if(!value)return error('Enter a valid date and time that is not in the future, e.g.2026-10-12 18:30');}v[key]=value;f.editField=null;accepted(s,key==='when'?'Record time updated.':key==='phone'?value.replace(/(\d{3})\d{4}(\d{4})/,'$1****$2'):value);refresh(s);return;}
    if(f.kind==='aid'){
      if(['type','name','region','phone','quantity'].includes(f.step)){
        const step=f.step;if(!value)return error('Enter the requested information below.');
        if(step==='type'&&!['direct','reimburse'].includes(value))return error('Choose direct payment or reimbursement.');
        if(step==='phone'&&!/^1\d{10}$/.test(value))return error('Enter an 11-digit sample phone number starting with 1.');
        if(step==='quantity'&&(!/^\d+$/.test(value)||Number(value)<1||Number(value)>99))return error('Medication quantity must be 1–99 as a whole number');
        if(['name','region'].includes(step)&&value.length>40)return error('Please keep your input within 40 characters');
        v[step]=value;accepted(s,step==='type'?(value==='direct'?'Choose direct payment':'Choose reimbursement'):step==='phone'?value.replace(/(\d{3})\d{4}(\d{4})/,'$1****$2'):value);advance(f);addBot(s,prompts[f.step]);refresh(s);return;
      }
      if(f.step==='images'){if(!v.rx||v.type==='reimburse'&&!v.invoice)return error(v.type==='reimburse'?'Upload a prescription and invoice below.':'Upload a prescription below.');advance(f);addBot(s,prompts.confirm);refresh(s);return;}
      if(!fd?.get('careConsent'))return error('Select the sample application confirmation.');const block=api.aidBlock?.(f.reupload,f.orderId);if(block)return error(block);
      busy=true;const order=api.submitAid(f);busy=false;if(!order)return error('Could not save the application. Reduce the image size and retry.');
      f.phase='completed';forgetAid(f.id);accepted(s,'Confirm and submit',f);addSuccess(s,'Mianbao organized and submitted it.',`Your documents have been received and the sample application is under review. Application ID：${order.id}。`,[{label:'View application details',action:'payment'}]);refresh(s);return;
    }
    if(f.kind==='enroll'){
      if(f.step==='enrollName'){if(!value||value.length>12)return error('Please enter1–12-character sample name');v.name=value;accepted(s,value);f.step='enrollIdentity';refresh(s);return;}
      if(f.step==='enrollIdentity'){const identity=api.parseIdentity(value);if(!identity)return error('Enter an ID with a valid birth date:18-digit sample number');Object.assign(v,identity);accepted(s,'Age and gender calculated.：'+identity.age+' years / '+identity.gender);f.step='enrollImages';refresh(s);return;}
      if(f.step==='enrollImages'){if(!v.diagnosis)return error('Upload diagnostic documents below.');f.step='enrollConfirm';refresh(s);return;}
      if(!fd?.get('careConsent'))return error('Select the sample confirmation.');if(!api.submitEnrollment(v))return error('Could not save enrollment. Please retry.');f.phase='completed';clearInput(f);addSuccess(s,'Enrollment documents saved.','Enrollment documents received and under review.',[{label:'View progress',action:'payment'}]);refresh(s);return;
    }
    if(f.kind==='med'){
      if(f.step==='medName'){if(!value||value.length>60)return error('Please enter1–60-character medication name');v.drugName=value;accepted(s,value);f.step='medDose';refresh(s);return;}
      if(f.step==='medDose'||f.step==='medNote'){const key=f.step==='medDose'?'dose':'note';v[key]=value;accepted(s,value||'Skip optional information');f.step=f.step==='medDose'?'medNote':'medReview';refresh(s);return;}
    }
    if(!v.when||!validTime(v.when))return error('Check the record time. It cannot be in the future.');
    if(voiceSaving)return error('Saving your recording. Please wait.');if(recorder)return error('Stop recording before saving the entry.');
    if(f.kind==='record'&&v.text.length>2000)return error('Each symptom note can contain up to2000 characters');
    if(f.kind==='record'&&!v.text.trim()&&!v.media?.length)return error('Type in the record card, or add a voice note or image.');
    const r={id:f.recordId||'record-'+f.id,type:f.kind==='med'?'med':'journey',when:new Date(v.when).toISOString(),created:f.originalCreated||new Date().toISOString(),updated:new Date().toISOString(),flowId:f.id,title:f.kind==='med'?v.drugName:v.text.trim().slice(0,26)||'Symptom documentation',text:f.kind==='med'?v.note:v.text,media:v.media||[],status:v.status,dose:v.dose};
    const saveEpoch=resetRevision,dataEpoch=dataResetRevision;busy=true;try{await put('records',r);if(saveEpoch!==resetRevision){if(dataEpoch!==dataResetRevision)await transact('records','readwrite',s=>s.delete(r.id));return;}f.phase='completed';f.recordId=r.id;if(f.kind==='record'&&v.text.trim())push(s,{role:'user',kind:'recordInput',text:v.text});clearInput(f);addSuccess(s,'Mianbao has saved it for you.',`Saved this ${r.type==='med'?'medication':'symptom'} record.`,[{label:r.type==='med'?'View medication records':'Open record folder',action:r.type==='med'?'medications':'records',icon:'doc'}]);refresh(s);}catch{api.save();api.renderChat();error('Could not save the entry. Your content is kept. Please retry.');}finally{busy=false;updateComposer();}
  }
  function interceptText(text){const f=activeFlow();if(!f){
      if(/^(?:(?:open|view|my)\s+)?(?:record folder|my records)$/i.test(text)){openRecords();clearInput();return true;}
      if(/^(?:(?:i want to|i would like to|help me|please help me)\s+)?(?:record medication|log medication)$/i.test(text)){clearInput();beginMedication();return true;}
      if(/^(?:(?:view|open|show me)\s+)?(?:health articles|health information)$/i.test(text)){showEducation();clearInput();return true;}
      return false;
    }if(api.getView()!=='chat')return false;
    if(f.editField){submitStep(text);return true;}
    if(f.kind==='record'){captureFields();stopVoice(false);f.phase='cancelled';api.save();return false;}
    if(f.kind==='aid'&&['type','name','region','phone','quantity'].includes(f.step)){submitStep(f.step==='type'?/reimburse/i.test(text)?'reimburse':/direct/i.test(text)?'direct':text:text);return true;}
    if(f.kind==='med'&&['medName','medDose','medNote'].includes(f.step)||f.kind==='enroll'&&['enrollName','enrollIdentity'].includes(f.step)||f.kind==='ae'&&['aeDescription','aeDrug'].includes(f.step)){submitStep(text);return true;}
    api.showToast('Check the current information, or save it and continue chatting.');return true;
  }
  async function compressImage(file){
    if(!file.type.startsWith('image/'))throw new Error('Choose an image file.');if(file.size>10*1024*1024)throw new Error('Images must be smaller than10MB');
    const src=URL.createObjectURL(file);try{const img=new Image();img.src=src;try{await img.decode();}catch{throw new Error('Unable to read this image. Try another complete image.');}const scale=Math.min(1,1200/Math.max(img.width,img.height));const canvas=document.createElement('canvas');canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);return await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Image processing failed')),'image/jpeg',.8));}finally{URL.revokeObjectURL(src);}
  }
  const dataUrl=blob=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob);});
  async function addAudio(blob,flow,duration,name){const id=uid('audio'),epoch=resetRevision;await put('media',{id,blob});if(epoch!==resetRevision){await transact('media','readwrite',s=>s.delete(id));return;}flow.values.media||=[];const m={id,kind:'audio',duration,name:name||'Voice entry'};flow.values.media.push(m);const s=api.getState().sessions.find(s=>s.careFlows?.includes(flow));if(s){push(s,{role:'user',kind:'recordInput',text:'Voice entry',media:[m]});addBot(s,'Your recording is ready to play back. When you save the entry, I will store it with the text and images in your folder.');}api.save();if(activeFlow()?.id===flow.id&&api.getView()==='chat')api.renderChat();}
  async function startVoice(){
    const f=activeFlow();if(!f||f.kind!=='record'||recorder||voiceStarting)return;if(voiceSaving)return error('Saving your last recording. Please wait.');captureFields();
    if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return error('Recording is not supported in this browser. Use text or images instead.');
    voiceStarting=true;updateComposer();try{const acquired=await navigator.mediaDevices.getUserMedia({audio:true});if(activeFlow()?.id!==f.id||f.phase!=='active'||api.getView()!=='chat'){acquired.getTracks().forEach(t=>t.stop());return;}stream=acquired;recordingFlow=f;recordStarted=Date.now();const started=recordStarted;const chunks=[];const mime=['audio/webm;codecs=opus','audio/mp4','audio/webm'].find(x=>MediaRecorder.isTypeSupported(x));recorder=mime?new MediaRecorder(stream,{mimeType:mime}):new MediaRecorder(stream);const current=recorder;current.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};current.onstop=async()=>{const duration=Math.max(1,Math.round((Date.now()-started)/1000));acquired.getTracks().forEach(t=>t.stop());try{if(!current.discard&&chunks.length)await addAudio(new Blob(chunks,{type:current.mimeType}),f,duration);}catch{api.showToast('Could not save the voice note. Please record again.');}finally{voiceSaving=false;updateComposer();}};recorder.start();api.renderChat();voiceTimer=setInterval(()=>{const el=$('#voiceControlLabel');if(el)el.textContent=`Stop recording · ${Math.round((Date.now()-recordStarted)/1000)} s`;},1000);autoStop=setTimeout(()=>stopVoice(false),120000);}catch(e){stream?.getTracks().forEach(t=>t.stop());stream=null;error(e.name==='NotAllowedError'?'Microphone access was not granted. Allow access or type instead.':'Unable to start the microphone. Check your device or type instead.');}finally{voiceStarting=false;updateComposer();}
  }
  function stopVoice(discard=false){if(!recorder)return;captureFields();clearInterval(voiceTimer);clearTimeout(autoStop);const current=recorder;voiceSaving=!discard;current.discard=discard;recorder=null;stream=null;recordingFlow=null;if(current.state!=='inactive')current.stop();if(api.getView()==='chat')api.renderChat();}
  const dayKey=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
  const moods=[['😀','Refreshed'],['🙂','A bit tired'],['😴','Need a nap'],['😟','Not feeling well']];
  const feedback={'Refreshed':'Glad to hear it. Mianbao is here to record today’s small steps with you.','A bit tired':'It sounds like a tiring day. Recording how you feel may help you look back.','Need a nap':'Got it. Mianbao will save how you feel today.','Not feeling well':'Mianbao is here. Record what happened and contact a professional when needed.'};
  const kindName=f=>({record:'Symptom Records',med:'Medication Log',aid:'Benefit application',enroll:'Enrollment documents',ae:'Event records'}[f?.kind]||'Chat with Mianbao');
  function guide(f){
    if(voiceStarting)return {text:'Mianbao is waiting for microphone permission.',help:'Allow microphone access to record, or use text instead.',mode:'listening'};
    if(recorder)return {text:'Mianbao is listening. Take your time.',help:'When finished, choose Stop recording in the card, play it back, then save the entry.',mode:'listening'};
    if(voiceSaving||busy)return {text:'Mianbao is saving your information.',help:'Please wait. A preview will be available after saving.',mode:'receiving'};
    if(!f)return {text:'Mianbao is here. What would you like to talk about?',help:'Ask about services, record symptoms, review medication or explore health information.',mode:'ready'};
    if(f.editField)return {text:'Edit together'+fieldName(f.editField),help:'Send a new'+fieldName(f.editField)+'；Choose Cancel edit if you do not want to make changes.',mode:'guiding'};
    if(f.kind==='record')return {text:f.values.text||f.values.media?.length?'Received. Would you like to add anything else?':'What happened today? Take your time and tell Mianbao.',help:'Type in the record card, or add an image or voice note. Choose Save this entry when ready, and I will place it in your folder.',mode:'guiding'};
    const map={type:'Choose direct payment or reimbursement first.',name:'Next: applicant’s name',region:'Next: region',phone:'Next: contact phone number',quantity:'Next: quantity',images:!f.values.rx?'Next, upload a prescription.':f.values.type==='reimburse'&&!f.values.invoice?'Prescription received. An invoice is still needed.':'Documents ready. Let us review and submit.',confirm:'Finally, review your application.',medName:'Tell Mianbao the medication name first.',medDose:'Next, record what you actually took.',medNote:'Any other notes you would like to add?',medReview:'Review the time and medication status together.',enrollName:'Tell Mianbao the patient’s name first.',enrollIdentity:'Next, calculate age and gender.',enrollImages:'Next, upload diagnostic documents.',enrollConfirm:'Final enrollment review.',aeDescription:'Let us confirm what happened.',aeDrug:'Which medication is this about?',aeConfirm:'Review event details together.'};
    return {text:map[f.step]||'Review this document together.',help:['images','enrollImages'].includes(f.step)?'Use the upload button in the document card, check that the image is clear and complete, then continue.':['confirm','medReview','enrollConfirm','aeConfirm'].includes(f.step)?'Review the information in the chat and edit if needed, then choose Save or Submit.':'Enter the requested information below and send it. Choose Skip for optional information. You can open another feature at any time.',mode:'guiding'};
  }
  function dailyMarkup(){return `<section id="dailyCompanion" class="daily-companion home-companion" aria-label="Mianbao welcome"><div class="companion-story"><div><h3>Hello, I am Mianbao.</h3><p>Here, you can explore health information and record how you have been.<br>Take your time. Tell me what you would like to ask.</p></div><button class="companion-mascot" type="button" data-care-action="askMianbao" aria-label="Ask Mianbao to help"><img src="../assets/mianbao-assistant-user-22.gif" alt="Mianbao by your side"><span>Ask Mianbao</span></button></div></section>`;}
  function renderCompanion(){const el=$('#dailyCompanion');if(el&&['home','chat'].includes(api.getView()))el.outerHTML=dailyMarkup();}
  let imagePurpose='rx', composerKey='';
  function updateComposer(){const current=api.getActive(),active=current&&activeFlow(current),f=active?.kind==='record'?null:active;renderCompanion();const input=$('#chatInput');const nextKey=f?f.id+':'+(f.editField||f.step):'normal:'+(api.getActive()?.id||'home');if(composerKey!==nextKey){input.value=f?(f.composerDraft?.key===nextKey?f.composerDraft.value:''):(api.getActive()?.chatDraft||'');composerKey=nextKey;}
    const editPrompts={when:'Enter the record time, e.g.2026-10-12 18:30',text:'Rewrite the symptom note...',drugName:'Enter a medication name...',dose:'Enter what you actually took...',note:'Enter a note...',description:'Describe what happened again...',name:'Enter the applicant’s name...',region:'Enter your region...',phone:'Input11-digit sample phone number...',quantity:'Enter the number of boxes...'};
    const placeholders={name:'Enter the applicant’s name...',region:'Enter your region...',phone:'Input11-digit sample phone number...',quantity:'Enter the number of boxes...',medName:'Enter a medication name...',medDose:'Enter what you actually took, or choose Skip...',medNote:'Enter a note, or choose Skip...',enrollName:'Enter a sample patient name...',enrollIdentity:'Input18-digit sample number...',aeDescription:'Describe what happened...',aeDrug:'Enter a medication name, or choose Skip...'};
    input.placeholder=f?f.editField?editPrompts[f.editField]:f.kind==='record'?'Describe what happened. Send to add it to the entry...':placeholders[f.step]||'Review and confirm the information in the chat...':'Ask about medication, narcolepsy or benefits...';
    input.maxLength=f?limitFor(f):2000;input.inputMode=f?.kind==='aid'&&['phone','quantity'].includes(f.step)||f?.step==='enrollIdentity'?'numeric':'text';
    const context=$('#composerContext');context.hidden=true;context.textContent='';
    if(f?.kind==='aid'&&f.values.type!=='reimburse')imagePurpose='rx';
    const imageInput=$('#composerImageInput');imageInput.multiple=active?.kind==='record';imageInput.dataset.purpose=f?.kind==='enroll'?'diagnosis':imagePurpose;
    $('#composerTools').innerHTML='';
    const tools=$('#recordMediaTools');if(tools)tools.innerHTML=recordControls();
    document.querySelectorAll('#recordMediaTools button, .material-upload-buttons button').forEach(b=>b.disabled=b.dataset.careAction==='stopVoice'?false:busy||voiceStarting||voiceSaving);
    document.querySelectorAll('#careFlowForm button[type="submit"]').forEach(b=>b.disabled=busy||voiceSaving||voiceStarting);

  }
    
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)renderCompanion();});
  window.addEventListener('focus',renderCompanion);
  new ResizeObserver(()=>{const bottom=$('#chatBottom');$('#appBody').style.paddingBottom=bottom.hidden?'24px':bottom.offsetHeight+16+'px';}).observe($('#chatBottom'));
  function beginEnrollment(){const [s,f]=createFlow('enroll','Complete enrollment',{},{});f.step='enrollName';addBot(s,'Mianbao will help with enrollment. Enter your name below, then upload a sample diagnostic document.');refresh(s);}

  function pauseForChatMedia(){captureFields();const s=api.getActive(),f=s&&activeFlow(s);if(f?.kind==='aid')interruptAid();else if(f){f.phase='paused';api.save();}stopVoice(false);}
  async function saveNativeJourneyRecord(record){
    const media=[];for(const image of record.images||[]){if(!image.dataUrl)continue;const id='native-'+record.id+'-'+image.id,blob=await (await fetch(image.dataUrl)).blob();await put('media',{id,blob});media.push({id,kind:'image',name:image.name||'Record image'});}
    const text=record.description||record.originalText||'',r={id:record.id,nativeJourneyId:record.id,type:'journey',when:record.createdAt,recordDate:record.facts?.date||'',created:record.createdAt,updated:record.updatedAt,title:record.inputMode==='image'?'Image symptom record':'Voice symptom record',text,originalText:record.originalText||'',media};
    await put('records',r);return r;
  }
  async function editRecord(id){try{const r=await read('records',id);if(!r)return api.showToast('Entry not found. Refresh the list.');if(r.nativeJourneyId&&api.openNativeJourney)return api.openNativeJourney(r.nativeJourneyId);const values=r.type==='med'?{when:localTime(new Date(r.when)),drugName:r.title,status:r.status,dose:r.dose||'',note:r.text||'',media:r.media||[]}:{when:localTime(new Date(r.when)),text:r.text||'',media:r.media||[]};const [s,f]=createFlow(r.type==='med'?'med':'record','Edit existing'+(r.type==='med'?'Medication':'Symptom record')+'Record',values,{recordId:r.id,originalCreated:r.created});if(r.type==='med')f.step='medReview';addBot(s,'Here is your entry. Saving your edits updates this entry rather than creating another one.');refresh(s);}catch{api.showToast('Could not load records. Please retry.');}}
  const originalMessage=message;
  function richMessage(m){if(m.kind==='pausedFlow')return '';return originalMessage(m);}
  document.addEventListener('click',e=>{
    const button=e.target.closest('button');if(!button||!button.closest('#device')||button.closest('#careFlowForm')||button.closest('#chatForm'))return;
    const s=api.getActive(),f=s&&activeFlow(s);if(!f)return;
    if(f.kind==='aid'){const id=interruptAid();queueMicrotask(()=>{if(document.querySelector('#careFlowForm')?.dataset.flow===id)api.renderChat();});}
    else if(f.kind==='record'){captureFields();f.phase='cancelled';api.save();queueMicrotask(()=>{if(recordingFlow?.id===f.id)stopVoice(false);if(document.querySelector('#careFlowForm')?.dataset.flow===f.id)api.renderChat();});}
  },true);
  document.addEventListener('click',async e=>{
    const el=e.target.closest('[data-care-action]');if(!el)return;const action=el.dataset.careAction;
    if(action==='resumeAid'||action==='freshAid')resumeAid(el.dataset.draftId,el.dataset.promptId,action==='freshAid');
    if(action==='togglePanel'){const {m}=findPanel(el.dataset.panelId);if(!m)return;captureFields();m.collapsed=!m.collapsed;if(!m.collapsed)for(const other of session().messages)if(other.kind==='appPanel'&&other.id!==m.id&&other.panelType===m.panelType)other.collapsed=true;api.save();api.renderChat();focusPanel(m.id);}
    if(action==='askMianbao'){if(busy||voiceStarting||voiceSaving)return api.showToast(guide(activeFlow()).text);const f=activeFlow();const info=guide(f);addBot(session(),'Mianbao is here.'+info.help);refresh(session());}
    if(action==='editRecord')editRecord(el.dataset.recordId);
    if(action==='cancelEdit'){const f=activeFlow();delete f.editField;delete f.composerDraft;clearInput();api.save();api.renderChat();}
    if(action==='clearOptional'){const f=activeFlow();f.values[f.editField]='';delete f.editField;delete f.composerDraft;clearInput();api.save();api.renderChat();}
    if(action==='aidType')submitStep(el.dataset.value);
    if(action==='sampleIdentity')submitStep('310000199404120020');
    if(action==='sampleEnrollment'){if(busy)return api.showToast('Wait for this image to finish processing.');const f=activeFlow();f.values.diagnosis='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(api.documentSvg('diagnosis'));api.save();api.renderChat();}
    if(action==='medStatus'){activeFlow().values.status=el.dataset.value;api.save();api.renderChat();}
    if(action==='editField'){const f=activeFlow();f.editField=el.dataset.field;api.save();api.renderChat();$('#chatInput').focus();}
    if(action==='imagePurpose'){imagePurpose=el.dataset.value;updateComposer();}
    if(action==='chooseImage'){const f=activeFlow();if(!f||!['record','aid','enroll'].includes(f.kind))return;if(el.dataset.purpose)imagePurpose=el.dataset.purpose;captureFields();updateComposer();$('#composerImageInput').value='';$('#composerImageInput').click();}
    if(action==='articles')openArticles();if(action==='article')openArticle(el.dataset.article);
    if(action==='articleFilter'){articleFilter=el.dataset.filter;updatePanel(el.dataset.panelId,articleListMarkup(el.dataset.panelId));}
    if(action==='recordFilter'){recordsFilter=el.dataset.filter;renderRecordPanel('records',el.dataset.panelId);}
    if(action==='editAid'){const f=activeFlow();f.editingAid=true;f.step='type';addBot(session(),'Check your payment option and application information again.');refresh(session());}
    if(action==='sampleAid'){if(busy)return api.showToast('Wait for this image to finish processing.');const f=activeFlow();f.values.rx='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(api.documentSvg('prescription'));if(f.values.type==='reimburse')f.values.invoice='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(api.documentSvg('invoice'));api.save();api.renderChat();}

    if(action==='startVoice')startVoice();if(action==='stopVoice')stopVoice(false);
    if(action==='clearRecordMedia'){const f=activeFlow();captureFields();stopVoice(true);f.values.media=[];api.save();api.renderChat();}
    if(action==='previewMedia'){el.classList.toggle('expanded');el.setAttribute('aria-expanded',String(el.classList.contains('expanded')));}

  });
  document.addEventListener('submit',e=>{if(e.target.id==='careFlowForm'){e.preventDefault();const fd=new FormData(e.target);submitStep(fd.get('careValue'),fd);}});
  document.addEventListener('input',e=>{if(e.target.id==='recordTextInput'){captureFields();api.save();}if(e.target.id==='chatInput'){const active=api.getActive(),flow=active&&activeFlow(active),f=flow?.kind==='record'?null:flow;if(f&&f.step!=='enrollIdentity'){f.composerDraft={key:composerKey,value:e.target.value};api.save();}else if(!f&&api.getActive()){api.getActive().chatDraft=e.target.value;api.save();}}});
  document.addEventListener('change',async e=>{
    const el=e.target;if(el.id!=='composerImageInput')return;const f=activeFlow();if(!f||!el.files.length)return;if(busy)return error('Processing attachments. Please wait.');captureFields();busy=true;updateComposer();const s=session(),epoch=resetRevision,addedIds=[];
    try{
      if(el.id==='composerImageInput'){
        const files=[...el.files];
        if(f.kind==='aid'||f.kind==='enroll'){const key=el.dataset.purpose,blob=await compressImage(files[0]),id=uid('material');await put('media',{id,blob});addedIds.push(id);if(epoch!==resetRevision){await transact('media','readwrite',s=>s.delete(id));return;}f.values[key]=await dataUrl(blob);push(s,{role:'user',kind:'uploadedMaterial',media:[{id,kind:'image',name:files[0].name}],text:'Uploaded'+(key==='invoice'?'Invoice':key==='diagnosis'?'Diagnostic documents':'Prescription'),flowId:f.id,purpose:key});if(f.kind==='aid'&&f.values.type==='reimburse')imagePurpose=key==='rx'?'invoice':'rx';}
        else if(f.kind==='record'){if((f.values.media||[]).filter(m=>m.kind==='image').length+files.length>4)throw new Error('Each entry can contain up to4 images');const added=[];for(const file of files){const blob=await compressImage(file),id=uid('image');await put('media',{id,blob});addedIds.push(id);const m={id,kind:'image',name:file.name};added.push(m);}if(epoch!==resetRevision){for(const id of addedIds)await transact('media','readwrite',s=>s.delete(id));return;}f.values.media.push(...added);push(s,{role:'user',kind:'recordInput',text:'Upload record images',media:added});}
      }
      if(epoch!==resetRevision)return;if(f.kind==='aid'&&f.phase==='paused')rememberAid(f);if(el.id==='composerImageInput')addBot(s,f.kind==='aid'?(f.values.type==='reimburse'&&!f.values.invoice?'Prescription received. Please upload the invoice next.':'Application images received. Check them, then continue.'):f.kind==='enroll'?'Diagnostic document received. Mianbao will help you review it before submission.':'Image received. I will save it with your text.');api.save();if(activeFlow()?.id===f.id&&api.getView()==='chat')api.renderChat();
    }catch(e){for(const id of addedIds)await transact('media','readwrite',s=>s.delete(id)).catch(()=>{});error(e.message||'Could not save the attachment. Please retry.');}finally{busy=false;el.value='';updateComposer();}
  });
  window.addEventListener('pagehide',()=>stopVoice(true));
  function prepareInitialView(){let changed=false;for(const s of api.getState().sessions)for(const f of s.careFlows||[])if(f.phase==='active'){if(f.kind==='aid'){f.phase='paused';rememberAid(f);changed=true;}else if(f.kind==='record'||f.kind==='ae'){f.phase='cancelled';changed=true;}}if(changed)api.save();}
  function clearChats(){const state=api.getState();for(const s of state.sessions)for(const f of s.careFlows||[])if(f.kind==='aid'&&['active','paused','cancelled'].includes(f.phase))rememberAid(f);resetRevision++;recordPageRevision++;stopVoice(true);$('#chatInput').value='';composerKey='';}
  async function reset(){resetRevision++;dataResetRevision++;recordPageRevision++;stopVoice(true);clearInput();composerKey='';try{await transact('records','readwrite',s=>s.clear());await transact('media','readwrite',s=>s.clear());for(const url of mediaUrls.values())URL.revokeObjectURL(url);mediaUrls.clear();records=[];}catch{}}
  return {dailyMarkup,openPanel,collapsePanel,message:richMessage,flowMarkup,hydrate,showEducation,openRecords,openMedications,beginRecord,beginMedication,beginAid,beforeNavigate:()=>stopVoice(false),prepareInitialView,clearChats,pauseForChatMedia,saveNativeJourneyRecord,interceptText,updateComposer,clearComposer:clearInput,beginEnrollment,reset};
};
