import { verificationProtocol } from '../verification/bridge.js';
import { attemptFor, grade, tasks, verdicts } from '../verification/tasks.js';
import { protocol as rfProtocol, readRF } from '../lab/rf-link.js';
import { hostLanguageProtocol } from './catalog.js';
import { createReport, readHistory, saveReport } from '../verification/history.js';

const text=(tag,copy='',className='')=>Object.assign(document.createElement(tag),{textContent:copy,className});
const anchor=(title,href,style='')=>Object.assign(text('a',title,style),{href});
const button=(title,action)=>Object.assign(text('button',title,'verify-button'),{type:'button',onclick:action});
const display=(value,unit,scale=1)=>Number.isFinite(value)?Number((value/scale).toFixed(2))+' '+unit:'—';
const send=(frame,protocol,type,data={})=>frame?.contentWindow?.postMessage({protocol,type,...data},'*');
const optionsFor=(choices,tr,placeholder)=>[
  new Option(tr(...placeholder),''),
  ...Object.entries(choices).map(([id,name])=>new Option(tr(...name),id))
];

function reading(record,tr){
  const ena=record.ena;
  if(ena){
    if(ena.dut==='Cable under test'){
      const value=ena.parameter==='S21'?ena.min:ena.max;
      return [tr('待验收线缆','Cable under test'),ena.parameter,tr('频段最差读数','Worst reading in band'),
        display(value,'dB'),ena.fresh&&ena.corrected?tr('已在当前参考面校准','Calibrated at the current planes'):''].filter(Boolean).join(' · ');
    }
    const result=[ena.dut==='Thru'?tr('直通','Thru'):tr('带通滤波器','Band-pass filter'),ena.parameter,
      display(ena.value,'dB'),tr('波纹','Ripple')+' '+display(ena.ripple,'dB')];
    if(ena.corrected)result.push(tr('校准修正有效','Correction active'));
    return result.join(' · ');
  }
  const point=record.marker??record.peak;
  const result=[point?display(point.x,'MHz',1e6):tr('无可读迹线','No readable trace')];
  if(point)result.push(display(point.y,'dBm'));
  if(record.marker)result.push('M1');
  if(Number.isFinite(record.rbw))result.push('RBW '+display(record.rbw,'kHz',1e3));
  if(Number.isFinite(record.pad))result.push(tr('外接','External')+' '+display(record.pad,'dB')+' / '+tr('内部','internal')+' '+display(record.attenuation,'dB'));
  if(record.preamplifier)result.push(tr('前置放大开','Preamp on'));
  if(Number.isFinite(record.bandPower))result.push('Channel Power '+display(record.bandPower,'dBm'));
  if(record.overload)result.push(tr('过载','Overload'));
  return result.join(' · ');
}

function evidenceDetails(record,tr){
  const e=record.ena??record;
  const details=[];
  if(Number.isFinite(e.start)&&Number.isFinite(e.stop))details.push(display(e.start,'MHz',1e6)+' – '+display(e.stop,'MHz',1e6));
  if(Number.isFinite(e.reference))details.push('Ref '+display(e.reference,'dBm'));
  if(Number.isFinite(e.vbw))details.push('VBW '+display(e.vbw,'kHz',1e3));
  if(Number.isFinite(e.ifbw))details.push('IFBW '+display(e.ifbw,'kHz',1e3));
  if(Number.isFinite(e.power))details.push(tr('源功率','Source power')+' '+display(e.power,'dBm'));
  if(e.trigger)details.push(e.trigger);
  if(e.measurement)details.push(e.measurement);
  return [reading(record,tr),...details].join(' · ');
}

function downloadReport(report){
  const file=new Blob([JSON.stringify(report,null,2)+'\n'],{type:'application/json'});
  const url=URL.createObjectURL(file);
  const link=anchor('',url);
  link.download='rf-verification-'+report.attempt.id+'-'+report.id+'.json';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export function mountVerification(root,pages,devices){
  const intro=text('div','','intro');
  const heading=text('h1');heading.id='verification-title';heading.tabIndex=-1;
  const list=text('div','','verify-list'), bench=text('div'), historyPane=text('div','','verify-history');
  root.append(intro,list,bench,historyPane);
  let language='zh-CN',active, session;
  let storage;
  try{storage=localStorage;}catch{}
  let history=readHistory(storage),persisted=true;
  let requestId=0;
  const tr=(zh,en)=>language==='en'?en:zh;

  function sendRF(){
    const analyzer=session?.frames.get('fsw13');
    if(analyzer&&session.ready.has('fsw13'))send(analyzer,rfProtocol,'rf',{signal:session.connection==='rf'?session.rf:null});
  }
  function sendFixture(){
    if(session.taskId==='spur'){
      send(session.frames.get('fsw13'),verificationProtocol,'update',{config:{connected:session.connection==='rf',pad:session.pad}});
    }else if(session.taskId==='link')sendRF();
  }
  function makeFrame(state,id){
    const frame=text('iframe');
    const title=devices.find(device=>device.id===id).model;
    frame.title=title;frame.dataset.verificationDevice=id;
    frame.setAttribute('sandbox','allow-scripts allow-forms allow-downloads allow-popups allow-popups-to-escape-sandbox');
    frame.addEventListener('load',()=>{
      if(session!==state)return;
      send(frame,hostLanguageProtocol,'language',{language});
      send(frame,verificationProtocol,'setup',{config:state.attempt});
    });
    frame.srcdoc=pages[id];state.frames.set(id,frame);
    const article=text('section','','verify-station');
    article.append(text('h3',title),frame);
    return article;
  }
  function setCaptureState(){
    const ready=session.ready.size===session.frames.size;
    session.capture.disabled=!ready||Boolean(session.pending);
    session.capture.textContent=session.pending?tr('正在读取…','Reading…'):tr('采集证据','Capture evidence');
    session.status.textContent=ready?'':tr('正在加载虚拟仪器…','Loading virtual instruments…');
  }
  function capture(){
    const id=tasks[session.taskId].equipment.at(-1);
    session.pending=++requestId;
    const state=session,request=session.pending;
    setCaptureState();
    send(session.frames.get(id),verificationProtocol,'capture',{request});
    setTimeout(()=>{
      if(session!==state||state.pending!==request)return;
      state.pending=null;
      setCaptureState();
      state.status.textContent=tr('未收到读数，请重新采集。','No reading received. Capture again.');
    },2500);
  }
  function renderRecords(){
    const {records,recordList}=session;
    recordList.replaceChildren(...records.map(record=>text('li',reading(record,tr))));
    recordList.hidden=!records.length;
    session.empty.hidden=records.length>0;
  }
  function renderReview({review,result,attempt,records,report}=session){
    result.hidden=!review;
    if(!review)return;
    const {observation,outcome,passed,checks}=review;
    const heading=outcome==='insufficient'&&passed
      ? tr('正确识别证据不足，可以继续复测','Insufficient evidence correctly identified. Continue with a new measurement.')
      : passed?tr('任务通过','Task passed'):tr('任务需要复测','Task needs another measurement');
    const rows=checks.map(({ok,label})=>text('li',(ok?'✓ ':'○ ')+tr(...label),ok?'verified':'unmet'));
    const checkList=text('ul');checkList.append(...rows);
    const evidence=text('p');
    if(attempt.id==='spur'&&Number.isFinite(observation?.relative)){
      evidence.textContent=tr('搜索带最高读数相对载波','Highest reading relative to carrier')+' '+display(observation.relative,'dBc');
    }else if(attempt.id==='vna'){
      evidence.textContent='947.5 MHz · S21 '+display(observation?.s21,'dB')+' · S11 '+display(observation?.s11,'dB');
    }else if(attempt.id==='cable'){
      evidence.textContent='900–1000 MHz · '+tr('最大插损','Max insertion loss')+' '+display(observation?.insertionLoss,'dB')+
        ' · '+tr('端口 1 最小回损','Port 1 min return loss')+' '+display(observation?.returnLoss1,'dB')+
        ' · '+tr('端口 2 最小回损','Port 2 min return loss')+' '+display(observation?.returnLoss2,'dB');
    }else if(observation)evidence.textContent=reading(observation,tr);
    const fault=attempt.id==='spur'
      ? attempt.tones.length===1?tr('本题未注入杂散。','No spur was injected in this case.')
        : tr('本题注入','Injected in this case')+' 1852 MHz · '+(attempt.tones[1][1]-10)+' dBc'
      : attempt.id==='cable'
        ? tr('线缆样本','Cable sample')+' · '+tr(...({
          'Nominal cable':['正常线缆','Nominal cable'],'Lossy cable':['高损耗线缆','Lossy cable'],
          'Mismatched cable':['失配线缆','Mismatched cable']
        }[attempt.sample]??['未知样本','Unknown sample']))
        : tr('本题注入','Injected fault')+' · '+tr(...tasks[attempt.id].choices[attempt.fault]);
    const modelLink=anchor(tr('查看对应信号链 →','Review the signal path →'),tasks[attempt.id].architecture,'arch-action');
    const explanation=text('div','','verify-explanation');
    if(attempt.id==='spur'&&observation){
      if(observation.receiverNoise)explanation.append(text('p',
        tr('接收机模型噪声密度','Modeled receiver noise density')+' '+display(observation.receiverNoise.density,'dBm/Hz')+' · '+
        tr('当前 RBW 内的模型噪声功率','Modeled noise power in the current RBW')+' '+display(observation.receiverNoise.power,'dBm')));
      const sameSettings=['start','stop','attenuation','pad','preamplifier','vbw','detector','correction'];
      const previous=records.slice(0,-1).findLast(record=>record.connected&&!record.overload&&
        record.receiverNoise&&record.rbw!==observation.rbw&&sameSettings.every(key=>record[key]===observation[key]));
      if(previous&&observation.connected&&!observation.overload&&observation.receiverNoise)explanation.append(text('p',
        tr('相同链路下的 RBW 对照','RBW comparison with the same signal path')+' · '+
        [previous,observation].map(record=>display(record.rbw,'kHz',1e3)+' / '+display(record.receiverNoise.power,'dBm')).join(' → ')+' · '+
        tr('噪声变化','Noise change')+' '+display(observation.receiverNoise.power-previous.receiverNoise.power,'dB')));
      explanation.append(text('p',tr('缩小 RBW 可降低积分噪声，减轻强载波裙边对杂散的遮盖。缩小 VBW 会让迹线更平滑。输入过载需先用衰减恢复余量。',
        'A narrower RBW reduces integrated noise and carrier-skirt masking. A narrower VBW smooths the trace. Restore front-end headroom with attenuation if the input is overloaded.')));
    }
    if(attempt.id==='vna'){
      const thru=records.map(record=>record.ena).filter(read=>read?.dut==='Thru'&&Number.isFinite(read.ripple));
      if(thru.length>1)explanation.append(text('p',tr('已知直通件的波纹变化','Ripple on the known thru')+' · '+
        display(thru[0].ripple,'dB')+' → '+display(thru.at(-1).ripple,'dB')));
      explanation.append(text('p',tr('重校更新了新线缆测量参考面上的误差系数。先用直通复核，再测被测件。',
        'Recalibration updates error terms at the new cable planes. Verify the thru before measuring the DUT.')));
    }
    if(attempt.id==='link')explanation.append(text('p',tr('信号源设置、实际 RF 输出和频谱仪读数共同构成证据。',
      'Generator settings, active RF output, and analyzer readings together form the evidence.')));
    if(attempt.id==='cable')explanation.append(text('p',tr(...tasks.cable.hint)));
    result.replaceChildren(text('h3',heading),text('p',tr('证据支持的结论','Verdict supported by the evidence')+' · '+tr(...verdicts[outcome])),
      evidence,checkList,text('p',fault),explanation,modelLink);
    if(report){
      const options=text('div','','verify-actions');
      options.append(button(tr('导出本次记录','Export this report'),()=>downloadReport(report)));
      if(active!=='history')options.append(anchor(tr('查看验证记录','View verification history'),'#verification/history'));
      result.append(options);
      if(!persisted)result.append(text('p',tr('浏览器本地存储不可用，关闭页面前可导出记录。',
        'Browser storage is unavailable. Export the report before closing this page.')));
    }
  }

  function renderHistory(){
    historyPane.replaceChildren(anchor(tr('← 所有任务','← All tasks'),'#verification'));
    if(!history.length){
      historyPane.append(text('p',tr('还没有提交记录。完成任务并提交后，结果会出现在这里。',
        'No submissions yet. Complete a task and submit to see it here.')));
      return;
    }
    const format=new Intl.DateTimeFormat(language,{dateStyle:'medium',timeStyle:'short'});
    for(const report of history){
      const {attempt,answer,records}=report,task=tasks[attempt.id];
      const entry=text('details','','verify-history-entry');
      const status=report.review.passed
        ? report.review.outcome==='insufficient'?tr('正确识别证据不足','Insufficient evidence identified'):tr('任务通过','Task passed')
        : tr('需要复测','Retest needed');
      entry.append(text('summary',tr(...task.title)+' · '+format.format(new Date(report.submittedAt))+' · '+status));
      entry.ontoggle=()=>{
        if(!entry.open||entry.children.length>1)return;
        entry.append(text('p',tr('提交的结论','Submitted verdict')+' · '+tr(...verdicts[answer.decision])));
        if(task.choices?.[answer.diagnosis])entry.append(text('p',tr('提交的诊断','Submitted diagnosis')+' · '+tr(...task.choices[answer.diagnosis])));
        const evidence=text('ol');
        evidence.append(...records.map(record=>text('li',evidenceDetails(record,tr))));
        entry.append(evidence);
        const result=text('div','','verify-result');
        entry.append(result);
        renderReview({...report,result,report});
      };
      historyPane.append(entry);
    }
  }
  function begin(id,variant){
    const task=tasks[id];
    const state={taskId:id,attempt:attemptFor(id,variant),variant,frames:new Map(),ready:new Set(),records:[],
      rf:null,pad:0,connection:'',pending:null,review:null};
    session=state;
    const brief=text('div','','verify-brief');
    state.brief=brief;
    const controls=text('div','','verify-controls');
    state.controls=controls;
    const station=text('div','','verify-stations');
    station.classList.toggle('paired',task.equipment.length>1);
    station.append(...task.equipment.map(id=>makeFrame(state,id)));
    const recordPanel=text('div','','verify-records');
    const recordBar=text('div','','verify-recordbar');
    state.capture=button('',capture);
    state.status=text('span');state.status.role='status';
    state.recordTitle=text('h3');
    recordBar.append(state.recordTitle,state.capture,state.status);
    state.empty=text('p');state.recordList=text('ol');
    recordPanel.append(recordBar,state.empty,state.recordList);
    const form=text('form','','verify-form');
    state.form=form;
    state.result=text('div','','verify-result'); state.result.setAttribute('aria-live','polite');
    bench.replaceChildren(brief,controls,station,recordPanel,form,state.result);
    fill();
  }

  function fill(){
    const {taskId,brief,controls,form}=session,task=tasks[taskId];
    const actions=text('div','','verify-actions');
    actions.append(anchor(tr('← 所有任务','← All tasks'),'#verification'),
      button(tr('重做本题','Restart this case'),()=>begin(taskId,session.variant)));
    if(taskId!=='vna')actions.append(button(tr('换一题','Next variant'),()=>begin(taskId,(session.variant+1)%3)));
    const hint=text('details');
    hint.append(text('summary',tr('查看提示','Show hint')),text('p',tr(...task.hint)));
    brief.replaceChildren(actions,text('h2',tr(...task.title)),text('p',tr(...task.brief)),hint);
    controls.replaceChildren();
    if(taskId==='spur'||taskId==='link'){
      const lead=text('label',tr('输入接线','Input connection'));
      const choices={rf:['FSW13 RF INPUT','FSW13 RF INPUT'],trigger:['FSW13 TRIGGER INPUT','FSW13 TRIGGER INPUT']};
      const connection=text('select');connection.id='verify-connection';
      connection.append(...optionsFor(choices,tr,['未连接','Disconnected']));connection.value=session.connection;
      connection.onchange=()=>{session.connection=connection.value;sendFixture();};
      lead.append(connection);controls.append(lead);
    }
    if(taskId==='spur'){
      const label=text('label',tr('外接衰减器','External attenuator')),pad=text('select');
      pad.id='verify-pad';
      for(const value of [0,10,20])pad.add(new Option(value+' dB',value));
      pad.value=session.pad;pad.onchange=()=>{session.pad=Number(pad.value);sendFixture();};
      label.append(pad);controls.append(label,text('p',tr('过载、衰减和前置放大器使用训练模型。','Overload, attenuation and preamplifier behavior follow a training model.')));
    }else if(taskId==='vna'){
      const notes=text('details');
      notes.append(text('summary',tr('查看测试台记录','Inspect bench log')),
        text('p',tr('原校准记录 · Port 2 测试线 C-12。当前接线标签 · Port 2 测试线 C-24。','Calibration log · Port 2 cable C-12. Current cable label · Port 2 cable C-24.')));
      controls.append(notes);
      controls.append(text('p',tr('教学网络模型覆盖 800–1100 MHz。范围外不显示迹线。',
        'The training network covers 800–1100 MHz. Trace data is blank outside this band.')));
    }else if(taskId==='cable'){
      const cable=button('',()=>{
        session.connection=session.connection?'':'cable';
        send(session.frames.get('e5071c'),verificationProtocol,'update',{config:{connected:Boolean(session.connection)}});
        updateCable();
      });
      cable.disabled=!session.ready.has('e5071c');
      cable.id='verify-test-cable';
      const updateCable=()=>{
        cable.textContent=session.connection?tr('断开待验收线缆','Disconnect cable under test'):tr('接入待验收线缆','Connect cable under test');
        cable.setAttribute('aria-pressed',String(Boolean(session.connection)));
      };
      updateCable();
      controls.append(cable,text('p',tr('校准 Port 1／2 后，移除 N4691B，再接入待验收线缆。',
        'Calibrate ports 1 and 2, remove the N4691B, then connect the cable under test.')));
    }
    else controls.append(text('p',tr('源端固定为 SMW200A RF A。触发调制时可在信号源上发送 USER 3 脉冲。','The source connector is SMW200A RF A. For triggered modulation, send a USER 3 pulse on the generator.')));
    session.empty.textContent=tr('暂无证据。在仪器完成测量后采集读数。','No evidence yet. Capture the reading after measuring on the instrument.');
    session.recordTitle.textContent=tr('采集记录','Captured evidence');
    const oldValues=new FormData(form);
    const decision=text('select');decision.name='decision';decision.required=true;
    decision.append(...optionsFor(verdicts,tr,['选择结论','Select a verdict']));
    decision.value=oldValues.get('decision')??'';
    const verdict=text('label',tr('测量结论','Measurement verdict'));verdict.append(decision);
    form.replaceChildren(text('p',tr(...task.evidence)),verdict);
    if(task.choices){
      const diagnosis=text('select');diagnosis.name='diagnosis';diagnosis.required=true;
      diagnosis.append(...optionsFor(task.choices,tr,['选择诊断','Select a diagnosis']));
      diagnosis.value=oldValues.get('diagnosis')??'';
      const label=text('label',tr('故障诊断','Fault diagnosis'));label.append(diagnosis);form.append(label);
    }
    const submit=text('button',tr('提交并查看复盘','Submit and review'),'verify-button');
    submit.type='submit';form.append(submit);
    form.onsubmit=event=>{
      event.preventDefault();
      const answer=Object.fromEntries(new FormData(form));
      if(!session.report||JSON.stringify(session.report.answer)!==JSON.stringify(answer)){
        session.review=grade(session.attempt,session.records,answer);
        const id=Array.from(crypto.getRandomValues(new Uint32Array(3)),word=>word.toString(16).padStart(8,'0')).join('');
        session.report=createReport(session.attempt,session.records,answer,session.review,id,new Date().toISOString());
        ({reports:history,persisted}=saveReport(storage,history,session.report));
      }
      renderReview();
    };
    for(const frame of session.frames.values())send(frame,hostLanguageProtocol,'language',{language});
    setCaptureState();renderRecords();renderReview();
  }

  window.addEventListener('message',event=>{
    if(!session)return;
    const {protocol,type,request,data,signal}=event.data??{};
    const id=tasks[session.taskId].equipment.at(-1);
    if(protocol===rfProtocol&&type==='rf'&&event.source===session.frames.get('smw200a')?.contentWindow){
      session.rf=readRF(signal);sendRF();return;
    }
    if(protocol!==verificationProtocol)return;
    const instrument=[...session.frames].find(([,frame])=>event.source===frame.contentWindow)?.[0];
    if(!instrument)return;
    if(type==='ready'){
      session.ready.add(instrument);
      if(instrument==='fsw13')sendFixture();
      const cable=session.controls.querySelector('#verify-test-cable');
      if(cable&&instrument==='e5071c')cable.disabled=false;
      setCaptureState();
    }
    if(type==='evidence'&&instrument===id&&request===session.pending){
      session.pending=null;
      setCaptureState();
      if(!data){session.status.textContent=tr('仪器暂无可采集读数。','No instrument reading available.');return;}
      const capturedAt=new Date().toISOString();
      session.records.push(id==='e5071c'?{ena:data,capturedAt}:{...data,capturedAt});
      session.review=null;session.report=null;
      renderRecords();renderReview();
    }
  });

  return {render(id,nextLanguage){
    const updateLanguage=nextLanguage!==language;
    language=nextLanguage;
    const inHistory=id==='history';
    list.hidden=Boolean(id);bench.hidden=!id||inHistory;historyPane.hidden=!inHistory;
    heading.textContent=inHistory?tr('验证记录','Verification history'):tr('验证场景','Verification tasks');
    intro.replaceChildren(heading);
    if(inHistory)renderHistory();
    else if(!id){
      intro.append(text('p',tr('按任务搭接、测量、取证和判定。提交后查看诊断与信号链解释。',
        'Set up the bench, measure, capture evidence, and make a verdict. Review the diagnosis and signal path after submitting.')));
      intro.append(anchor(tr('查看验证记录','View verification history'),'#verification/history','arch-action'));
      list.replaceChildren(...Object.entries(tasks).map(([key,task])=>{
        const card=anchor('', '#verification/'+key,'arch-device');
        card.append(text('span',task.instrument),text('strong',tr(...task.title)),text('span',tr(...task.brief)));
        return card;
      }));
    }else if(session?.taskId!==id)begin(id,id==='vna'?0:Math.floor(Math.random()*3));
    else if(updateLanguage||active!==id)fill();
    active=id;
  }};
}
