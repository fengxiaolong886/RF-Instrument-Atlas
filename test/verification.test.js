import test from 'node:test';
import assert from 'node:assert/strict';
import { devices, workshops } from '../devices/catalog.js';
import { routeFor } from '../src/site/catalog.js';
import { attemptFor, grade, spectrumEvidence } from '../src/verification/tasks.js';
import { createSweep, tracePoints, receiverNoise } from '../src/fsw/spectrum.js';
import { coversFrequencyRange } from '../src/ena-sweep.js';
import { createAnalyzer } from '../src/simulator-state.js';
import { readSlot, writeSlot } from '../src/ena-storage.js';
import { vnaNetworkResponse } from '../src/verification/vna-network.js';

const trace=(variant, settings={})=>{
  const attempt=attemptFor('spur',variant);
  const sweep={...createSweep(),start:1845e6,stop:1855e6,reference:20,rbw:30e3,vbw:30e3,attenuation:20,signal:'verification',...settings};
  return spectrumEvidence(sweep,tracePoints(sweep,0,{tones:attempt.tones,pad:0,connected:true}),true,attempt);
};

test('verification routes support each task and reject unknown values',()=>{
  assert.deepEqual(routeFor('#verification',devices,workshops),{type:'verification',id:null});
  assert.deepEqual(routeFor('#verification/spur',devices,workshops),{type:'verification',id:'spur'});
  assert.equal(routeFor('#verification/random',devices,workshops).type,'catalog');
});

test('near-carrier task accepts correct decisions and rejects unreadable or overloaded evidence',()=>{
  for(const [variant,decision] of [[0,'fail'],[1,'pass'],[2,'pass']]){
    const attempt=attemptFor('spur',variant), evidence=trace(variant);
    assert.equal(grade(attempt,[evidence],{decision}).passed,true);
    assert.equal(grade(attempt,[evidence],{decision:decision==='pass'?'fail':'pass'}).passed,false);
  }
  const attempt=attemptFor('spur',0);
  for(const overrides of [{rbw:3e6,vbw:3e6},{start:1849e6,stop:1853e6},{attenuation:0},{reference:0},{preamplifier:true},
    {start:1832.5e6,stop:1867.5e6,rbw:10e3,vbw:10e3}]){
    const evidence=trace(0,overrides);
    assert.equal(grade(attempt,[evidence],{decision:'pass'}).outcome,'insufficient');
    assert.equal(grade(attempt,[evidence],{decision:'insufficient'}).passed,true);
  }
  assert.equal(grade(attempt,[],{decision:'insufficient'}).passed,false);
});

test('RF spectrum reference cases separate tone power from noise density and track attenuation',()=>{
  const fixture={connected:true,pad:0,noiseDensity:-150,tones:[[1e9,-20],[1.005e9,-30]]};
  const sweep={...createSweep(),start:.95e9,stop:1.05e9,attenuation:10,rbw:10e6,vbw:10e6};
  const close=(actual,expected,tolerance=.05)=>assert.ok(Math.abs(actual-expected)<tolerance,
    actual+' differs from '+expected);
  const peakAtCarrier=(settings,source)=>tracePoints(settings,0,source)[450].y;
  close(-20-receiverNoise(sweep,fixture).power,60);
  close(-20-receiverNoise({...sweep,rbw:5e6},fixture).power,63.0103);
  close(peakAtCarrier(sweep,fixture),-20+10*Math.log10(1.05));
  const single={...fixture,tones:fixture.tones.slice(0,1)};
  close(peakAtCarrier(sweep,single),-20);
  close(peakAtCarrier({...sweep,rbw:5e6},single),-20);
  close(peakAtCarrier(sweep,{...single,pad:10}),-30);
  close(peakAtCarrier({...sweep,attenuation:20},single),-20);
  close(receiverNoise({...sweep,attenuation:20},fixture).power-receiverNoise(sweep,fixture).power,10);
  const meanFloor=vbw=>{
    const points=tracePoints({...sweep,vbw},0,{...fixture,connected:false});
    return 10*Math.log10(points.reduce((sum,p)=>sum+10**(p.y/10),0)/points.length);
  };
  close(meanFloor(10e6),meanFloor(100e3));
});

test('VNA requires the before and after measurements, a new cable-plane calibration and both DUT parameters',()=>{
  const attempt=attemptFor('vna',0);
  const base={connected:true,parameter:'S21',format:'Log Mag',start:900e6,stop:1e9,coverage:true,corrected:true,ecalRemoved:true};
  const record=(fields)=>({ena:{...base,...fields}});
  const history=[record({dut:'Thru',ripple:2.8,value:-2}),record({dut:'Thru',ripple:.5,value:-.12,fresh:true}),
    record({dut:'Band-pass filter',value:-1.4,fresh:true}),record({dut:'Band-pass filter',parameter:'S11',value:-23,fresh:true})];
  assert.equal(grade(attempt,history,{decision:'pass',diagnosis:'cable'}).passed,true);
  assert.equal(grade(attempt,history.slice(1),{decision:'pass',diagnosis:'cable'}).passed,false);
  assert.equal(grade(attempt,history.slice(0,-1),{decision:'pass',diagnosis:'cable'}).passed,false);
  assert.equal(grade(attempt,history,{decision:'pass',diagnosis:'ifbw'}).passed,false);
  assert.equal(grade(attempt,history.toReversed(),{decision:'pass',diagnosis:'cable'}).passed,false);
  const gapped=history.map(({ena})=>({ena:{...ena,coverage:false}}));
  assert.equal(grade(attempt,gapped,{decision:'pass',diagnosis:'cable'}).passed,false);
  const processed=history.with(3,{ena:{...history[3].ena,format:'Processed'}});
  assert.equal(grade(attempt,processed,{decision:'pass',diagnosis:'cable'}).passed,false);
  const segment=(start,stop)=>({on:true,start,stop});
  assert.equal(coversFrequencyRange({sweepType:'Segment',segments:[segment(900e6,920e6),segment(946e6,1e9)]},900e6,1e9),false);
  assert.equal(coversFrequencyRange({sweepType:'Segment',segments:[segment(900e6,950e6),segment(950e6,1e9)]},900e6,1e9),true);
});

test('VNA calibration provenance survives state and calibration recall',()=>{
  const sim=createAnalyzer();
  sim.setupVerification();
  sim.setDut('Thru');
  assert.equal(sim.trace.verificationRead.fresh,false);
  const bandRipple=()=>{
    const levels=sim.trace.samples.filter(point=>point[0]>=900e6&&point[0]<=1e9).map(point=>point[1]);
    return Math.max(...levels)-Math.min(...levels);
  };
  assert.ok(bandRipple()>1);
  const staleExport=sim.exportSnP(2);
  sim.connectEcal('USB',1);
  sim.connectEcal('A',1);
  sim.connectEcal('B',2);
  sim.press('cal');
  for(const key of ['ECal','2-Port ECal','Port 1-2'])sim.choose(key);
  sim.connectEcal('A',null);
  sim.connectEcal('B',null);
  sim.tick();
  assert.equal(sim.trace.verificationRead.fresh,true);
  assert.ok(bandRipple()<.8);
  assert.notEqual(sim.exportSnP(2),staleExport);
  sim.saveType='State & Cal';
  assert.equal(writeSlot(sim,'State01'),true);
  sim.channel.calibrationSets=[];
  assert.equal(readSlot(sim,'State01'),true);
  sim.tick();
  assert.equal(sim.trace.verificationRead.fresh,true);
  assert.equal(sim.trace.verificationRead.corrected,true);
});

test('VNA cable fault generates separate raw, stale and corrected complex responses',()=>{
  const frequencies=Array.from({length:201},(_,index)=>900e6+index*500e3);
  const ripple=mode=>{
    const levels=frequencies.map(frequency=>vnaNetworkResponse('Thru','S21',frequency,mode)[0]);
    return Math.max(...levels)-Math.min(...levels);
  };
  assert.ok(ripple('stale')>1);
  assert.ok(ripple('recalibrated')<.05);
  assert.notDeepEqual(vnaNetworkResponse('Thru','S21',947.5e6,'stale'),
    vnaNetworkResponse('Thru','S21',947.5e6,'raw'));
  assert.ok(vnaNetworkResponse('Band-pass filter','S21',947.5e6,'recalibrated')[0]>-2);
  assert.ok(vnaNetworkResponse('Band-pass filter','S11',947.5e6,'recalibrated')[0]<-15);
  assert.equal(vnaNetworkResponse('Thru','S31',947.5e6,'stale'),null);
  assert.equal(vnaNetworkResponse('Thru','S21',20e9,'stale'),null);
});

test('two-instrument diagnostics require a connected measured output, not a changed setting alone',()=>{
  const attempt=attemptFor('link',2);
  const evidence={connected:true,rf:{kind:'iq',frequency:1955e6,level:-30},bandPower:-30,span:20e6,covered:true,
    measurement:'Channel Power ACLR',bandCenter:1955e6,channelBW:5e6,correction:0,visible:true};
  assert.equal(grade(attempt,[{...evidence,connected:false}],{decision:'pass',diagnosis:'trigger'}).passed,false);
  assert.equal(grade(attempt,[{...evidence,bandCenter:1970e6}],{decision:'pass',diagnosis:'trigger'}).passed,false);
  assert.equal(grade(attempt,[{...evidence,visible:false}],{decision:'pass',diagnosis:'trigger'}).passed,false);
  assert.equal(grade(attempt,[{...evidence,rf:{...evidence.rf,level:-40},correction:10}],{decision:'pass',diagnosis:'trigger'}).passed,false);
  assert.equal(grade(attempt,[evidence],{decision:'pass',diagnosis:'trigger'}).passed,true);
});

test('cable acceptance uses worst-case insertion and both return-loss readings over the band',()=>{
  const attempt=attemptFor('cable',0);
  const record=(parameter,min,max)=>({ena:{dut:'Cable under test',parameter,min,max,
    connected:true,coverage:true,dense:true,format:'Log Mag',ecalRemoved:true,corrected:true,fresh:true}});
  const captures=[record('S21',-.5,-.3),record('S11',-30,-20),record('S22',-27,-19)];
  assert.equal(grade(attempt,captures,{decision:'pass'}).passed,true);
  assert.equal(grade(attempt,captures.slice(0,2),{decision:'pass'}).outcome,'insufficient');
  assert.equal(grade(attempt,captures.with(0,record('S21',-2,-.3)),{decision:'fail'}).outcome,'fail');
  assert.equal(grade(attempt,captures.with(2,record('S22',-27,-12)),{decision:'fail'}).outcome,'fail');
  assert.equal(grade(attempt,captures.with(2,{ena:{...captures[2].ena,dense:false}}),{decision:'pass'}).outcome,'insufficient');
});
