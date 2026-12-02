/* Adjust only the viewport presentation; record, modal and chat logic stay unchanged. */
(() => {
 const mobile=matchMedia('(max-width: 800px), (hover: none) and (pointer: coarse)');
 function activeTextControl(){let el=document.activeElement;try{while(el?.tagName==='IFRAME'&&el.contentDocument)el=el.contentDocument.activeElement}catch{}return el&&((el.tagName==='INPUT'&&!['checkbox','radio','button','submit','file','range','hidden'].includes(el.type))||el.tagName==='TEXTAREA'||el.isContentEditable)}
 let frame=0;
 function update(){frame=0;const vv=window.visualViewport;if(mobile.matches&&vv&&Math.abs(vv.scale-1)<.05&&activeTextControl()&&innerHeight-vv.height>120){document.documentElement.style.setProperty('--app-viewport-height',Math.round(vv.height)+'px')}else document.documentElement.style.removeProperty('--app-viewport-height')}
 function schedule(){if(!frame)frame=requestAnimationFrame(update)}
 window.visualViewport?.addEventListener('resize',schedule);window.visualViewport?.addEventListener('scroll',schedule);window.addEventListener('resize',schedule);window.addEventListener('orientationchange',schedule);document.addEventListener('focusin',schedule);document.addEventListener('focusout',schedule);window.addEventListener('pageshow',schedule);mobile.addEventListener?.('change',schedule);update();
})();
