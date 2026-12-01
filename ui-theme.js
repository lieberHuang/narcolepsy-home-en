/* Reference-led warm orange design system; routing and business storage remain shared. */
let visualLoginConsents={terms:false,information:false};
const visualIconPaths={
 home:'<path d="m3 10 9-7 9 7v10H3Z"/><path d="M8 14c2 3 6 3 8 0"/>',
 folder:'<path d="M3 6h7l2 3h9v12H3Z"/><path d="M3 6V4h7l2 2M9 17h6"/>',
 heart:'<path d="M12 21 3.5 12.5C-2 6 6 0 12 6c6-6 14 0 8.5 6.5Z"/><path d="m8 12 3 3 6-7"/>',
 book:'<path d="M12 5c-3-2-7-2-10 0v15c3-2 7-2 10 0 3-2 7-2 10 0V5c-3-2-7-2-10 0ZM12 5v15M5 8h4M5 12h4M15 8h4M15 12h4"/>',
 user:'<circle cx="12" cy="12" r="9"/><path d="M9 10v4M15 10v4"/>',
 settings:'<path d="m9 3-1 3-3 1 1 3-2 2 2 2-1 3 3 1 1 3h6l1-3 3-1-1-3 2-2-2-2 1-3-3-1-1-3Z"/><circle cx="12" cy="12" r="3"/>',
 back:'<path d="m15 4-8 8 8 8"/>',
 mic:'<rect x="8" y="2" width="8" height="14" rx="4"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8"/>',
 upload:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M12 17V8m-4 4 4-4 4 4"/>',
 record:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>'
};
function uiIcon(name){return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${visualIconPaths[name]||visualIconPaths.record}</svg>`}
function uiCapsule(){return '<span class="wechat-capsule" aria-hidden="true"><i></i><i></i><i></i><b></b><em></em></span>'}
function uiAppBar(title){return `<header class="visual-appbar"><button class="back" data-action="back" aria-label="Back">${uiIcon('back')}</button>${title?`<h1>${esc(title)}</h1>`:''}${uiCapsule()}</header>`}
function uiServiceIcon(index){return `<span class="reference-service-icon reference-service-icon--${index}" aria-hidden="true"></span>`}
function uiQuick(title,dest,index,badge=''){return `<button class="quick" data-go="${dest}">${uiServiceIcon(index)}${badge?`<span class="quick-badge">${esc(badge)}</span>`:''}<span>${title}</span></button>`}
function uiMoodFace(index){return `<span class="mood-face mood-face--${index} mood-face--uploaded" aria-hidden="true"><img src="assets/mianbao-home-user-11.gif" alt=""></span>`}
function uiLoginConsentMarkup(){return `<div class="reference-consents"><label><input id="visualConsentTerms" type="checkbox" ${visualLoginConsents.terms?'checked':''}><span>I have read and agree to <button type="button" data-action="readTerms">《Terms of Service</button> and <button type="button" data-action="readPrivacy">《Privacy Policy</button> and the relevant personal data processing rules</span></label><label><input id="visualConsentInformation" type="checkbox" ${visualLoginConsents.information?'checked':''}><span>I consent to the sharing of necessary personal information with partners under the relevant agreements and to personalized notifications</span></label></div>`}
function visualLoginAllowed(){if(visualLoginConsents.terms&&visualLoginConsents.information)return true;toast('Please read and select both consent checkboxes first.');return false}
function applyVisualSheetTheme(){document.querySelectorAll('#sheet-root img[src="assets/mianbao-lamb.webp"]').forEach(image=>{image.src='assets/mianbao-hero-red.png'})}
function applyVisualTheme(){
 const device=document.querySelector('body>.device');if(!device)return;device.dataset.visualPage=route.name;
 const bar=device.querySelector('.device__status');bar.innerHTML=`<span>9:41</span><div class="visual-status-icons"><svg viewBox="0 0 26 17" aria-hidden="true"><path d="M2 15v-3m5 3V9m5 6V6m5 9V3"/></svg><svg viewBox="0 0 22 17" aria-hidden="true"><path d="M2 5c5-5 13-5 18 0M5 9c3-3 9-3 12 0M9 13c1-1 3-1 4 0"/></svg><i></i></div>`;
 if(['home','special','mine'].includes(route.name)){
  const page=app.querySelector('.page');if(page&&!page.querySelector('.visual-appbar')){const old=page.querySelector(':scope>.page-head');if(old)old.remove();page.insertAdjacentHTML('afterbegin',uiAppBar(route.name==='home'?'':route.name==='special'?'Health Records':'Me'))}
 }
 app.querySelectorAll('img[src="assets/mianbao-lamb.webp"]').forEach(image=>{image.src='assets/mianbao-hero-red.png'});
 applyVisualSheetTheme();
 app.querySelectorAll('img[src="assets/mianbao-doctor.webp"]').forEach(image=>{image.src='assets/mianbao-guide-floating-red.png'});
 if(assistantJourneyEmbed||assistantMedicationEmbed){app.querySelectorAll('img[src="assets/mianbao-guide-floating-red.png"],img[src="assets/mianbao-hero-red.png"]').forEach(image=>image.src='assets/mianbao-assistant-user-22.gif')}
 const profileSetting=app.querySelector('.page--mine .rowicon');if(profileSetting)profileSetting.innerHTML=uiIcon('settings');
}
document.addEventListener('change',event=>{
 if(event.target.id==='visualConsentTerms')visualLoginConsents.terms=event.target.checked;
 if(event.target.id==='visualConsentInformation')visualLoginConsents.information=event.target.checked;
});
