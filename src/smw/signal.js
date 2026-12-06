export const pathIds = ['A','B'];
export const destinations = ['RF A','RF B','I/Q OUT 1','I/Q OUT 2','DIG I/Q OUT 1','DIG I/Q OUT 2'];
export const defaultUsers = ['Marker A 1','Marker A 2','Global 1','Global 2','Signal Valid A','None'];
const buildPath = () => ({
  frequency:1e9, level:-30, offset:0, rf:false, mod:false, baseband:false, source:'Custom Digital Mod',
  format:'QPSK', rate:1e6, snr:30, noise:false, input:false, analog:false, iqSource:'Internal',
  trigger:'Internal', triggerMode:'Auto', armed:false, running:false, lteModel:'E-TM1_1__10MHz'
});
export function createState(site = false) {
  const state = { paths:{A:buildPath(), B:buildPath()}, users:[...defaultUsers], reference:'Internal', refFrequency:10e6,
    routing:Object.fromEntries(destinations.map((d,i)=>[d,i%2 ? 'B' : 'A'])),
    enabledIO:Object.fromEntries(destinations.slice(2).map(d=>[d,false])), previous:{} };
  if(site){
    Object.assign(state.paths.A,{frequency:837.5e6,level:-60,source:'EUTRA/LTE'});
    Object.assign(state.paths.B,{frequency:444e6,level:-7.61,source:'ARB'});
  }
  return state;
}
const bounds = { frequency:[100e3,6e9], level:[-130,30], offset:[-50,50], rate:[100,20e6], snr:[-20,80], refFrequency:[1e6,100e6] };
export function setParameter(state,id,key,value){
  const [min,max]=bounds[key];
  if(!Number.isFinite(value)||value<min||value>max)throw new RangeError(key);
  if(key==='refFrequency')state.refFrequency=value;
  else state.paths[id][key]=value;
}
export function toggleGroup(state,key){
  const any=pathIds.some(id=>state.paths[id][key]);
  if(any)state.previous[key]=pathIds.filter(id=>state.paths[id][key]);
  const restore=state.previous[key]??pathIds;
  for(const id of pathIds)state.paths[id][key]=!any&&restore.includes(id);
}
export function setTrigger(state,id,source,mode){
  const path=state.paths[id];
  path.trigger=source; path.triggerMode=mode;
  path.armed=path.baseband && source!=='Internal';
  path.running=path.baseband && source==='Internal';
}
export function toggleBaseband(state,id){
  const path=state.paths[id];
  path.baseband=!path.baseband;
  setTrigger(state,id,path.trigger,path.triggerMode);
}
export function sendTrigger(state,connector){
  const global=state.users[Number(connector.slice(-1))-1];
  const matched=[];
  for(const id of pathIds){
    const path=state.paths[id];
    if(path.armed && path.trigger===global && /^Global [12]$/.test(global)){
      path.armed=false; path.running=true; matched.push(id);
    }
  }
  return matched;
}
export function output(state,id){
  const path=state.paths[id];
  const base={frequency:path.frequency,level:path.level,path:id};
  if(!path.rf)return {...base,type:'off'};
  if(!path.mod)return {...base,type:'cw'};
  if(path.iqSource==='External I/Q')return {...base,type:path.analog?'external':'nodata'};
  const stream=state.routing['RF '+id];
  if(!stream)return {...base,type:'nodata'};
  const source=state.paths[stream];
  if(source.input)return {...base,stream,type:'external'};
  const type=source.armed?'waiting':!source.running?'nodata':source.source==='EUTRA/LTE'?'lte':source.source==='ARB'?'arb':'iq';
  return {...base,stream,type};
}
export function connectorLED(signal){
  if(signal==='None')return 'off';
  return signal.startsWith('Global')?'input':'output';
}
export function parseIQ(text){
  const rows=text.trim().split(/\r?\n/);
  if(/^\s*i\s*,\s*q\s*$/i.test(rows[0]))rows.shift();
  if(!rows.length||rows.length>100000)throw new RangeError('rows');
  return rows.map(row=>{
    const cells=row.split(',').map(cell=>cell.trim());
    const nums=cells.map(Number);
    if(nums.length!==2 || cells.some(cell=>!cell) || nums.some(v=>!Number.isFinite(v)||Math.abs(v)>1))throw new RangeError('IQ');
    return nums;
  });
}
export function makeIQ(settings,count=160){
  let seed=27;
  const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return (seed+.5)/2**32;};
  const scale=10**(-settings.snr/20)/Math.sqrt(2);
  const gaussian=()=>Math.sqrt(-2*Math.log(random()))*Math.cos(2*Math.PI*random())*scale;
  const width={QPSK:2,'16QAM':4,'64QAM':8}[settings.format]??2;
  const norm=Math.sqrt(2*(width*width-1)/3);
  return Array.from({length:count},()=>{
    const axis=()=> (2*Math.floor(random()*width)-width+1)/norm;
    const i=axis(),q=axis();
    return settings.noise?[i+gaussian(),q+gaussian()]:[i,q];
  });
}

