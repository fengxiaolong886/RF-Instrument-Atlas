export const carrier=1850e6;
export const searchBand=[1845e6,1855e6];
export const exclusion=500e3;
export const spurLimit=-50;
export const vnaCenter=947.5e6;
export const labFrequency=1955e6;
export const labLevel=-30;

export const tasks={
  spur:{
    title:['判定近载波杂散','Judge a close-in spur'],
    equipment:['fsw13'], instrument:'FSW13',
    brief:['发射端载波标称 1850 MHz、+10 dBm。检查 1845–1855 MHz 内的杂散，排除载波 ±0.5 MHz。杂散限值为 −50 dBc。自行接线、选择衰减和测量设置，再提交判断。',
      'The transmitter carrier is nominally 1850 MHz at +10 dBm. Check 1845–1855 MHz, excluding ±0.5 MHz around the carrier. The spur limit is −50 dBc. Choose the connection, attenuation and measurement settings, then submit a verdict.'],
    evidence:['采集一条覆盖完整搜索带的频谱。保存的迹线会用于检查载波、搜索带最大响应与可判读范围。',
      'Capture a spectrum that covers the full search band. The saved trace is used to check the carrier, the largest response in the search band, and whether the verdict is supported.'],
    hint:['先检查输入是否过载。比较 RBW 或输入衰减变化前后的迹线，把显示参考电平与输入保护分开考虑。',
      'Check for overload first. Compare traces before and after changing RBW or input attenuation. Consider reference level and input headroom separately.'],
    architecture:'#architecture/fsw13/analysis'
  },
  vna:{
    title:['诊断 VNA 校准后的异常','Diagnose a post-calibration VNA anomaly'],
    equipment:['e5071c'], instrument:'E5071C + N4691B',
    brief:['Port 1／2 完成校准后，原测量链发生了一项变更。用已知直通件检查 S21，定位异常并恢复测量。最终在 947.5 MHz 验证滤波器 S21 ≥ −2 dB、S11 ≤ −15 dB。采集须覆盖 900–1000 MHz。',
      'One change was made to the test chain after ports 1 and 2 were calibrated. Check S21 on the known thru, diagnose the anomaly, and recover. At 947.5 MHz the filter must have S21 ≥ −2 dB and S11 ≤ −15 dB. Captures must cover 900–1000 MHz.'],
    evidence:['依次采集异常直通、修复后的直通、滤波器 S21 和 S11。当前线缆须留在新校准参考面上。',
      'Capture the abnormal thru, the repaired thru, then the filter S21 and S11. Keep the current cables at the new calibration planes.'],
    hint:['先用已知直通件做对照，再核对校准后接线是否改变。查看校准状态并检查 N4691B 的 USB 与射频连接。',
      'Start with the known thru. Check whether cabling changed after calibration, then check the calibration status and the N4691B USB and RF connections.'],
    architecture:'#architecture/e5071c/ecal',
    choices:{cable:['测试线被替换','Test cable was replaced'],ifbw:['IFBW 设置','IFBW setting'],dut:['滤波器自身失配','Mismatch in the filter']}
  },
  cable:{
    title:['验收线缆插损与回损','Verify cable insertion and return loss'],
    equipment:['e5071c'],instrument:'E5071C + N4691B',
    brief:['验收一根匿名 50 Ω 线缆。900–1000 MHz 全频段内，插入损耗不得超过 1.5 dB，两端回波损耗均须至少 15 dB。先在被测线缆的连接面完成双端口校准。',
      'Verify an anonymous 50 Ω cable. Across 900–1000 MHz, insertion loss must be at most 1.5 dB and return loss must be at least 15 dB at both ends. Start with a two-port calibration at the cable connection planes.'],
    evidence:['移除 N4691B 后分别保存 S21、S11 和 S22 的 Log Mag 迹线。每条迹线须覆盖全频段，采样间隔不超过 2 MHz。',
      'Remove the N4691B and capture S21, S11, and S22 in Log Mag. Each trace must cover the entire band with sample spacing no greater than 2 MHz.'],
    hint:['插损取 S21 最低点的相反数，回损取各端反射迹线最高点的相反数。分别检查两端，再作整根线缆的判定。',
      'Insertion loss is the negative of the lowest S21 value. Return loss is the negative of the highest reflection value at each end. Check both ends before deciding.'],
    architecture:'#architecture/e5071c/ecal'
  },
  link:{
    title:['恢复双机链路的预期输出','Restore the expected linked output'],
    equipment:['smw200a','fsw13'], instrument:'SMW200A + FSW13',
    brief:['连接 SMW200A RF A 与 FSW13 RF INPUT。链路中有一项故障，导致预期信号缺失。识别原因、恢复输出，并在 FSW13 上测量。目标为 1955 MHz、−30 dBm。',
      'Connect SMW200A RF A to FSW13 RF INPUT. One fault is hiding the expected signal. Diagnose it, restore the output, and measure it on the FSW13. The target is 1955 MHz at −30 dBm.'],
    evidence:['连续波使用频谱峰值取证。触发调制使用以目标频率为中心、5 MHz 带宽的 Channel Power 取证。',
      'Use a spectrum peak for CW. For triggered modulation, use Channel Power with a 5 MHz channel centered on the target.'],
    hint:['沿 RF A 检查输出状态、A/B 路径、基带状态及触发映射。先验证信号源的状态，再到频谱仪取证。',
      'Trace RF A through the output state, A/B path, baseband state and trigger mapping. Verify the generator before capturing analyzer evidence.'],
    architecture:'#architecture/smw200a/timing',
    choices:{'rf-off':['RF A 输出关闭','RF A output was off'],'wrong-path':['只启用了 RF B','Only RF B was enabled'],trigger:['RF A 基带在等待触发','RF A baseband was waiting for a trigger']}
  }
};

export const verdicts={
  pass:['Pass · 满足要求','Pass · Requirement met'],
  fail:['Fail · 超限','Fail · Requirement exceeded'],
  insufficient:['证据不足','Insufficient evidence']
};

export function attemptFor(id,variant){
  if(id==='spur'){
    const level=[-35,-45,null][variant%3];
    return {id,variant,tones:[[carrier,10],...(level===null?[]:[[1852e6,level]])],expected:level===-35?'fail':'pass'};
  }
  if(id==='link'){
    const fault=['rf-off','wrong-path','trigger'][variant%3];
    return {id,variant,fault,expected:'pass',kind:fault==='trigger'?'iq':'cw'};
  }
  if(id==='cable'){
    return {id,variant,sample:['Nominal cable','Lossy cable','Mismatched cable'][variant%3],
      expected:variant%3===0?'pass':'fail'};
  }
  return {id,variant:0,fault:'cable',expected:'pass'};
}

export function frontEnd(sweep,fixture){
  const pad=fixture.pad;
  const input=fixture.connected?fixture.tones[0][1]-pad:null;
  const gain=sweep.preamplifier?15:0;
  const mixerLimit=-5;
  return {input,pad,gain,overload:input!==null&&input-sweep.attenuation+gain>mixerLimit};
}

function maxPoint(points){
  return points.reduce((best,point)=>!best||point.y>best.y?point:best,null);
}

export function spectrumEvidence(sweep,points,connected,attempt,extra={}){
  const span=sweep.stop-sweep.start;
  const finitePoints=points.filter(point=>Number.isFinite(point.y)&&Number.isFinite(point.x));
  const peak=maxPoint(finitePoints);
  const displayedFloor=sweep.reference-10*sweep.division;
  const visible=Boolean(peak&&peak.y>=displayedFloor&&peak.y<=sweep.reference);
  const evidence={connected,span,start:sweep.start,stop:sweep.stop,rbw:sweep.rbw,reference:sweep.reference,
    attenuation:sweep.attenuation,preamplifier:Boolean(sweep.preamplifier),peak,measurement:sweep.measurement,
    visible,correction:sweep.correction,...extra};
  if(attempt.id!=='spur')return evidence;
  const bins=finitePoints.filter(point=>point.x>=searchBand[0]&&point.x<=searchBand[1]&&Math.abs(point.x-carrier)>exclusion);
  const searchPeak=maxPoint(bins);
  const sorted=bins.map(point=>point.y).sort((a,b)=>a-b);
  const noise=sorted[Math.floor(sorted.length*.75)];
  const binSpacing=span/Math.max(1,finitePoints.length-1);
  const resolution=Math.max(sweep.rbw,binSpacing*.65);
  const selectivity=12.04*(exclusion/resolution)**2;
  const relative=searchPeak&&peak?searchPeak.y-peak.y:null;
  return {...evidence,searchPeak,relative,noise,checks:{
    connection:connected,
    coverage:finitePoints.length>0&&sweep.start<=searchBand[0]&&sweep.stop>=searchBand[1],
    headroom:!(extra.overload??frontEnd(sweep,{connected,tones:attempt.tones,pad:0}).overload)&&Boolean(peak)&&peak.y<=sweep.reference,
    resolution:selectivity>=Math.abs(spurLimit)+6&&binSpacing<=sweep.rbw*.500001,
    sensitivity:Boolean(peak)&&Number.isFinite(noise)&&Math.max(noise+6,displayedFloor)<=peak.y+spurLimit,
    carrier:Boolean(peak)&&Math.abs(peak.x-carrier)<=Math.max(40e3,binSpacing),
    spectrum:sweep.measurement==='Spectrum'
  }};
}

const messages={
  evidence:['已采集可检查的测量证据','Measurement evidence captured'],
  connection:['信号接到正确的 RF 输入','Signal connected to the correct RF input'],
  coverage:['迹线覆盖完整的搜索频段','Trace covers the full search band'],
  headroom:['输入有余量且载波位于显示范围','Input has headroom and carrier is in display range'],
  resolution:['RBW 和采样间隔足以分辨并测量弱杂散','RBW and sample spacing support resolving and measuring a weak spur'],
  sensitivity:['噪底与显示范围足以检查限值','Noise floor and display range support the limit check'],
  carrier:['载波出现在规定频率','Carrier is at the required frequency'],
  spectrum:['用频谱模式采集迹线','Trace was captured in Spectrum mode'],
  initialThru:['用直通对照记录修复前的异常波纹','Abnormal ripple was captured on the known thru'],
  repairedThru:['在当前线缆参考面重校后复测直通','Thru verified after recalibration at the current cable planes'],
  s21:['直通复核后采集滤波器 S21','Filter S21 captured after the thru check'],
  s11:['直通复核后采集滤波器 S11','Filter S11 captured after the thru check'],
  cableS21:['校准后完整采集线缆 S21','Calibrated cable S21 covers the entire band'],
  cableS11:['校准后完整采集线缆 S11','Calibrated cable S11 covers the entire band'],
  cableS22:['校准后完整采集线缆 S22','Calibrated cable S22 covers the entire band'],
  frequency:['实测频率符合目标','Measured frequency meets the target'],
  power:['使用合适的读数验证输出电平','Output level verified using the appropriate measurement'],
  display:['迹线可读，直连路径未添加外部衰减修正','Trace is readable with no external loss correction on the direct connection'],
  diagnosis:['故障判断和注入原因一致','Diagnosis matches the injected fault'],
  verdict:['提交的结论与有效证据一致','Verdict is supported by the evidence']
};

export function grade(attempt,records,answer){
  const latest=records.at(-1);
  const checks={evidence:Boolean(latest)};
  let outcome='insufficient', observation=null;
  if(attempt.id==='spur'&&latest){
    Object.assign(checks,latest.checks);
    if(Object.values(checks).every(Boolean))outcome=latest.relative>spurLimit?'fail':'pass';
    observation=latest;
  }
  if(attempt.id==='vna'){
    const vna=records.map(record=>record.ena).filter(Boolean);
    const valid=read=>read.connected&&read.coverage&&read.format==='Log Mag'&&read.ecalRemoved;
    const before=vna.findIndex(read=>valid(read)&&read.dut==='Thru'&&read.parameter==='S21'&&!read.fresh&&read.ripple>1);
    const after=vna.findIndex((read,index)=>index>before&&valid(read)&&read.dut==='Thru'&&read.parameter==='S21'&&
      read.fresh&&read.corrected&&read.ripple<=.8&&Math.abs(read.value+.12)<=.5);
    const dut=parameter=>vna.slice(after+1).findLast(read=>valid(read)&&read.dut==='Band-pass filter'&&
      read.parameter===parameter&&read.fresh&&read.corrected&&Number.isFinite(read.value));
    const s21=dut('S21'),s11=dut('S11');
    Object.assign(checks,{initialThru:before>=0,repairedThru:before>=0&&after>before,s21:Boolean(after>=0&&s21),s11:Boolean(after>=0&&s11),
      diagnosis:answer.diagnosis===attempt.fault});
    if(checks.repairedThru&&checks.s21&&checks.s11)outcome=s21.value>=-2&&s11.value<=-15?'pass':'fail';
    observation={s21:s21?.value,s11:s11?.value};
  }
  if(attempt.id==='link'){
    const rf=latest?.rf;
    const iq=attempt.kind==='iq';
    Object.assign(checks,{
      connection:Boolean(latest?.connected&&rf?.kind===attempt.kind),
      frequency:Boolean(rf&&Math.abs(rf.frequency-labFrequency)<=50e3&&latest.covered&&
        (iq?Math.abs(latest.bandCenter-labFrequency)<=100e3:Math.abs(latest.peak?.x-labFrequency)<=150e3)),
      power:Boolean(rf&&Math.abs(rf.level-labLevel)<=2&&(iq?latest.measurement==='Channel Power ACLR'&&latest.channelBW===5e6&&
        Number.isFinite(latest.bandPower)&&Math.abs(latest.bandPower-labLevel)<=2:latest.measurement==='Spectrum'&&Math.abs(latest.peak?.y-labLevel)<=2)),
      display:Boolean(latest?.visible&&latest.correction===0),
      diagnosis:answer.diagnosis===attempt.fault
    });
    if(checks.connection&&checks.frequency&&checks.power&&checks.display)outcome='pass';
    observation=latest;
  }
  if(attempt.id==='cable'){
    const reading=(parameter,field)=>records.map(record=>record.ena).findLast(row=>
      row?.dut==='Cable under test'&&row.parameter===parameter&&row.connected&&row.coverage&&row.dense&&
      row.format==='Log Mag'&&row.fresh&&row.corrected&&row.ecalRemoved&&Number.isFinite(row[field]));
    const s21=reading('S21','min'),s11=reading('S11','max'),s22=reading('S22','max');
    Object.assign(checks,{cableS21:Boolean(s21),cableS11:Boolean(s11),cableS22:Boolean(s22)});
    if(s21&&s11&&s22)outcome=-s21.min<=1.5&&-s11.max>=15&&-s22.max>=15?'pass':'fail';
    observation={insertionLoss:s21?-s21.min:null,returnLoss1:s11?-s11.max:null,returnLoss2:s22?-s22.max:null};
  }
  checks.verdict=answer.decision===outcome;
  const passed=attempt.id==='spur'?Boolean(latest&&checks.verdict&&
    (outcome==='insufficient'||outcome===attempt.expected)):Object.values(checks).every(Boolean)&&outcome===attempt.expected;
  return {outcome,passed,observation,checks:Object.entries(checks).map(([key,ok])=>({ok,label:messages[key]}))};
}
