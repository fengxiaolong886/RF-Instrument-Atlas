import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildHardwarePanel } from './model.js';

export function mountPanelViewer(viewport,specs,onSelect){
  const renderer=new T.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.setClearColor(0x152029);
  const canvas=renderer.domElement;viewport.append(canvas);
  const scene=new T.Scene();
  const camera=new T.OrthographicCamera(-1,1,1,-1,.02,100);
  const controls=new OrbitControls(camera,canvas);
  controls.enableDamping=true;controls.minZoom=.55;controls.maxZoom=12;
  controls.maxPolarAngle=Math.PI*.84;controls.minPolarAngle=Math.PI*.16;
  controls.maxAzimuthAngle=Math.PI*.56;controls.minAzimuthAngle=-Math.PI*.56;
  const head=new T.DirectionalLight(0xffefcb,2.3);head.position.set(-3,5,7);
  const rim=new T.DirectionalLight(0xc2dcec,1.2);rim.position.set(4,2,5);
  scene.add(new T.HemisphereLight(0xf4eddf,0x53626b,1.80),head,rim);
  const panels=new Map();
  const focus=new T.Box3Helper(new T.Box3(),0xf2d276);focus.visible=false;scene.add(focus);
  const ray=new T.Raycaster();
  let active=null, selected=null, start=null, zoomSelection=false;

  function resize(){
    if(!active||!viewport.clientWidth||!viewport.clientHeight)return;
    const {clientWidth:w,clientHeight:h}=viewport;
    renderer.setSize(w,h,false);
    const a=w/h, spec=specs[active];
    const half=Math.max(spec.height*.63,spec.width*.54/a);
    camera.left=-half*a;camera.right=half*a;camera.top=half;camera.bottom=-half;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(viewport);
  function fit(angle=false){
    if(!active)return;
    const y=active==='rear'?.06:.01;
    controls.target.set(0,y,0);
    camera.position.set(angle?2.65:0,angle?1.45:y,7.3);
    camera.zoom=1;camera.updateProjectionMatrix();controls.update();
    zoomSelection=false;
  }
  function detail(){
    if(!selected)return;
    const center=focus.box.getCenter(new T.Vector3());
    controls.target.copy(center);
    camera.position.set(center.x+.40,center.y+.21,center.z+7.2);
    camera.zoom=Math.min(7,Math.max(1.8,specs[active].width/(focus.box.getSize(new T.Vector3()).x*3.8)));
    camera.updateProjectionMatrix();
    controls.update();zoomSelection=true;
  }
  function select(id){
    const record=panels.get(active);
    selected=record?.parts.get(id)??null;
    focus.visible=Boolean(selected);
    if(selected){
      selected.updateWorldMatrix(true,true);
      focus.box.setFromObject(selected).expandByScalar(.011);
      if(zoomSelection)detail();
    }
  }
  function partAt(event){
    const panel=panels.get(active);
    if(!panel)return null;
    const rect=canvas.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2),camera);
    for(const hit of ray.intersectObject(panel.group,true)){
      let part=hit.object;
      while(part&&part!==panel.group){
        if(part.userData.partId)return part.userData.partId;
        part=part.parent;
      }
    }
    return null;
  }
  canvas.addEventListener('pointerdown',e=>{if(e.button===0)start=[e.clientX,e.clientY];});
  canvas.addEventListener('pointerup',e=>{
    const click=start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])<6;
    start=null;
    if(click){
      const id=partAt(e);
      if(id)onSelect(id);
    }
  });
  canvas.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&!e.buttons)canvas.style.cursor=partAt(e)?'pointer':'grab';});
  renderer.setAnimationLoop(()=>{
    if(viewport.clientWidth){
      controls.update();renderer.render(scene,camera);
    }
  });
  return {
    show(side){
      if(active===side)return;
      if(active)panels.get(active).group.visible=false;
      if(!panels.has(side)){
        const panel=buildHardwarePanel(specs[side]);
        scene.add(panel.group);panels.set(side,panel);
      }
      active=side;panels.get(side).group.visible=true;
      viewport.dataset.side=side;
      resize();fit();
    },
    select,fit,detail,
    align(angle){fit(angle);}
  };
}
