import { architecture } from '../../devices/architecture.js';

const architectureUrl=(id,stage)=>'#architecture/'+id+(stage?'/'+stage:'');
const deviceUrl=(id,view,target)=>'#device/'+id+'/'+view+'/'+target;

function node(tag,className,text){
  const item=document.createElement(tag);
  if(className)item.className=className;
  if(text)item.textContent=text;
  return item;
}
function link(label,url,className=''){
  const item=node('a',className,label);
  item.href=url;
  return item;
}

export function architectureReturn({id,view,target}){
  const design=architecture.find(item=>item.id===id);
  if(!view||!design)return;
  const stage=[...design.stages,...design.branches].find(item=>item[view]?.[0]===target);
  if(stage)return architectureUrl(id,stage.id);
  if(design.exercise.target.join('/')===view+'/'+target)return architectureUrl(id);
}

function stageLink(stage,design,selected,tr){
  const item=link(tr(...stage.title),architectureUrl(design.id,stage.id),'arch-stage');
  item.setAttribute('aria-controls','architecture-detail');
  item.append(node('span','',tr(...stage.signal)));
  if(stage===selected)item.setAttribute('aria-current','step');
  return item;
}

function stageDetail(stage,design,tr){
  const panel=node('article','arch-detail');
  panel.id='architecture-detail';
  panel.append(node('h3','',tr(...stage.title)),node('p','arch-detail-signal',tr(...stage.signal)),
    node('p','arch-explanation',tr(...stage.detail)));
  const actions=node('div','arch-actions');
  if(stage.part){
    const [id,zh,en]=stage.part;
    actions.append(link(tr('查看部件','Inspect component')+' · '+tr(zh,en),deviceUrl(design.id,'part',id),'arch-action'));
  }
  if(stage.sim){
    const [id,label]=stage.sim;
    actions.append(link(tr('打开模拟器','Open simulator')+' · '+label,deviceUrl(design.id,'sim',id),'arch-action'));
  }
  const refs=node('div','arch-refs');
  for(const id of stage.refs){
    const {url,label}=design.sources[id];
    const reference=link(tr(...label),url);
    reference.target='_blank';reference.rel='noopener';
    refs.append(reference);
  }
  panel.append(actions,refs);
  return panel;
}

function exerciseCard(design,tr){
  const item=node('aside','arch-exercise');
  const exercise=design.exercise;
  const [view,target]=exercise.target;
  const url=view==='lab'?'#lab/'+target:deviceUrl(design.id,view,target);
  item.append(node('h3','',tr(...exercise.title)),node('p','',tr(...exercise.text)),
    link(tr('开始练习 →','Start exercise →'),url,'arch-action'));
  return item;
}

export function renderArchitecture(root,route,devices,tr){
  const byId=new Map(devices.map(device=>[device.id,device]));
  const designs=architecture.filter(item=>byId.has(item.id));
  const design=designs.find(item=>item.id===route.id)??designs[0];

  const compare=node('nav','arch-compare');
  compare.setAttribute('aria-label',tr('按仪器查看系统架构','System architecture by instrument'));
  for(const item of designs){
    const card=link(byId.get(item.id).model,architectureUrl(item.id),'arch-device');
    if(item===design)card.setAttribute('aria-current','true');
    card.append(node('strong','',tr(...item.role)),node('span','',tr(...item.comparison)));
    compare.append(card);
  }
  const selected=[...design.stages,...design.branches].find(item=>item.id===route.target)??design.stages[0];
  const board=node('section','arch-board');
  const heading=node('div','arch-head');
  heading.append(node('h2','',byId.get(design.id).model),node('p','',tr(...design.overview)));
  board.append(heading,node('h3','arch-label',tr('主信号链','Main signal path')));
  const path=node('ol','arch-path');
  for(const stage of design.stages){
    const step=node('li','');
    step.append(stageLink(stage,design,selected,tr));
    path.append(step);
  }
  board.append(path);
  if(design.branches.length){
    const branches=node('div','arch-branches');
    branches.append(...design.branches.map(stage=>stageLink(stage,design,selected,tr)));
    board.append(node('h3','arch-label',tr('分支与支撑功能','Branches and supporting functions')),branches);
  }
  board.append(stageDetail(selected,design,tr));
  const footer=node('div','arch-foot');
  const scope=node('aside','arch-scope');
  scope.append(node('h3','',tr('模型与资料的对应范围','Model and source coverage')),node('p','',tr(...design.scope)));
  footer.append(exerciseCard(design,tr),scope);
  root.replaceChildren(compare,board,footer);
  if(route.target)return root.querySelector('.arch-stage[aria-current="step"]');
  if(route.id)return compare.querySelector('[aria-current]');
}
