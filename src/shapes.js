import * as T from 'three';
import { frontGroups, frontXY } from '../devices/e5071c-panels.js';

const alloy = 0x9caab0, zinc = 0x656f79, dark = 0x26343c, green = 0x275a51;
const gold = 0xbba16c, cream = 0xc7cfd0;
const material = color => new T.MeshStandardMaterial({ color, metalness: 0.28, roughness: 0.64 });

function mesh(group, geometry, color, x, y, z) {
  const object = new T.Mesh(geometry, material(color));
  object.position.set(x, y, z);
  group.add(object);
  return object;
}

const box = (g, w, h, d, c, x = 0, y = 0, z = 0) =>
  mesh(g, new T.BoxGeometry(w, h, d), c, x, y, z);

function cylinder(g, radius, length, color, x, y, z, axis = 'z') {
  const object = mesh(g, new T.CylinderGeometry(radius, radius, length, 20), color, x, y, z);
  if (axis === 'z') object.rotation.x = Math.PI / 2;
  return object;
}

function screws(g, w, h, z) {
  for (const x of [-w, w]) for (const y of [-h, h]) cylinder(g, 0.034, 0.019, zinc, x, y, z);
}

function display(g) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 420;
  const ctx = canvas.getContext('2d');
  const glass = ctx.createLinearGradient(0,0,720,410);
  glass.addColorStop(0,'#333b40');
  glass.addColorStop(.43,'#222b30');
  glass.addColorStop(1,'#30393e');
  ctx.fillStyle=glass;
  ctx.fillRect(0,0,768,420);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const screen = new T.Mesh(new T.PlaneGeometry(2.12, 1.58), new T.MeshBasicMaterial({ map: texture }));
  screen.position.set(0, 0, 0.012);
  g.add(screen);
}

function printLabel(g, label, w, h, x, y, z, options = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(160 * w / h);
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = options.color ?? '#f2f2e9';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lines = label.split('\n');
  const lineHeight = 150 / lines.length;
  ctx.font = '700 ' + Math.round(lineHeight * (options.font ?? 58) / 74) + 'px Arial,sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, canvas.width / 2, 80 + (i - (lines.length - 1) / 2) * lineHeight, canvas.width * 0.96));
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const plane = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({
    map: texture, transparent: true, alphaTest: 0.15, depthWrite: false
  }));
  plane.position.set(x, y, z);
  plane.raycast = () => {};
  g.add(plane);
}

function front(g) {
  box(g, 4.26, 2.22, 0.17, 0xc8c6be);
  for (const x of [-2.115, 2.115]) box(g, 0.042, 2.22, 0.19, 0x92938e, x, 0, 0.006);
  for (const y of [-1.09, 1.09]) box(g, 4.24, 0.028, 0.187, 0xa09e97, 0, y, 0.008);
  const [x, y] = frontXY(451, 127);
  box(g, 1.43, 0.143, 0.014, 0xd7d5cf, x - 0.38, y, 0.091);
  printLabel(g, '∿', .12,.11,x-.995,y,.101,{color:'#ba222f',font:74});
  printLabel(g, 'KEYSIGHT', .39,.095,x-.729,y,.101,{color:'#303237',font:58});
  printLabel(g, 'E5071C   300 kHz – 20 GHz\nENA Series Network Analyzer', .78,.10,x-.11,y,.101,{color:'#303237',font:65});
  for (const [name, x0, y0, x1, y1] of frontGroups) {
    const [left, top] = frontXY(x0, y0);
    const [right, bottom] = frontXY(x1, y1);
    box(g,right-left,top-bottom,0.008,0x949490,(left+right)/2,(top+bottom)/2,0.087);
    box(g,right-left-0.03,0.036,0.006,0xc7c5bc,(left+right)/2,top,0.094);
    printLabel(g, name.toUpperCase(), right-left-0.056,0.046,(left+right)/2,top,0.102,{color:'#25292d',font:53});
  }
  const [sx,sy]=frontXY(804,770);
  box(g,0.265,0.154,0.006,0xd6ac26,sx,sy,0.09);
  printLabel(g,'ESD CAUTION\nAVOID STATIC DISCHARGE',0.246,0.105,sx,sy,0.097,{color:'#2a251b',font:62});
}

function accessory(g, kind) {
  if (kind === 'ecalBody') {
    box(g,0.56,0.18,0.88,0xaba06c,0,0,0);
    box(g,0.558,0.024,0.878,0xc2b37e,0,0.094,0);
    const top = new T.Group();
    top.rotation.x = -Math.PI/2;
    top.position.y=0.108;
    g.add(top);
    box(top,0.46,0.59,0.004,0xdfddd0,0,-0.035,0);
    box(top,0.39,0.103,0.004,0xd9d6c9,0,0.356,0);
    printLabel(top,'N4691B   00A M0F',0.37,0.075,0,0.356,0.008,{color:'#212a2c',font:67});
    printLabel(top,'Agilent\nElectronic Calibration Module',0.43,0.155,0,0.148,0.008,{color:'#253242',font:68});
    printLabel(top,'CAUTION\n+10 dBm MAX',0.36,0.14,0,-0.04,0.008,{color:'#282824'});
    printLabel(top,'PORT B        PORT A',0.42,0.073,0,-0.235,0.008,{color:'#282824',font:66});
    for (const x of [-0.22,0.22]) for (const z of [-0.349,0.254]) cylinder(g,.032,.006,0x222627,x,.109,z,'y');
  } else if (kind === 'ecalUSB') {
    box(g,0.117,0.081,0.17,0x23282a,0,-0.013,-0.064);
    cylinder(g,0.035,0.103,0x1b1d20,0,-0.015,-0.177);
  } else {
    g.rotation.y = (kind === 'ecalA' ? 1 : -1) * Math.PI/2;
    coax(g,0.064,false);
    const collar = mesh(g,new T.CylinderGeometry(.088,.086,.074,kind === 'ecalA' ? 28 : 6),kind === 'ecalA' ? 0xb28a31 : 0x939a9c,0,0,.058);
    collar.rotation.x=Math.PI/2;
    coaxAdapter(g,0.05,0.19,0.095);
  }
}

function coaxAdapter(g,radius,length,start) {
  cylinder(g,radius,length,0xbec7ca,0,0,start+length/2);
  mesh(g,new T.RingGeometry(radius*0.64,radius,30),0xd3d7d6,0,0,start+length+0.001);
  cylinder(g,radius*0.64,0.01,dark,0,0,start+length-0.007);
  const collar=mesh(g,new T.CylinderGeometry(radius*1.23,radius*1.23,.065,6),0x858f90,0,0,start+0.043);
  collar.rotation.x=Math.PI/2;
  for(const dz of [0.002,0.013,0.024]) mesh(g,new T.TorusGeometry(radius*0.99,.004,6,28),0x758086,0,0,start+length-0.03+dz);
}


function rearFace(g) {
  box(g, 4.18, 2.10, 0.09, 0xb8b7ae);
  box(g,2.46,.59,.043,0x827f73,-.39,.013,-.056);
  box(g,2.39,.51,.047,0xa39d8a,-.39,.013,-.062);
  for (const x of [-1.98, 1.98]) {
    box(g, 0.105, 2.06, 0.04, zinc, x, 0, -0.054);
    for (const y of [-0.94, 0.94]) cylinder(g, 0.044, 0.022, dark, x, y, -0.079);
  }
  for (const x of [-1.91,1.91]) for (const y of [0.91,-0.91]) {
    const foot=box(g,.32,.23,.16,0x77766e,x,y,-.086);
    foot.rotation.z = x*y>0 ? -.13 : .13;
    cylinder(g,.036,.016,0x323534,x,y,-.176);
  }
  box(g, 4.04, 0.026, 0.018, zinc, 0, -0.15, -0.051);
  const labels=new T.Group();
  labels.rotation.y=Math.PI;
  g.add(labels);
  for (const [x,y,w,label] of [[-.78,.865,.36,'NOTE\nKeep switch ON'],[.01,.106,.89,'USE CORRECT VOLTAGE SETTING'],[.089,-.744,1.38,'BIAS INPUT    35 VDC MAX']]) {
    box(labels,w,.085,.004,label.startsWith('BIAS') ? 0xcac5ad : 0xdfb628,x,y,.082);
    printLabel(labels,label,w-.015,.076,x,y,.086,{color:'#242424',font:60});
  }
  for (const [cx, cy, cols, rows] of [[1.18, -0.61, 19, 7], [-1.47, -0.63, 12, 6], [-0.27, 0.51, 23, 3]]) {
    for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
      const vent = cylinder(g, 0.019, 0.005, dark, cx + (col - (cols - 1) / 2) * 0.067, cy + (row - (rows - 1) / 2) * 0.063, -0.047);
      vent.raycast = () => {};
    }
  }
}

function socket(g, w, h, pins, rows = 1) {
  box(g, w, h, 0.043, 0xa6aaad, 0, 0, 0.009);
  box(g, w * 0.82, h * 0.69, 0.007, 0x141b21, 0, 0, 0.033);
  for (let row = 0; row < rows; row++) for (let i = 0; i < pins; i++) {
    const x = (i + 0.5 - pins / 2) * (w * 0.70 / pins);
    const y = (row + 0.5 - rows / 2) * h * 0.45 / rows;
    box(g, Math.min(w * 0.48 / pins, 0.022), 0.010, 0.008, gold, x, y, 0.038);
  }
}

function recessedSocket(g, outline, contacts) {
  const profile = new T.Shape();
  outline.forEach(([x, y], index) => index ? profile.lineTo(x, y) : profile.moveTo(x, y));
  profile.closePath();
  const shell = new T.ExtrudeGeometry(profile, { depth: 0.032, bevelEnabled: false });
  mesh(g, shell, 0xadb7bb, 0, 0, 0);
  const insert = new T.ShapeGeometry(profile);
  mesh(g, insert, 0x182126, 0, 0, 0.034).scale.set(0.79, 0.76, 1);
  for (const [x, y, w, h] of contacts) box(g, w, h, 0.005, 0xbda373, x, y, 0.037);
}
function coax(g, radius, male) {
  const ring = new T.RingGeometry(radius * 0.68, radius, 32);
  mesh(g, ring, 0xc9cdd0, 0, 0, 0.084);
  mesh(g, new T.CylinderGeometry(radius, radius, 0.074, 32, 1, true), alloy, 0, 0, 0.047)
    .rotation.x = Math.PI / 2;
  cylinder(g, radius * 0.67, 0.014, dark, 0, 0, 0.021);
  cylinder(g, radius * 0.34, 0.016, 0xc3a566, 0, 0, 0.028);
  if (male) {
    cylinder(g, radius * 0.095, 0.054, gold, 0, 0, 0.057);
    for (let step = 0; step < 3; step++) {
      const torus = mesh(g, new T.TorusGeometry(radius * 0.99, radius * 0.038, 6, 28), zinc, 0, 0, 0.045 + step * 0.014);
      torus.raycast = () => {};
    }
  } else {
    cylinder(g, radius * 0.12, 0.017, dark, 0, 0, 0.037);
    for (const x of [-radius, radius]) box(g, 0.022, 0.034, 0.022, alloy, x, 0, 0.047);
  }
}

function makePanelPart(g, part) {
  if (part.parent === 'rear') g.rotation.y = Math.PI;
  const { kind, label } = part;
  let labelHeight = 0.115;
  switch (kind) {
    case 'key': {
      const {width:w, height:h} = part;
      const darkKey = part.group === 'Active Channel/Trace' || /-(channel|trace)-max$/.test(part.id);
      const accent = part.id === 'front-preset' ? 0x4d6837 : part.id === 'front-help' ? 0x176476 : null;
      const color = accent ?? (darkKey ? 0x454541 : 0xe4e1d3);
      box(g, w, h, 0.026, 0x4e4d46);
      box(g, w * 0.88, h * 0.84, 0.028, color, 0, 0, 0.015);
      printLabel(g, label, w * 0.83, h * 0.9, 0, 0, 0.031, {font:58,color:darkKey||accent?'#faf8ee':'#242624'});
      return;
    }
    case 'screen':
      box(g, 2.17, 1.63, 0.018, 0x60686d);
      display(g);
      return;
    case 'knob':
      cylinder(g, 0.170, 0.102, 0xa5a399, 0, 0, 0.045);
      cylinder(g, 0.157, 0.009, 0xc9c6b9, 0, 0, 0.099);
      for (let i = 0; i < 24; i++) {
        const a = i * Math.PI / 12;
        box(g, 0.011, 0.012, 0.054, 0xd3d2c8, Math.cos(a) * 0.165, Math.sin(a) * 0.165, 0.057);
      }
      cylinder(g, 0.041, 0.012, 0xa6a398, -0.057, 0.062, 0.105);
      return;
    case 'switch':
      box(g, 0.112, 0.100, 0.052, dark);
      box(g, 0.084, 0.078, 0.025, part.parent === 'front' ? 0xd9dedb : 0x3b454e, 0, 0, 0.038);
      printLabel(g, label, 0.094, 0.077, 0, 0, 0.052, {color:part.parent === 'front' ? '#262e31' : '#ffffff'});
      return;
    case 'hdd':
      box(g, 1.02, 0.262, 0.035, 0x2a2b29);
      box(g, 0.982, 0.229, 0.036, 0xbdbab0,0,0,0.016);
      box(g, 1.027, 0.103, 0.005, 0xf6cc27,0,0.015,0.037);
      printLabel(g,'instrument    measure4u',0.98,0.085,0,0.015,0.041,{color:'#20201c',font:63});
      return;
    case 'rf':
      coax(g, 0.088, true);
      coaxAdapter(g,0.071,0.185,0.077);
      cylinder(g, 0.016, 0.015, 0xe1bb50, 0, 0.155, 0.011);
      labelHeight = 0.108;
      break;
    case 'bnc':
      coax(g, 0.058, false);
      if (part.id === 'rear-ref-out' || part.id === 'rear-aux-1' || part.id.startsWith('rear-bias-')) {
        cylinder(g,0.063,0.046,0x222321,0,0,0.076);
        cylinder(g,0.058,0.015,0x30312e,0,0,0.105);
      }
      break;
    case 'probe':
    case 'ground':
      cylinder(g, kind === 'probe' ? 0.056 : 0.030, 0.036, zinc, 0, 0, 0.014);
      cylinder(g, kind === 'probe' ? 0.043 : 0.021, 0.039, dark, 0, 0, 0.018);
      if (kind === 'probe') for (const x of [-0.019,0,0.019]) cylinder(g, 0.005, 0.006, gold, x, x === 0 ? 0.014 : -0.007, 0.039);
      labelHeight = -0.085;
      break;
    case 'usbA':
      socket(g, 0.112, 0.060, 4);
      labelHeight = -0.073;
      break;
    case 'usbB':
      recessedSocket(g, [[-0.053,-0.050],[0.053,-0.050],[0.053,0.027],[0.028,0.052],[-0.028,0.052],[-0.053,0.027]],
        [[-0.017,-0.011,0.010,0.016],[0.017,-0.011,0.010,0.016],[-0.017,0.018,0.010,0.016],[0.017,0.018,0.010,0.016]]);
      break;
    case 'rj45':
      recessedSocket(g, [[-0.076,0.059],[0.076,0.059],[0.076,-0.046],[0.030,-0.046],[0.030,-0.066],[-0.030,-0.066],[-0.030,-0.046],[-0.076,-0.046]],
        Array.from({length:8}, (_, i) => [(i-3.5)*0.014,0.026,0.006,0.020]));
      break;
    case 'vga':
      recessedSocket(g, [[-0.107,0.048],[0.107,0.048],[0.081,-0.048],[-0.081,-0.048]],
        Array.from({length:15}, (_, i) => [(i%5-2)*0.027,(Math.floor(i/5)-1)*0.023,0.010,0.008]));
      for (const x of [-0.134,0.134]) cylinder(g, 0.024, 0.023, zinc, x, 0, 0.020);
      break;
    case 'handler': socket(g, 0.54, 0.106, 18, 2); break;
    case 'gpib':
      socket(g, 0.33, 0.113, 12, 2);
      g.rotateZ(-Math.PI / 2);
      printLabel(g, label, 0.13, 0.055, 0.203, 0, 0.012, {color:'#1e292f'});
      return;
    case 'iec':
      recessedSocket(g, [[-0.12,-0.076],[0.12,-0.076],[0.12,0.045],[0.086,0.082],[-0.086,0.082],[-0.12,0.045]],
        [[-0.056,-0.018,0.014,0.034],[0.056,-0.018,0.014,0.034],[0,0.030,0.014,0.035]]);
      break;
    case 'fuse':
      cylinder(g, 0.060, 0.047, dark, 0, 0, 0.022);
      box(g, 0.068, 0.009, 0.004, zinc, 0, 0, 0.047);
      break;
    case 'vent':
      cylinder(g, 0.37, 0.035, dark, 0, 0, 0.013);
      for (const radius of [0.09, 0.15, 0.21, 0.27, 0.33]) mesh(g, new T.TorusGeometry(radius, 0.010, 8, 36), alloy, 0, 0, 0.039);
      for (const angle of [0, Math.PI / 2]) box(g, 0.69, 0.025, 0.019, zinc, 0, 0, 0.046).rotation.z = angle;
      return;
    case 'idplate':
      box(g, 0.28, 0.112, 0.018, 0xd2d5d3);
      printLabel(g, label, 0.26, 0.08, 0, 0, 0.012, {color:'#303737',font:45});
      return;
  }
  if (label) printLabel(g, label, 0.245, 0.076, 0, labelHeight, 0.012, {color:'#262725',font:45});
}


function board(g, part) {
  const [w, h, d] = part.size;
  box(g, w, h, d, green);
  for (let i = 0; i < 7; i++) {
    const x = (i % 3 - 1) * w * 0.28;
    const z = (Math.floor(i / 3) - 1) * d * 0.27;
    box(g, w * (i === 4 ? 0.25 : 0.13), 0.045, d * 0.19, i === 4 ? zinc : dark, x, 0.04, z);
    for (let pin = 0; pin < 5; pin++) box(g, 0.018, 0.013, d * 0.235, gold, x + (pin - 2) * w * 0.024, 0.03, z);
  }
  for (let i = 0; i < 5; i++) box(g, w * 0.11, 0.066, d * 0.12, cream, (i - 2) * w * 0.18, 0.05, d * 0.39);
  if (part.upright) g.rotation.z = Math.PI / 2;
  if (part.id === 'keys') g.rotation.set(Math.PI / 2, 0, 0);
}

function rfModule(g, [w, h, d]) {
  box(g, w, h, d, alloy);
  box(g, w * 0.92, h * 0.91, 0.031, cream, 0, 0, d / 2);
  screws(g, w * 0.36, h * 0.34, d / 2 + 0.017);
}

export function makePart(part) {
  const g = new T.Group();
  switch (part.shape) {
    case 'front': front(g); break;
    case 'ecalBody': case 'ecalA': case 'ecalB': case 'ecalUSB': accessory(g,part.shape); break;
    case 'cover':
      box(g, 4.26, 0.076, 4.55, alloy);
      for (const side of [-1, 1]) {
        box(g, 0.065, 1.64, 4.5, alloy, side * 2.10, -0.8, 0);
        for (let i = 0; i < 15; i++) box(g, 0.012, 0.048, 0.86, zinc, side * 2.137, -0.31 - i * 0.064, -0.88);
      }
      break;
    case 'frame':
      box(g, 4.13, 0.095, 4.28, alloy);
      for (const x of [-2.01, 2.01]) {
        box(g, 0.06, 0.25, 4.18, zinc, x, 0.155, 0);
        for (const z of [-1.92, 1.92]) box(g, 0.15, 0.12, 0.21, dark, x * 0.89, -0.085, z);
      }
      box(g, 3.97, 0.18, 0.09, alloy, 0, 0.65, 0.31);
      break;
    case 'rear': rearFace(g); break;
    case 'panelPart': makePanelPart(g, part); break;
    case 'power':
      box(g, 1.33, 1.23, 1.53, alloy);
      box(g, 0.91, 0.02, 0.95, cream, 0, 0.62, 0);
      for (let i = 0; i < 12; i++) box(g, 0.04, 0.22, 0.011, dark, -0.55 + i * 0.095, -0.28, 0.773);
      break;
    case 'fans':
      box(g, 2.75, 0.82, 0.08, zinc);
      for (const x of [-0.88, 0, 0.88]) {
        cylinder(g, 0.387, 0.16, dark, x, 0, 0.045);
        for (let i = 0; i < 8; i++) {
          const a = i * Math.PI / 4;
          box(g, 0.11, 0.21, 0.025, zinc, x + Math.sin(a) * 0.19, Math.cos(a) * 0.19, 0.134).rotation.z = -a + 0.45;
        }
        cylinder(g, 0.106, 0.057, alloy, x, 0, 0.145);
      }
      break;
    case 'lcd': rfModule(g, [2.25, 1.29, 0.12]); break;
    case 'board': board(g, part); break;
    case 'module': rfModule(g, part.size); break;
    case 'receiver':
      rfModule(g, [0.36, 0.57, 0.58]);
      cylinder(g, 0.091, 0.17, alloy, 0, -0.18, 0.32);
      cylinder(g, 0.051, 0.014, gold, 0, -0.18, 0.408);
      cylinder(g, 0.024, 0.018, dark, 0, -0.18, 0.415);
      cylinder(g, 0.047, 0.12, gold, 0, 0.3, 0.01, 'y');
      break;
    case 'cable': {
      const points = part.points.map(point => new T.Vector3(...point));
      const path = new T.CatmullRomCurve3(points, false, 'centripetal');
      mesh(g, new T.TubeGeometry(path, 28, 0.026, 8, false), gold, 0, 0, 0);
      for (const point of [points[0], points.at(-1)]) mesh(g, new T.SphereGeometry(0.053, 12, 8), alloy, point.x, point.y, point.z);
      break;
    }
  }
  return g;
}









