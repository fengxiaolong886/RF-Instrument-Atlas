import * as T from 'three';
import { faceProjector, panelPartType } from './layout.js';

const colors = {frame:0xb5ad91,keys:0x333c40,silver:0x9c9988,black:0x24292b,
  dark:0x161c21,steel:0x9d9e98,edge:0xcdc5aa,bezel:0x35434e,ivory:0xcdc4a3,gold:0xb59b55};
const surface = (code, metalness=.2) => new T.MeshStandardMaterial({color:code,metalness,roughness:.53});
const materialCache=new Map();
function mat(color,metal){
  const key=color+':'+metal;
  if(!materialCache.has(key))materialCache.set(key,surface(color,metal));
  return materialCache.get(key);
}
function place(parent,geometry,material,x,y,z){
  const mesh=new T.Mesh(geometry,material);
  mesh.position.set(x,y,z);parent.add(mesh);return mesh;
}
function box(g,w,h,d,x,y,z,color,metal=.2){
  return place(g,new T.BoxGeometry(w,h,d),mat(color,metal),x,y,z);
}
function roundedShape(w,h,r){
  const x=-w/2,y=-h/2;
  const s=new T.Shape();
  s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);
  s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);
  s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
  return s;
}
function molded(g,w,h,d,x,y,z,color,metal=.18){
  const radius=Math.min(.061,Math.min(w,h)*.145);
  const bevel=Math.min(.009,d*.23,radius*.6);
  const geometry=new T.ExtrudeGeometry(roundedShape(w-2*bevel,h-2*bevel,radius),{
    depth:d,bevelEnabled:true,bevelSegments:2,bevelThickness:bevel,bevelSize:bevel,steps:1,curveSegments:4
  });
  return place(g,geometry,mat(color,metal),x,y,z-d/2);
}
function cylinder(g,r,d,z,color,segments=32,metal=.57,x=0,y=0){
  const mesh=place(g,new T.CylinderGeometry(r,r,d,segments),mat(color,metal),x,y,z);
  mesh.rotation.x=Math.PI/2;return mesh;
}
function ring(g,outer,inner,z,color){
  return place(g,new T.RingGeometry(inner,outer,40),mat(color,.62),0,0,z);
}
const noPick = () => {};
function label(g,text,w,h,x,y,z,tint='#e8ddae',size=.51){
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(128,Math.min(1056,Math.round(120*w/h)));
  canvas.height=120;
  const ctx=canvas.getContext('2d');
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=tint;
  const lines=String(text).split('\n');
  const line=106/lines.length;
  ctx.font='700 '+Math.round(line*size)+'px Arial, sans-serif';
  for(const [i,word] of lines.entries())ctx.fillText(word,canvas.width/2,60+(i-(lines.length-1)/2)*line,canvas.width*.98);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const mesh=place(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,alphaTest:.12}),x,y,z);
  mesh.raycast=noPick;return mesh;
}
function screw(g,x,y,z,r=.027){
  cylinder(g,r,.016,z,0x878b85,22,.5,x,y);
  box(g,r*1.28,r*.19,.002,x,y,z+.009,0x353633);
  box(g,r*.19,r*1.28,.002,x,y,z+.009,0x353633);
}
function rectangle(project,[x0,y0,x1,y1]){
  const [a,b]=project(x0,y0),[c,d]=project(x1,y1);
  return [Math.abs(c-a),Math.abs(b-d),(a+c)/2,(b+d)/2];
}
function glass(g,device,w,h,x,y,z){
  const canvas=document.createElement('canvas');
  canvas.width=960;canvas.height=520;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#111d27';ctx.fillRect(0,0,960,520);
  ctx.strokeStyle='#344854';ctx.lineWidth=1.35;
  for(let i=0;i<11;i++){
    const q=i/10;
    ctx.beginPath();ctx.moveTo(54+q*850,91);ctx.lineTo(54+q*850,470);
    ctx.moveTo(54,91+q*379);ctx.lineTo(904,91+q*379);ctx.stroke();
  }
  ctx.fillStyle='#e2eae5';ctx.font='700 25px Consolas';
  ctx.fillText(device==='fsw'?'FSW13  •  SIGNAL ANALYSIS':'SMW200A  •  VECTOR GENERATION',46,58);
  ctx.strokeStyle='#d9cb85';ctx.lineWidth=3;
  if(device==='fsw'){
    ctx.beginPath();
    for(let i=0;i<=850;i++){
      const y=437-240*Math.exp(-((i-440)**2)/470)+7*Math.sin(i*.6)+6*Math.sin(i*.15);
      ctx[i?'lineTo':'moveTo'](54+i,y);
    }
    ctx.stroke();
  }else{
    ctx.strokeStyle='#78b8b2';
    ctx.font='22px Consolas';
    ctx.fillText('A   837.500 MHz   −60.00 dBm',74,145);
    ctx.fillText('B   444.000 MHz    −7.61 dBm',74,318);
    for(const y of [184,357]){
      for(let i=0;i<4;i++){
        ctx.strokeRect(75+210*i,y,156,65);
        if(i<3){ctx.beginPath();ctx.moveTo(232+210*i,y+33);ctx.lineTo(282+210*i,y+33);ctx.stroke();}
      }
    }
  }
  const sheen=ctx.createLinearGradient(0,0,880,480);
  sheen.addColorStop(0,'#b8d5df32');sheen.addColorStop(.46,'#b8d5df00');sheen.addColorStop(1,'#b8d5df10');
  ctx.fillStyle=sheen;ctx.fillRect(0,0,960,520);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  place(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z);
}
const legends={
  freq:'FREQ\nCHANNEL',amp:'AMPT\nSCALE',ampt:'AMPT\nSCALE',
  auto:'AUTO\nSET',peak:'PEAK\nSEARCH',mkrfun:'MKR\nFUNCT',measconfig:'MEAS\nCONFIG',
  io:'INPUT /\nOUTPUT',single:'RUN\nSINGLE',cont:'RUN\nCONT',preset:'PRE\nSET',
  save:'SAVE /\nRCL',diagram:'DIA-\nGRAM',rf:'RF\nON / OFF',mod:'MOD\nON / OFF',
  next:'NEXT\nWINDOW',resize:'RESIZE\nWINDOW',toggle:'ON / OFF\nTOGGLE',back:'BACK\nSPACE',
  keyboard:'▦',focus:'⇥',display:'▣',power:'⏻'
};
function key(g,part,spec){
  const {id}=part;
  const pad=/^[0-9.]$/.test(id)||['−','+/−','GHz','MHz','kHz','Hz','G/n','M/μ','k/m','x1'].includes(id);
  const small=['up','down','left','right'].includes(id);
  const utility=spec.device==='smw'&&part.x<120;
  const [w,h]=small?[.092,.075]:utility?[.159,.093]:pad?[.10,.094]:
    ['preset','mode','setup','keyboard','display','focus'].includes(id)&&spec.device==='fsw'?[.113,.074]:[.143,.090];
  const cap=id==='help'?0xd2a570:id==='preset'?0x4a8676:
    id==='peak'||id==='esc'||id==='back'||id==='enter'||(utility&&id!=='power')&&!['help','preset'].includes(id)?0x465054:colors.ivory;
  molded(g,w+.026,h+.026,.016,0,0,.01,0x1d2428);
  molded(g,w,h,.042,0,0,spec.zkey,cap);
  let text=legends[id]??part.label;
  if(spec.device==='smw'&&id==='freq')text='FREQ';
  if(spec.device==='smw'&&id==='preset')text='PRESET';
  const bright=cap===0x465054||id==='preset';
  label(g,text,w*.88,h*.81,0,0,spec.zkey+.032,bright?'#f6f0d9':'#172122',text.length<4?.81:.62);
}
function knob(g,part){
  const r=part.id==='volume'?.065:.185;
  cylinder(g,r*1.12,.02,.018,0x282e32,48);
  cylinder(g,r,.06,.058,0xa3987c,64,.31);
  for(let i=0;i<40;i++){
    const a=i*Math.PI/20;
    const tread=box(g,r*.115,r*.068,.052,r*.96*Math.cos(a),r*.96*Math.sin(a),.079,0x556067,.44);
    tread.rotation.z=a;
  }
  cylinder(g,r*.83,.029,.104,0x6d7574,56,.56);
  cylinder(g,r*.69,.024,.123,0xc8bb96,56,.27);
}
function coax(g,type){
  const radius={typeN:.112,bnc:.071,sma:.045,circular:.048}[type];
  const length=type==='typeN'?.15:type==='bnc'?.10:.068;
  cylinder(g,radius*1.24,.02,.02,0x2f3433,30);
  cylinder(g,radius*1.11,.028,.039,colors.steel,6);
  cylinder(g,radius,.07,.069,0xa3a39c,32,.72);
  const face=length+.044;
  cylinder(g,radius*.83,.014,face-.019,0x1a1c1d,36,.15);
  ring(g,radius*.91,radius*.62,face,0xbab9ad);
  if(type==='typeN'||type==='sma'){
    for(let i=0;i<8;i++)cylinder(g,radius*(i%2===0?1.02:.92),.006,face-.05+i*.007,0x9e9f94,40,.75);
    cylinder(g,radius*.82,.009,face+.005,0x252828,32,.2);
    ring(g,radius*.98,radius*.79,face+.011,0xc5c5b7);
  }else if(type==='bnc'){
    for(const x of [-radius,radius])cylinder(g,radius*.205,.028,face-.032,0x959890,12,.63,x,0);
  }
  ring(g,radius*.58,radius*.25,face-.013,type==='typeN'?0xe9d8a5:0xcbbf9c);
  cylinder(g,radius*.135,.024,face-.011,0xb29358,16,.38);
  if(type==='circular')for(let i=0;i<6;i++)
    cylinder(g,radius*.088,.01,face-.006,colors.gold,10,.26,radius*.45*Math.cos(i*Math.PI/3),radius*.45*Math.sin(i*Math.PI/3));
}

const socketSizes={
  usba:[.071,.118],usbb:[.093,.086],ethernet:[.144,.116],displayport:[.167,.068],
  dvi:[.282,.088],hdmi:[.142,.060],gpib:[.302,.106],de9:[.208,.084],digital:[.257,.073]
};
function socket(g,type,spec,part){
  let [w,h]=socketSizes[type];
  if(type==='usba'&&spec.device==='smw'&&spec.side==='front')[w,h]=[.165,.067];
  const metallic=!['ethernet','usbb','usba'].includes(type);
  const flange=['dvi','gpib','de9','digital'].includes(type);
  molded(g,w+(flange?.052:.016),h+.023,.026,0,0,.024,metallic?0xafaca0:0x333938,.55);
  molded(g,w*.93,h*.82,.01,0,0,.043,0x1c2020,.18);
  if(flange){
    for(const sign of [-1,1])screw(g,sign*(w/2+.016),0,.04,.017);
  }
  if(type==='ethernet'){
    box(g,w*.57,h*.24,.01,0,h*.23,.054,0x0b1515);
    for(let i=0;i<8;i++)box(g,.007,h*.25,.014,(i-3.5)*.010,-h*.14,.056,colors.gold);
    for(const x of [-w*.36,w*.36])box(g,.017,.014,.012,x,-h*.39,.051,0x9cc36b);
  }else if(type==='usba'||type==='usbb'){
    const color=type==='usbb'&&spec.device==='smw'?0x337dbc:0xb1a88d;
    const x=w<h?w*.19:0, y=w>h?h*.16:0;
    box(g,w*(w>h?.72:.22),h*(w>h?.27:.72),.012,x,y,.054,color);
  }else{
    const cols=type==='de9'?5:type==='hdmi'?9:12;
    const rows=type==='dvi'?3:2;
    for(let r=0;r<rows;r++)for(let i=0;i<cols-(type==='de9'&&r===1?1:0);i++){
      const x=(i-(cols-1)/2)*w/(cols+2)+(r===1&&type==='de9'?.01:0);
      const y=(r-(rows-1)/2)*h*.24;
      cylinder(g,Math.min(.007,h*.1),.007,.056,metallic?colors.gold:0xcecab0,8,.35,x,y);
    }
  }
}
function special(g,type,spec,part){
  if(type==='drive'){
    molded(g,1.20,.165,.027,0,0,.035,0x272b2b,.56);
    for(const x of [-.51,.51])screw(g,x,0,.054,.049);
    label(g,'SYSTEM DRIVE\nDO NOT REMOVE DURING OPERATION',.86,.111,0,0,.056,'#f4eac6',.62);
  }
  if(type==='switch'){
    molded(g,.176,.134,.037,0,0,.028,0x111616);
    molded(g,.129,.076,.030,0,0,.05,0x24292a);
    label(g,'I  O',.105,.059,0,0,.071,'#eadeba',.65);
  }
  if(type==='iec'){
    molded(g,.241,.177,.044,0,0,.030,0x1e2a2a);
    molded(g,.188,.126,.017,0,0,.049,0x10171a);
    for(const [x,y] of [[0,.038],[-.05,-.023],[.05,-.023]])box(g,.023,.04,.013,x,y,.061,0xc4baa2,.60);
  }
  if(type==='cap'){
    const radius=/rrf/.test(part.id)?.107:.062;
    cylinder(g,radius*1.08,.013,.021,0xa2a29a,36,.50);
    cylinder(g,radius,.021,.039,0x1a2223,36,.12);
  }
  if(type==='adapter'){
    molded(g,.21,.14,.11,0,0,.022,0xb0a482,.64);
    coax(g,'typeN');
    const leg=new T.Group();leg.position.x=.16;leg.rotation.y=Math.PI/2;g.add(leg);
    coax(leg,'typeN');
  }
}
function sheetLabel(part,type){
  if(type==='typeN')return part.id==='rf'?'RF INPUT 50 Ω':'RF '+part.id.at(-1)+' · 50 Ω';
  if(part.id==='trig3')return 'TRIGGER 3';
  if(part.id==='ifvideo')return 'IF / VIDEO / DEMOD';
  if(part.id==='bbi'||part.id==='synci')return 'INPUT';
  if(part.id==='bbo'||part.id==='synco')return 'OUTPUT';
  if(type==='bnc'&&part.id.startsWith('trig'))return part.label.replace(' / ','/');
  if(type==='usba')return 'USB';
  if(type==='adapter'||type==='key'||type==='screen'||type==='drive'||type==='switch'||part.id==='blank')return '';
  if(/^(?:coder|dout)/.test(part.id))return part.label.replace(/CODER \d · /,'');
  return part.label;
}

export function buildHardwarePanel(spec,depth=.16){
  const group=new T.Group(), parts=new Map();
  const project=faceProjector(spec.quad,spec.width,spec.height);
  const surfaceZ=depth/2;
  const front=spec.side==='front';
  molded(group,spec.width,spec.height,depth,0,0,0,front?colors.frame:0x61676a,.36);
  for(const side of [-1,1]){
    molded(group,.093,spec.height-.024,depth+.048,side*(spec.width/2-.048),0,-.016,0x414d57,.31);
    if(front){
      for(const y of [-1,1])box(group,.035,.026,.025,side*(spec.width/2-.046),y*(spec.height/2-.065),surfaceZ+.017,0xb4baa5);
    }
  }
  for(const rect of spec.normalizedPlates??spec.plates){
    const [l,t,r,b]=rect;
    const [w,h,x,y]=spec.normalizedPlates
      ? [(r-l)*spec.width,(b-t)*spec.height,((l+r)/2-.5)*spec.width,(.5-(t+b)/2)*spec.height]
      : rectangle(project,rect);
    molded(group,w,h,.026,x,y,surfaceZ+.019,colors[rect[4]],rect[4]==='keys'?.13:.39);
    if(!front)for(const off of [-1,1])screw(group,x+off*(w/2-.041),y+h/2-.040,surfaceZ+.045,.026);
  }
  for(const [text,x,y,w] of spec.legends){
    const [u,v]=project(x,y);
    label(group,text,w,.078,u,v,surfaceZ+.040,'#eee1af',.62);
  }
  if(front){
    const [bw,bh,bx,by]=rectangle(project,spec.bezel);
    molded(group,bw,bh,.028,bx,by,surfaceZ+.015,colors.bezel);
    const [w,h,x,y]=rectangle(project,spec.display);
    molded(group,w+.067,h+.072,.055,x,y,surfaceZ+.037,0xa9a18d,.36);
    molded(group,w+.015,h+.018,.029,x,y,surfaceZ+.063,0x1b262b);
    const screen=new T.Group();screen.userData.partId='screen';group.add(screen);parts.set('screen',screen);
    glass(screen,spec.device,w,h,x,y,surfaceZ+.099);
    const [, , tx,ty]=rectangle(project,spec.title);
    label(group,'◇  ROHDE & SCHWARZ',spec.device==='fsw'?.90:.74,.100,tx-(spec.device==='fsw'?1.05:.58),ty-.013,surfaceZ+.047,'#e7d9a8',.61);
    if(spec.device==='fsw'){
      const [x0,y0]=project(112,689);
      label(group,'POWER',.22,.052,x0,y0,surfaceZ+.045,'#eee0ac',.55);
      cylinder(group,.018,.007,surfaceZ+.05,0xc5df74,16,.13,x0+.023,y0-.025);
    }
  }
  for(const part of spec.parts){
    const type=panelPartType(part,spec);
    if(type==='screen')continue;
    const g=new T.Group();g.userData.partId=part.id;group.add(g);parts.set(part.id,g);
    const [x0,y0]=project(part.x,part.y);
    const x=T.MathUtils.clamp(x0,-spec.width/2+.06,spec.width/2-.06);
    const y=type==='adapter'?spec.height/2+.108:T.MathUtils.clamp(y0,-spec.height/2+.055,spec.height/2-.055);
    g.position.set(x,y,surfaceZ+.037);
    if(type==='key')key(g,part,spec);
    else if(type==='knob')knob(g,part);
    else if(type in socketSizes)socket(g,type,spec,part);
    else if(['typeN','bnc','sma','circular'].includes(type))coax(g,type);
    else special(g,type,spec,part);
    if(spec.device==='smw'&&front&&/^user[1-3]$/.test(part.id)){
      const led=cylinder(g,.021,.009,.062,part.id==='user3'?0x84d385:0xe7ca58,20,.12,.11,.01);
      led.material=surface(part.id==='user3'?0x84d385:0xe7ca58,.15);
      led.material.emissive.setHex(part.id==='user3'?0x3ab53f:0xc5a025);
    }
    const caption=sheetLabel(part,type);
    if(caption){
      const high=type==='typeN'?.158:part.id==='volume'?.102:part.id==='knob'?.215:.096;
      const tint=front&&['silver'].some(color=>spec.plates.some(rect=>rect[4]===color&&part.y>rect[1]))?'#222622':'#e8dfbc';
      label(g,caption,type==='typeN'?.39:type==='digital'?.31:.24,.075,0,high,.003,tint,.55);
    }
  }
  return {group,parts};
}

