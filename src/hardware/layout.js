import * as fsw from '../../devices/fsw13.js';
import * as smw from '../../devices/smw200a.js';

const face = (device,side,width,height,quad,parts,features) => ({device,side,width,height,quad,parts,...features});
export const panels={
  fsw:{
    front:face('fsw','front',4.35,2.20,[[20,34],[1275,106],[1242,704],[39,754]],
      [...fsw.functionKeys,...fsw.keypad,...fsw.system,...fsw.frontPorts],{
        bezel:[39,71,952,661],display:[58,91,923,629],
        plates:[[958,100,1263,482,'keys'],[953,491,1255,706,'silver']],
        title:[55,56,936,98],legends:[['FSW · SIGNAL & SPECTRUM ANALYZER · 2 Hz … 13.6 GHz',541,85,1.25]],
        zkey:.046
      }),
    rear:face('fsw','rear',4.35,2.20,[[70,208],[1227,215],[1218,800],[114,752]],fsw.rearPorts,{
      normalizedPlates:[[.025,.019,.217,.977,'black'],[.226,.022,.596,.295,'black'],[.602,.022,.98,.295,'black'],
        [.226,.311,.98,.473,'black'],[.226,.486,.98,.645,'black'],
        [.226,.661,.486,.778,'black'],[.495,.661,.98,.778,'black'],
        [.226,.795,.414,.973,'black'],[.423,.795,.98,.973,'black']],
      legends:[['DIGITAL BASEBAND',556,505,.32],['SYNC TRIGGER',713,513,.24]]
    })
  },
  smw:{
    front:face('smw','front',4.35,1.78,[[0,243],[1278,259],[1253,749],[1,749]],
      [...smw.utility,...smw.functions,...smw.keypad,...smw.frontPorts],{
        bezel:[106,264,733,744],display:[148,312,693,694],
        plates:[[19,282,112,714,'keys'],[744,300,1053,598,'keys'],[1066,305,1239,598,'keys'],
          [733,606,1029,732,'silver'],[1040,602,1233,735,'silver']],
        title:[141,270,692,304],legends:[['SMW200A · VECTOR SIGNAL GENERATOR',532,284,1.13],['A',1100,376,.08],['B',1091,526,.08]],
        zkey:.047
      }),
    rear:face('smw','rear',4.35,1.78,[[73,255],[1194,279],[1180,680],[54,772]],smw.rearPorts,{
      normalizedPlates:[[.02,.022,.255,.979,'black'],[.268,.022,.62,.367,'black'],[.628,.022,.98,.367,'black'],
        [.268,.382,.98,.526,'black'],[.268,.54,.98,.687,'black'],
        [.268,.7,.98,.845,'black'],[.268,.858,.98,.979,'black']],
      legends:[['CODER',455,630,.22],['CODER',890,605,.22]]
    })
  }
};

function solve(rows){
  const n=rows.length;
  for(let k=0;k<n;k++){
    let pivot=k;
    for(let i=k+1;i<n;i++)if(Math.abs(rows[i][k])>Math.abs(rows[pivot][k]))pivot=i;
    [rows[k],rows[pivot]]=[rows[pivot],rows[k]];
    const scale=rows[k][k];
    if(Math.abs(scale)<1e-12)throw new RangeError('Degenerate panel quadrilateral');
    for(let j=k;j<=n;j++)rows[k][j]/=scale;
    for(let i=0;i<n;i++){
      if(i===k)continue;
      const factor=rows[i][k];
      for(let j=k;j<=n;j++)rows[i][j]-=factor*rows[k][j];
    }
  }
  return rows.map(row=>row[n]);
}

export function faceProjector(quad,width,height){
  const local=[[-width/2,height/2],[width/2,height/2],[width/2,-height/2],[-width/2,-height/2]];
  const rows=quad.flatMap(([x,y],i)=>{
    const [u,v]=local[i];
    return [[x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v]];
  });
  const [a,b,c,d,e,f,g,h]=solve(rows);
  return (x,y)=>{
    const scale=g*x+h*y+1;
    return [(a*x+b*y+c)/scale,(d*x+e*y+f)/scale];
  };
}

export function panelPartType(part,spec){
  const {id,kind}=part;
  if(id==='screen')return 'screen';
  if(id==='knob'||id==='volume')return 'knob';
  if(kind==='key')return 'key';
  if(id==='adapter')return 'adapter';
  if(['drive','ssd'].includes(id))return 'drive';
  if(id==='lan')return 'ethernet';
  if(id==='mains')return 'switch';
  if(id==='ac')return 'iec';
  if(id==='usbdevice'||id==='usbd')return 'usbb';
  if(/^(?:fus|rus)/.test(id))return 'usba';
  if(id==='dp')return 'displayport';
  if(id==='dvi')return 'dvi';
  if(['synco','synci'].includes(id))return 'hdmi';
  if(id==='gpib')return 'gpib';
  if(id==='aux')return 'de9';
  if(/^(?:bb[io]|coder|dout)/.test(id))return 'digital';
  if(['if2','blank','loin','loout'].includes(id)||/^(?:ri|rrf)/.test(id))return 'cap';
  if(id==='rf'||/^out[AB]$/.test(id))return 'typeN';
  if(['sensor','probe','phones'].includes(id))return 'circular';
  if(spec.side==='rear'&&(id==='ref100in'||id==='ref100'||id==='ref640'))return 'sma';
  return 'bnc';
}

