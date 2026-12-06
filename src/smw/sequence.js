export const initialSequence = () => ({
  kind:'Frequency Sweep',mode:'Auto',start:935e6,stop:955e6,step:5e6,
  levelStart:-40,levelStop:-20,levelStep:5,dwell:450,rows:'935e6,-40\n945e6,-45\n955e6,-50'
});

function validPoint([f,level]){
  return Number.isFinite(f+level)&&f>=100e3&&f<=6e9&&level>=-130&&level<=30;
}
export function compile(config,path){
  let points;
  if(config.kind==='List'){
    points=config.rows.trim().split(/\r?\n/).map(row=>{
      const fields=row.split(',').map(part=>part.trim());
      return fields.length===2&&fields.every(Boolean)?fields.map(Number):[NaN,NaN];
    });
  }else{
    const f=config.kind==='Frequency Sweep';
    const [first,last,step] = f
      ? [config.start,config.stop,config.step] : [config.levelStart,config.levelStop,config.levelStep];
    const count=Math.ceil(Math.abs(last-first)/step)+1;
    if(!Number.isFinite(count)||step<=0||count<1||count>200)throw new RangeError('steps');
    const sign=Math.sign(last-first);
    points=Array.from({length:count},(_,i)=>{
      const next=i===count-1?last:first+sign*i*step;
      return f?[next,path.level]:[path.frequency,next];
    });
  }
  if(!points.length||points.length>200||points.some(point=>!validPoint(point)))throw new RangeError('range');
  return points;
}
function apply(path,program){
  const [frequency,level]=program.points[program.index];
  Object.assign(path,{frequency,level});
}
export function start(path,config,points,now){
  const run={mode:config.mode,kind:config.kind,dwell:config.dwell,points,index:0,running:config.mode==='Auto',next:now+config.dwell};
  apply(path,run);return run;
}
export function pulse(path,run,now,external){
  if(!run || (external?!run.mode.startsWith('Extern'):run.mode.startsWith('Extern')))return false;
  if(run.mode.endsWith('Single')){
    if(run.running)return false;
    run.index=0;run.running=true;run.next=now+run.dwell;
  }else if(run.mode.endsWith('Step')){
    run.index=(run.index+1)%run.points.length;
  }else return false;
  apply(path,run);return true;
}
export function tick(path,run,now){
  if(!run?.running||run.next>now)return false;
  const elapsed = Math.floor((now-run.next)/run.dwell)+1;
  const total = run.index+elapsed;
  if(run.mode!=='Auto'&&total>=run.points.length){
    const changed=run.index!==run.points.length-1;
    run.index=run.points.length-1;run.running=false;
    if(changed)apply(path,run);
    return changed;
  }
  run.index=total%run.points.length;
  run.next+=elapsed*run.dwell;
  apply(path,run);return true;
}

