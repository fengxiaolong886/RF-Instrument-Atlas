import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { modules } from '../../devices/fsw13.js';
import { panels } from '../hardware/layout.js';
import { buildHardwarePanel } from '../hardware/model.js';

const paths = [['att','mixer'],['clock','mixer'],['mixer','if'],['if','adc'],['adc','cpu'],['adc','baseband'],['cpu','front']];
function color(code, metallic = false) {
  return new T.MeshStandardMaterial({color:code,metalness:metallic?.46:.15,roughness:.62});
}
function box(parent, dimensions, code, position=[0,0,0], metal=false){
  const mesh=new T.Mesh(new T.BoxGeometry(...dimensions),color(code,metal));
  mesh.position.set(...position);parent.add(mesh);return mesh;
}
function cylinder(parent,r,length,code,position,front=false){
  const mesh=new T.Mesh(new T.CylinderGeometry(r,r,length,20),color(code,true));
  if(front)mesh.rotation.x=Math.PI/2;
  mesh.position.set(...position);parent.add(mesh);return mesh;
}
function moduleGroup(part, variant){
  if(part.kind==='front'||part.kind==='rear'){
    const result=buildHardwarePanel(panels[variant==='smw'?'smw':'fsw'][part.kind],part.size[2]).group;
    result.userData.id=part.id;
    if(part.kind==='rear')result.rotation.y=Math.PI;
    return result;
  }
  const g=new T.Group();g.userData.id=part.id;
  const [w,h,d]=part.size;
  const body=box(g,part.size,{case:0x79838b,front:0x9a9a86,rear:0x303b45,rf:0x9b876a,digital:0x396d5c,power:0x777a76}[part.kind],[0,0,0],part.kind!=='digital');
  const edges=new T.LineSegments(new T.EdgesGeometry(body.geometry),new T.LineBasicMaterial({color:0x839caa,transparent:true,opacity:.48}));
  body.add(edges);
  if(part.id==='base'){
    for(const side of [-1,1])box(g,[.09,.45,3.54],0x697581,[side*2.06,.24,0],true);
  }
  if(part.kind==='rf'){
    box(g,[w*.92,.046,d*.9],0xb7a789,[0,h/2+.025,0],true);
    for(const x of [-w*.39,w*.39])for(const z of [-d*.36,d*.36])cylinder(g,.03,.027,0x625f55,[x,h/2+.054,z]);
    for(const x of [-w*.24,w*.24])cylinder(g,.056,.115,0xc3b079,[x,0,d*.55],true);
  }
  if(part.kind==='digital'){
    box(g,[w*.29,.07,d*.3],0x232a2e,[0,h/2+.045,0]);
    for(let i=0;i<10;i++){
      const x=-w*.38+(i%5)*w*.19,z=i>=5?d*.33:-d*.33;
      box(g,[w*.076,.034,.065],i%2?0x2e3a3b:0xc5a978,[x,h/2+.019,z]);
      box(g,[.011,.006,d*.21],0xaf9666,[x,h/2+.003,z*.52]);
    }
  }
  if(part.kind==='power'){
    for(let i=0;i<7;i++)box(g,[.028,.08,d*.76],0x444e51,[-w*.382+i*w*.125,h/2+.046,0],true);
    cylinder(g,.18,.09,0x2a3439,[0,0,d*.55],true);
    for(let i=0;i<8;i++){const blade=box(g,[.03,.28,.015],0x4d6265,[0,0,d*.63]);blade.rotation.z=i*Math.PI/4;}
  }
  return g;
}

export function createAssembly(viewport,onSelect,{parts=modules, connections=paths, variant}={}){
  const scene=new T.Scene();scene.background=new T.Color(0x141e27);
  const renderer=new T.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));viewport.append(renderer.domElement);
  const camera=new T.PerspectiveCamera(43,1,.1,50);
  camera.position.set(6.6,5.1,8.2);
  const orbit=new OrbitControls(camera,renderer.domElement);orbit.target.y=.46;orbit.enableDamping=true;orbit.minDistance=3;orbit.maxDistance=22;
  scene.add(new T.HemisphereLight(0xc4e5fa,0x627081,2.25));
  const key=new T.DirectionalLight(0xfff0d4,2.6);key.position.set(5,8,4);scene.add(key);
  const grid=new T.GridHelper(22,44,0x405561,0x263846);grid.position.y=-1.52;scene.add(grid);
  const meshes=new Map(parts.map(part=>[part.id,moduleGroup(part,variant)]));
  for(const group of meshes.values())scene.add(group);
  const selectionBox=new T.Box3Helper(new T.Box3(),0xe3ca7d);
  scene.add(selectionBox);
  const bounds=new Map([...meshes].map(([id,group])=>[id,new T.Box3().setFromObject(group)]));
  const links=connections.map(ids=>{
    const line=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]),new T.LineDashedMaterial({color:0x85deb8,dashSize:.12,gapSize:.085,transparent:true,opacity:.5}));
    line.frustumCulled=false;scene.add(line);return {ids,line};
  });
  let selected=parts[0].id, amount=.65, rendered=0;
  function resize(){
    const w=viewport.clientWidth,h=viewport.clientHeight;if(!w||!h)return;
    camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);
  }
  new ResizeObserver(resize).observe(viewport);
  let start=null;
  renderer.domElement.onpointerdown=e=>{start=[e.clientX,e.clientY];};
  renderer.domElement.onpointerup=e=>{
    if(!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)return;
    const rect=viewport.getBoundingClientRect();
    const ray=new T.Raycaster();
    ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),camera);
    let node=ray.intersectObjects([...meshes.values()],true).find(hit=>hit.object.isMesh)?.object;
    while(node&&!node.userData.id)node=node.parent;
    if(node)onSelect(node.userData.id);
  };
  renderer.setAnimationLoop(()=>{
    if(!viewport.clientWidth)return;
    rendered+=(amount-rendered)*.14;
    for(const part of parts){
      const progress=part.kind==='rf'||part.kind==='digital' ? rendered*(.6+.4*rendered) : rendered;
      const group=meshes.get(part.id);
      group.position.set(...part.home.map((v,i)=>v+part.offset[i]*progress));
    }
    for(const {ids,line} of links){
      line.visible=rendered>.24;
      const point=line.geometry.attributes.position;
      ids.forEach((id,index)=>{const p=meshes.get(id).position;point.setXYZ(index,p.x,p.y+.18,p.z);});
      point.needsUpdate=true;line.computeLineDistances();
      line.material.opacity=ids.includes(selected)?.85:.27;
    }
    selectionBox.box.copy(bounds.get(selected)).translate(meshes.get(selected).position).expandByScalar(.025);
    orbit.update();renderer.render(scene,camera);
  });
  return {
    expand(next){amount=next;},
    select(id){selected=id;}
  };
}


