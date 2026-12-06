import { mountPanelViewer } from './viewer.js';

export function mountHardwareInspection(el,button,tr,specs,manual,selection,operate,canOperate){
  const viewport=el('panel-model');
  let viewer, side;
  const choose=id=>{
    if(!side||!specs[side].parts.some(part=>part.id===id))return;
    selection[side]=id;update(side);
  };
  el('panel-fit').onclick=()=>viewer?.fit();
  el('panel-angle').onclick=()=>viewer?.align(true);
  el('panel-detail').onclick=()=>viewer?.detail();
  function update(next){
    side=next;
    if(!viewer&&!viewport.dataset.failed){
      try{viewer=mountPanelViewer(viewport,specs,choose);}
      catch{viewport.dataset.failed='1';}
    }
    if(!viewer)viewport.textContent=tr('浏览器无法显示三维面板。右侧目录仍可操作。','3D rendering is unavailable. Parts remain accessible in the directory.');
    viewport.setAttribute('aria-label',side==='front'?tr('三维前面板','3D front panel'):tr('三维后面板','3D rear panel'));
    viewer?.show(side);
    const parts=specs[side].parts;
    const part=parts.find(p=>p.id===selection[side])??parts[0];
    viewer?.select(part.id);
    const list=el('part-list');list.className='list';
    if(list.dataset.side!==side){
      list.dataset.side=side;
      list.replaceChildren(...parts.map(p=>{
        const control=button(p.label,()=>choose(p.id));
        control.dataset.part=p.id;return control;
      }));
    }
    for(const control of list.children){
      control.setAttribute('aria-pressed',String(control.dataset.part===part.id));
      const entry=parts.find(p=>p.id===control.dataset.part);control.title=tr(entry.zh,entry.en);
    }
    el('part-title').textContent=part.label;
    el('part-description').textContent=tr(part.zh,part.en);
    const source=el('part-source');source.hidden=part.page===null;source.href=manual+'#page='+part.page;
    el('part-operate')?.remove();
    if(part.kind==='key'||canOperate(part.id)){
      const action=button(tr('在训练台操作','Operate in trainer'),()=>operate(part.id));
      action.id='part-operate';source.after(action);
    }
  }
  return {update};
}
