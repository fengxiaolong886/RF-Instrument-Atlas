const fswIQ='https://scdn.rohde-schwarz.com/ur/pws/dl_downloads/pdm/cl_manuals/user_manual/1175_6449_01/FSW_IQAnalyzer_UserManual_en_45.pdf#page=23';
const evidence = {
  fsw:{
    cover:['exterior',29,'§4.2'],base:['schematic'],
    front:['exterior',44,'§4.3.1'],rear:['exterior',55,'§4.3.2'],
    att:['function',482,'§7.4.1'],mixer:['function',368,'第 368 页 / p. 368'],
    if:['function',null,'图 5-1 / Fig. 5-1',fswIQ],adc:['function',null,'图 5-1 / Fig. 5-1',fswIQ],
    clock:['function',785,'§11.6'],baseband:['function',61,'§4.3.2.10–11'],
    cpu:['function',58,'§4.3.2.1'],power:['function',58,'§4.3.2.2']
  },
  smw:{
    cover:['exterior',39,'§3.2.1'],base:['schematic'],
    front:['exterior',39,'§3.2.1'],rear:['exterior',46,'§3.2.2'],
    coderA:['function',81,'§3.4.1.2'],coderB:['function',81,'§3.4.1.2'],
    map:['function',83,'§3.4.1.6'],modA:['function',83,'§3.4.1.7'],modB:['function',83,'§3.4.1.7'],
    rfA:['function',83,'§3.4.1.9'],rfB:['function',83,'§3.4.1.9'],
    ref:['function',502,'§8.8'],cpu:['function',50,'§3.2.2.1'],power:['function',51,'§3.2.2.1']
  }
};

export function renderAssemblyEvidence(container,device,id,manual,tr){
  const [kind,page,ref,direct]=evidence[device][id];
  const phrases={
    exterior:['布局依据实拍及面板资料。','Layout follows photographs and panel documentation.'],
    function:['功能说明依据原厂框图或接口章节。机内位置和几何为示意。','Function follows the manufacturer’s diagrams or connector sections. Internal placement and geometry are schematic.'],
    schematic:['装配示意。内部承载件的轮廓和位置待实机核对。','Schematic assembly. Internal support geometry and placement await confirmation.']
  };
  container.replaceChildren(document.createTextNode(tr(...phrases[kind])));
  if(!ref)return;
  const link=document.createElement('a');
  link.href=direct??manual+'#page='+page;
  link.target='_blank';link.rel='noopener';
  link.textContent=tr('原厂出处','Manufacturer source')+' · '+ref;
  container.append(document.createElement('br'),link);
}
