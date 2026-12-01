/* Homepage companion: archive -> medication -> daily voice record. */
let homeCompanionVisit={wasHome:false,day:'',stage:'idle',afterArchive:false,voiceStampAttempted:false};
let homeMedicationDraft=null;
let homeCompanionTuckTimer=null,homeCompanionManualOpen=false,homeCompanionDeferredStage='';
function homeCompanionIsTucked(){return homeGuideData().mascotTucked===true}
const HOME_COMPANION_IDLE_MS=5000;
function clearHomeCompanionTuck(){clearTimeout(homeCompanionTuckTimer);homeCompanionTuckTimer=null}
function homeCompanionCanAutoTuck(){return route.name==='home'&&state.authStatus==='active'&&!assistantJourneyEmbed&&!assistantMedicationEmbed&&!homeCompanionIsTucked()&&!document.hidden&&!sheet&&!homeVoiceCapture}
function tuckHomeCompanion(){clearHomeCompanionTuck();if(route.name!=='home')return;if(!homeGuideWrite({mascotTucked:true},'Please try closing Mianbao again.'))return;homeCompanionManualOpen=false;refreshHomeCompanion()}
function armHomeCompanionTuck(){clearHomeCompanionTuck();if(!homeCompanionCanAutoTuck())return;homeCompanionTuckTimer=setTimeout(()=>{homeCompanionTuckTimer=null;if(homeCompanionCanAutoTuck())tuckHomeCompanion()},HOME_COMPANION_IDLE_MS)}
function syncHomeCompanionTuck(){if(!homeCompanionCanAutoTuck()){clearHomeCompanionTuck();return}if(!homeCompanionTuckTimer)armHomeCompanionTuck()}
function revealHomeCompanion(){if(!homeGuideWrite({mascotTucked:false},'Please try opening Mianbao again.'))return;homeCompanionManualOpen=true;if(homeCompanionVisit.stage==='idle'&&homeCompanionDeferredStage)homeCompanionVisit.stage=homeCompanionDeferredStage;refreshHomeCompanion();armHomeCompanionTuck()}

const homeCompanionDay=()=>journeyBusinessDate(new Date().toISOString());
function homeGuideData(){const value=state.homeGuide&&typeof state.homeGuide==='object'?state.homeGuide:{};return {...value,medicationResponses:Array.isArray(value.medicationResponses)?value.medicationResponses:[]}}
function homeGuideWrite(patch,error='Not saved yet. Please retry.'){
 const previous=state.homeGuide;state.homeGuide={...homeGuideData(),...patch};
 try{store();return true}catch{state.homeGuide=previous;toast(error);return false}
}
function homeGuideValidDay(day){if(!/^\d{4}-\d{2}-\d{2}$/.test(day||''))return false;const date=new Date(day+'T00:00:00Z');return Number.isFinite(+date)&&date.toISOString().slice(0,10)===day}
function homeGuideMedicationDay(record){
 if(homeGuideValidDay(record?.day))return record.day;
 const value=record?.time||record?.recordedAt;return Number.isFinite(Date.parse(value))?journeyBusinessDate(value):'';
}
function homeGuideHasRecentMedication(){
 const day=homeCompanionDay(),start=journeyShiftDate(day,-13);
 return state.meds.some(record=>{const date=homeGuideMedicationDay(record);return date>=start&&date<=day&&record.usingMedication!==false&&!['notTaken','not-taken','missed','paused','Not taken','Missed','Pause'].includes(record.status)});
}
function homeGuideHasVoiceToday(){
 const day=homeCompanionDay();return allJourneyRecords().some(record=>{
  const at=record.updatedAt||record.createdAt;return Boolean(String(record.originalText||record.originalTranscript||'').trim())&&Number.isFinite(Date.parse(at))&&journeyBusinessDate(at)===day;
 });
}
function homeCompanionBeforeRender(){
 if(route.name!=='home'||state.authStatus!=='active'||assistantJourneyEmbed||assistantMedicationEmbed){clearHomeCompanionTuck();closeHomeVoiceOverlay();delete homeCompanionVisit.voiceSuccess;homeCompanionVisit.wasHome=false;return}
 const day=homeCompanionDay();
 if(!homeCompanionVisit.wasHome||homeCompanionVisit.day!==day){
  const afterArchive=homeCompanionVisit.afterArchive;
  homeCompanionVisit={wasHome:true,day,stage:!hasPatientArchive()?'archive':afterArchive||!homeGuideHasRecentMedication()?'medication':homeGuideData().voiceAskedDay===day||homeGuideHasVoiceToday()?'idle':'voice',afterArchive:false,voiceStampAttempted:false};
 }
 if(homeCompanionVisit.stage==='voice'&&!homeCompanionVisit.voiceStampAttempted){
  homeCompanionVisit.voiceStampAttempted=true;
  homeGuideWrite({voiceAskedDay:day},'This response has not been saved. You can still continue recording.');
 }
}
function homeCompanionBenefitText(){return {unclaimed:'Your medication benefit has not been claimed.',reviewing:'Your medication benefit application is under review. Mianbao will help you follow its progress.','claimed-unrecorded':'Today’s medication has not been recorded.','claimed-recorded':'Today’s medication is recorded.'}[homeStatus()]}
function homeCompanionBubbleMarkup(){
 if(homeCompanionVisit.voiceSuccess)return `<section class="home-companion-bubble home-companion-success" role="status"><p><strong>Your entry is saved!</strong><br>Mianbao saved this symptom entry for you.</p></section>`;
 const stage=homeCompanionVisit.stage;
 if(stage==='archive')return `<section class="home-companion-bubble" data-home-guide-stage="archive" aria-label="Mianbao profile guidance"><p>Shall we get to know each other first?<br>Tell me your diagnosis date and current medications. I will keep them organized.</p><div class="home-companion-actions"><button class="home-companion-primary" data-action="beginPatientArchive">Create profile</button><button class="home-companion-secondary" data-action="homeGuideLater">Later</button></div></section>`;
 if(stage==='medication')return `<section class="home-companion-bubble" data-home-guide-stage="medication" aria-label="Mianbao medication prompt"><p>Have you been taking any medication recently?<br>Tell Mianbao what you actually took, so you can review it later.</p><div class="home-companion-actions"><button class="home-companion-primary" data-action="homeGuideMedication">Record medication</button><button class="home-companion-secondary" data-action="homeGuideLater">Later</button></div></section>`;
 if(stage==='voice')return `<section class="home-companion-bubble" data-home-guide-stage="voice" aria-label="Mianbao daily voice prompt."><p>How are you feeling today?<br>Would you like to tell Mianbao in a voice note? I will help turn it into a symptom record.</p><div class="home-companion-actions"><button class="home-companion-primary" data-action="homeGuideVoice">Voice entry</button><button class="home-companion-secondary" data-action="homeGuideLater">Later</button></div></section>`;
 if(homeCompanionManualOpen)return `<section class="home-companion-bubble" aria-label="Mianbao record guidance"><p>I am here whenever you need me.<br>Would you like to record how you feel or add a medication entry?</p><div class="home-companion-actions"><button class="home-companion-primary" data-action="homeGuideVoice">Voice entry</button><button class="home-companion-secondary" data-action="homeGuideMedication">Medication</button><button class="home-companion-secondary" data-action="homeGuideLater">Later</button></div></section>`;
 return '';
}
function renderHomeCompanionLayer(){
 let layer=document.getElementById('home-companion-layer');
 const visible=route.name==='home'&&state.authStatus==='active'&&!assistantJourneyEmbed&&!assistantMedicationEmbed;
 if(!visible){if(layer){layer.hidden=true;layer.innerHTML=''}return}
 if(!layer){layer=document.createElement('div');layer.id='home-companion-layer';layer.className='home-companion-floating-layer';layer.setAttribute('aria-label','Mianbao floating record assistant.');document.querySelector('.device').append(layer)}
 const tucked=homeCompanionIsTucked();layer.classList.toggle('is-tucked',tucked);
 const content=`<div class="home-companion-floating-prompt" aria-live="polite">${homeCompanionBubbleMarkup()}</div><button class="home-floating-mascot" type="button" data-action="homeCompanionTap" aria-expanded="${!tucked}" aria-label="${tucked?'Open Mianbao guidance':hasPatientArchive()?'Tap Mianbao to record a voice note':'Tap Mianbao to create a profile'}"><picture class="home-mascot-art"><source media="(prefers-reduced-motion: reduce)" srcset="assets/mianbao-peek-wave-v1-poster.png"><img src="assets/mianbao-peek-wave-v1.gif" alt="${tucked?'Mianbao peeking out and waving hello.':'Mianbao waving and blinking.'}"></picture><span>${tucked?'Open Mianbao':'Mianbao is here'}</span></button>`;
 if(layer.innerHTML!==content)layer.innerHTML=content;
 layer.hidden=false;
 syncHomeCompanionTuck();
}
function refreshHomeCompanion(){
 if(route.name!=='home')return;
 const copy=document.querySelector('.page--home .home-benefit-copy strong');if(copy)copy.textContent=homeCompanionBenefitText();
 renderHomeCompanionLayer();
}
function advanceHomeCompanionToVoice(){
 const day=homeCompanionDay();homeCompanionVisit.stage=homeGuideData().voiceAskedDay===day||homeGuideHasVoiceToday()?'idle':'voice';
 homeCompanionVisit.voiceStampAttempted=false;homeCompanionBeforeRender();refreshHomeCompanion();
}
function homeMedicationInitialDraft(){return {id:uid(),using:'',at:homeMedicationLocalNow(),drugName:state.patientArchive?.currentDrugs==='No current medication'?'':String(state.patientArchive?.currentDrugs||'').slice(0,200),note:''}}
function homeMedicationLocalNow(){const value=new Date();return new Date(value.getTime()-value.getTimezoneOffset()*60000).toISOString().slice(0,16)}
function homeMedicationFormMarkup(){
 const d=homeMedicationDraft||homeMedicationInitialDraft();homeMedicationDraft=d;
 return `<div class="home-medication-intro"><img src="assets/mianbao-doctor.webp" alt="Mianbao records your medication."><p>Enter what actually happened.，<br>Mianbao will keep this medication entry for you.</p></div><form data-form="homeMedication"><fieldset class="home-medication-choice"><legend>Have you been taking any medication recently?</legend><label><input type="radio" name="using" value="yes" ${d.using==='yes'?'checked':''} required> Taking medication</label><label><input type="radio" name="using" value="no" ${d.using==='no'?'checked':''} required> Not taking medication</label></fieldset><div id="homeMedicationDetails" ${d.using!=='yes'?'hidden':''}><div class="form-field"><label for="homeMedicationDrug">Medication actually used</label><input id="homeMedicationDrug" name="drugName" maxlength="200" value="${esc(d.drugName)}" placeholder="Enter the medication you actually use." ${d.using==='yes'?'required':'disabled'}></div><div class="form-field"><label for="homeMedicationAt">Medication time</label><input id="homeMedicationAt" type="datetime-local" name="at" value="${esc(d.at)}" max="${homeMedicationLocalNow()}" ${d.using==='yes'?'required':'disabled'}></div><div class="form-field"><label for="homeMedicationNote">Medication details (optional)</label><textarea id="homeMedicationNote" name="note" maxlength="500" rows="2" placeholder="Add more details based on what actually happened." ${d.using==='yes'?'':'disabled'}>${esc(d.note)}</textarea></div></div><p id="homeMedicationError" class="home-medication-error" role="alert"></p><button class="btn full" type="submit">Save medication details</button><button class="btn ghost full" type="button" data-go="med" style="margin-top:9px">View medication records</button></form>`;
}
function saveHomeMedication(form){
 if(sheet!=='homeMedication'||!homeMedicationDraft)return;
 const fields=new FormData(form),using=fields.get('using');const error=message=>{$('#homeMedicationError').textContent=message};
 if(!['yes','no'].includes(using))return error('Select whether you currently take medication.');
 const drugName=String(fields.get('drugName')||'').trim(),note=String(fields.get('note')||'').trim(),at=String(fields.get('at')||'');
 let time;if(using==='yes'){
  if(!drugName||drugName.length>200)return error('Enter the medication you actually use, up to200 characters');
  time=new Date(at);if(!at||!Number.isFinite(+time)||+time>Date.now())return error('Choose a valid medication time that is not in the future.');
  if(note.length>500)return error('Medication details: maximum500 characters');
 }
 const previousMeds=state.meds,previousGuide=state.homeGuide,d=homeMedicationDraft;
 const entry=using==='yes'?{id:d.id,time:time.toISOString(),day:journeyBusinessDate(time),status:'taken',usingMedication:true,drugName,note:note||'Medication taken',source:'home-companion',recordedAt:dt()}:null;
 if(entry)state.meds=[...previousMeds.filter(item=>item.id!==entry.id),entry];
 const response={id:'response-'+d.id,usingMedication:using==='yes',time:dt(),day:homeCompanionDay(),medicationId:entry?.id||null};
 state.homeGuide={...homeGuideData(),medicationResponses:[...homeGuideData().medicationResponses.filter(item=>item.id!==response.id),response]};
 try{store()}catch{state.meds=previousMeds;state.homeGuide=previousGuide;return error('Could not save. Your content is kept. Please retry.')}
 homeMedicationDraft=null;sheet=null;homePreviewState=null;renderSheet();advanceHomeCompanionToVoice();
 toast(entry?'Medication entry saved.':'Recorded: not currently taking medication.');
}
function openHomeGuidedVoice(){openHomeVoiceOverlay()}
function handleHomeCompanionAction(name){
 if(!['homeCompanionTap','homeGuideMedication','homeGuideVoice','homeGuideLater'].includes(name))return false;
 if(route.name!=='home'||state.authStatus!=='active')return true;
 if(name==='homeGuideMedication'){homeMedicationDraft=homeMedicationInitialDraft();openSheet('homeMedication');return true}
 if(name==='homeGuideVoice'){openHomeGuidedVoice();return true}
 if(name==='homeCompanionTap'){
  if(homeCompanionIsTucked()){revealHomeCompanion();return true}
  if(!hasPatientArchive()){homeCompanionVisit.stage='archive';refreshHomeCompanion()}else openHomeGuidedVoice();return true;
 }
 if(homeCompanionVisit.stage==='archive'&&!homeGuideWrite({},'Action not saved. Please retry.'))return true;
 if(homeCompanionVisit.stage==='voice'&&!homeGuideWrite({voiceAskedDay:homeCompanionDay()},'Action not saved. Please retry.'))return true;
 homeCompanionDeferredStage=homeCompanionVisit.stage;homeCompanionVisit.stage='idle';tuckHomeCompanion();return true;
}
document.addEventListener('change',event=>{
 if(event.target.name!=='using'||!event.target.closest('[data-form="homeMedication"]'))return;
 homeMedicationDraft.using=event.target.value;const details=$('#homeMedicationDetails');details.hidden=event.target.value!=='yes';
 details.querySelectorAll('input,textarea').forEach(input=>{input.disabled=event.target.value!=='yes';input.required=event.target.value==='yes'&&input.name!=='note'});
 $('#homeMedicationError').textContent='';
});
document.addEventListener('input',event=>{
 if(!homeMedicationDraft||!event.target.closest('[data-form="homeMedication"]'))return;
 if(['drugName','at','note'].includes(event.target.name))homeMedicationDraft[event.target.name]=event.target.value;
});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){clearHomeCompanionTuck();return}
 if(typeof route==='undefined'||route.name!=='home'||state.authStatus!=='active')return;
 homeCompanionVisit.wasHome=false;homeCompanionBeforeRender();refreshHomeCompanion();
});
window.addEventListener('focus',()=>{
 if(typeof route==='undefined'||route.name!=='home'||homeCompanionVisit.day===homeCompanionDay())return;
 homeCompanionBeforeRender();refreshHomeCompanion();
});

// Every visible home companion retracts after 5 seconds of inactivity.
document.addEventListener('pointerdown',event=>{if(!event.target.closest('#home-companion-layer')||event.target.closest('[data-action="homeGuideLater"]'))return;armHomeCompanionTuck()});
document.addEventListener('keydown',event=>{if(event.target.closest('#home-companion-layer'))armHomeCompanionTuck()});
window.addEventListener('pagehide',clearHomeCompanionTuck);
