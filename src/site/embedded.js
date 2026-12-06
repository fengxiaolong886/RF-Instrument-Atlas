import { hostLanguageProtocol } from './catalog.js';

export function watchSiteLanguage(applyLanguage){
  if(window.parent===window)return;
  window.addEventListener('message',event=>{
    const {protocol,type,language}=event.data??{};
    if(event.source!==window.parent||protocol!==hostLanguageProtocol||type!=='language')return;
    if(!['zh-CN','en'].includes(language))return;
    document.body.classList.add('site-child');
    applyLanguage(language);
  });
}

export function watchSiteIntent(open){
  if(window.parent===window)return;
  window.addEventListener('message',event=>{
    const {protocol,type,view,target}=event.data??{};
    if(event.source!==window.parent||protocol!==hostLanguageProtocol||type!=='inspect')return;
    if(!['part','sim'].includes(view)||typeof target!=='string')return;
    open(view,target);
  });
}
