import { watchSiteIntent, watchSiteLanguage } from './site/embedded.js';
import { watchVerification } from './verification/bridge.js';
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { device } from '../devices/e5071c.js';
import { positionAt, scopedParts } from './model.js';
import { makePart } from './shapes.js';
import { translate, partText } from './i18n.js';
import { mountGuide } from './guide.js';
import { mountSimulator } from './simulator.js';

const el = id => document.getElementById(id);
const languageKey = 'rf-instrument-atlas.language';
let language = 'zh-CN';
try {
  if (localStorage.getItem(languageKey) === 'en') language = 'en';
} catch {
  // File storage can be disabled. Switching still works for the open page.
}
const t = text => translate(text, language);
const textBindings = new Map();
function translateNode(node, text = node.textContent, attribute = null) {
  textBindings.set(node, { text, attribute });
}

for (const node of document.querySelectorAll('[data-text]')) translateNode(node);
for (const node of document.querySelectorAll('[data-label]')) {
  translateNode(node, node.getAttribute('aria-label'), 'aria-label');
}

function updateStrings() {
  document.documentElement.lang = language;
  document.title = t('E5071C · 射频仪器图谱');
  for (const [node, { text, attribute }] of textBindings) {
    if (attribute) node.setAttribute(attribute, t(text));
    else node.textContent = t(text);
  }
  for (const button of document.querySelectorAll('[data-language]')) {
    button.setAttribute('aria-pressed', String(button.dataset.language === language));
  }
}
const viewport = el('viewport');
const scene = new T.Scene();
scene.background = new T.Color(0xdce1d9);
const camera = new T.PerspectiveCamera(39, 1, 0.05, 70);
let renderer;
try {
  renderer = new T.WebGLRenderer({ antialias: true });
} catch {
  updateStrings();
  el('detail-copy').textContent = t('浏览器未能开启 WebGL。请在启用硬件加速的浏览器中打开。');
  throw new Error('WebGL unavailable');
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
translateNode(renderer.domElement, '旋转查看仪器模型', 'aria-label');
viewport.append(renderer.domElement);
const orbit = new OrbitControls(camera, renderer.domElement);
orbit.enableDamping = true;
orbit.minDistance = 2;
orbit.maxDistance = 35;

scene.add(new T.HemisphereLight(0xf8ffff, 0xa1a99c, 2.15));
const lamp = new T.DirectionalLight(0xfff4df, 2.45);
lamp.position.set(3, 8, 5);
scene.add(lamp);
const rim = new T.DirectionalLight(0xdcecff, 1.1);
rim.position.set(-5, 3, -6);
scene.add(rim);
const grid = new T.GridHelper(26, 52, 0xb5c0b5, 0xcbd3c7);
grid.position.y = -1.53;
scene.add(grid);

const byId = new Map(device.parts.map(part => [part.id, part]));
const objects = new Map();
const partButtons = new Map();
const layerButtons = new Map();
const visibleLayers = new Set(device.layers);
let desired = 0.5;
let amount = desired;
let selected = 'distribution';
let isolated = false;
let roofVisible = true;
let activeView = 'perspective';
let atlasView = null;

for (const part of device.parts) {
  const object = makePart(part);
  object.userData.partId = part.id;
  objects.set(part.id, object);
  scene.add(object);
}

function textNode(tag, content) {
  const node = document.createElement(tag);
  node.textContent = content;
  return node;
}

for (const layer of device.layers) {
  const panel = document.createElement('details');
  panel.open = layer === '射频组件';
  const title = textNode('summary', layer);
  translateNode(title);
  panel.append(title);
  const list = document.createElement('div');
  list.className = 'part-list';
  const toggle = textNode('button', '隐藏该层');
  toggle.setAttribute('aria-label', '隐藏' + layer);
  toggle.onclick = () => {
    if (visibleLayers.has(layer)) visibleLayers.delete(layer);
    else visibleLayers.add(layer);
    updateUI();
  };
  list.append(toggle);
  layerButtons.set(layer, toggle);
  const groups = new Map();
  for (const part of device.parts.filter(candidate => candidate.layer === layer)) {
    if (part.group && !groups.has(part.group)) {
      const group = document.createElement('details');
      group.className = 'control-group';
      const title = textNode('summary', part.group);
      translateNode(title);
      group.append(title);
      groups.set(part.group, group);
      list.append(group);
    }
    const button = textNode('button', part.name);
    button.dataset.part = part.id;
    button.onclick = () => select(part.id);
    (groups.get(part.group) ?? list).append(button);
    partButtons.set(part.id, button);
  }
  panel.append(list);
  el('layers').append(panel);
}

function select(id) {
  selected = id;
  const part = byId.get(id);
  visibleLayers.add(part.layer);
  if (id === 'cover') roofVisible = true;
  let row = partButtons.get(id);
  while ((row = row.parentElement?.closest('details'))) row.open = true;
  if (part.panel) visibleLayers.add(byId.get(part.parent).layer);
  updateUI();
  if (isolated) fit('perspective');
}

function updateUI() {
  const scope = isolated ? scopedParts(device.parts, selected) : null;
  for (const part of device.parts) {
    const object = objects.get(part.id);
    const panelVisible = !part.panel || visibleLayers.has(byId.get(part.parent).layer);
    object.visible = scope ? scope.has(part.id) : panelVisible && visibleLayers.has(part.layer) && (part.id !== 'cover' || roofVisible);
    object.traverse(mesh => {
      if (mesh.material?.emissive) mesh.material.emissive.setHex(part.id === selected ? (part.id === 'ecal' ? 0x3c260b : 0x20796c) : 0);
    });
    const button = partButtons.get(part.id);
    button.textContent = partText(part, language).name;
    button.setAttribute('aria-pressed', String(part.id === selected));
  }
  for (const [layer, button] of layerButtons) {
    const visible = visibleLayers.has(layer);
    button.textContent = t(visible ? '隐藏该层' : '显示该层');
    const label = language === 'en' ? (visible ? 'Hide ' : 'Show ') + t(layer) : (visible ? '隐藏' : '显示') + layer;
    button.setAttribute('aria-label', label);
  }
  const part = byId.get(selected);
  const localized = partText(part, language);
  const source = textNode('a', localized.ref + ' ↗');
  source.href = device.sources[part.source];
  source.target = '_blank';
  source.rel = 'noopener noreferrer';
  const detail = el('detail-copy');
  detail.replaceChildren(textNode('h3', localized.name));
  if (part.panel) {
    const caption = textNode('small', [part.layer, part.group, part.optional && '选配'].filter(Boolean).map(t).join(' · '));
    caption.className = 'detail-caption';
    detail.append(caption);
  }
  detail.append(textNode('p', localized.detail), source);
  el('isolate').textContent = t(isolated ? '返回整机视图' : '单独查看');
  el('isolate').setAttribute('aria-pressed', String(isolated));
  el('roof').textContent = t(roofVisible ? '隐藏外罩' : '显示外罩');
}

function fit(view) {
  activeView = view;
  const center = new T.Vector3(0, 0.28, 0);
  let distance = camera.aspect < 1.05 ? 15.8 : 12;
  if (!isolated && (view === 'front' || view === 'rear')) {
    const home = byId.get(view).home;
    center.set(0, atlasView ? 0.10 : 0, home[2]);
    const halfAngle = camera.fov * Math.PI / 360;
    distance = Math.max(atlasView ? 1.45 : 1.22, 2.33 / camera.aspect) / Math.tan(halfAngle);
  }
  if (isolated) {
    const bounds = new T.Box3();
    for (const [id, object] of objects) {
      if (!object.visible) continue;
      object.position.fromArray(positionAt(byId.get(id), byId, desired));
      bounds.expandByObject(object);
    }
    const sphere = bounds.getBoundingSphere(new T.Sphere());
    center.copy(sphere.center);
    distance = Math.max(2.65, sphere.radius * (camera.aspect < 1 ? 4.8 : 3.9));
  }
  const directions = { perspective: [0.6, 0.44, 0.84], top: [0, 1, 0.001], front: [0, 0, 1], rear: [0, 0, -1] };
  camera.position.copy(center).addScaledVector(new T.Vector3(...directions[view]).normalize(), distance);
  orbit.target.copy(center);
  orbit.update();
}

function setAmount(percent) {
  desired = percent / 100;
  if (percent && (activeView === 'front' || activeView === 'rear')) fit('perspective');
  el('amount').value = percent;
  el('level').value = percent + '%';
  document.querySelectorAll('[data-value]').forEach(button => {
    button.setAttribute('aria-pressed', String(Number(button.dataset.value) === percent));
  });
}

el('amount').oninput = event => setAmount(Number(event.target.value));
for (const button of document.querySelectorAll('[data-value]')) {
  button.onclick = () => setAmount(Number(button.dataset.value));
}
el('reset').onclick = () => fit('perspective');
el('top').onclick = () => fit('top');
function showPanel(face, part = face === 'front' ? 'front-touchscreen' : 'rear-ref-in') {
  isolated = false;
  visibleLayers.add('机箱');
  const layer = face === 'front' ? '前面板' : '后面板';
  visibleLayers.add(layer);
  select(part);
  setAmount(0);
  amount = 0;
  fit(face);
}
el('front-view').onclick = () => showPanel('front');
el('rear-view').onclick = () => showPanel('rear');
mountGuide({
  dialog: el('guide'),
  opener: el('guide-open'),
  close: el('guide-close'),
  content: el('guide-content'),
  language: () => language,
  inspect: showPanel
});
const ecalWires = new T.Group();
ecalWires.visible = false;
scene.add(ecalWires);
let previousWiring = '';

function drawEcalWiring(wiring) {
  const signature = JSON.stringify(wiring);
  if (signature === previousWiring) return;
  previousWiring = signature;
  for (const wire of [...ecalWires.children]) {
    wire.geometry.dispose();
    wire.material.dispose();
    wire.removeFromParent();
  }
  for (const [end,port] of Object.entries(wiring)) {
    if (!port) continue;
    const from = byId.get('ecal-' + end.toLowerCase()).home;
    const usb = end === 'USB';
    const to = byId.get((usb ? 'front-usb-' : 'front-rf-') + port).home;
    const side = end === 'A' ? 1 : -1;
    const edge = side * (usb ? 2.22 : 2.32);
    const below = usb ? -1.08 : end === 'A' ? -1.18 : -1.28;
    const route = [
      [from[0] + (usb ? 0 : side * .24),from[1],from[2] - (usb ? .20 : 0)],
      [edge*.68,1.38,1.55], [edge,1.14,2.26], [edge,0,2.52], [edge*.97,below,2.72],
      [to[0],below,2.71], [to[0],to[1],to[2] + (usb ? .04 : .26)]
    ];
    const curve = new T.CatmullRomCurve3(route.map(point => new T.Vector3(...point)),false,'centripetal');
    const wire = new T.Mesh(new T.TubeGeometry(curve,56,usb ? .022 : .036,8,false),
      new T.MeshStandardMaterial({color:usb ? 0x282828 : 0x303334,roughness:.83}));
    ecalWires.add(wire);
  }
}

const simRoot = el('simulator');
const simulator = mountSimulator({
  root: simRoot,
  language: () => language,
  onExit: closeSimulator,
  onWiring: drawEcalWiring,
  onHelp: () => el('guide-open').click()
});

const simAccessories=simRoot.querySelector('.sim-access');
simAccessories.hidden=true;
simRoot.after(simAccessories);

function openSimulator() {
  atlasView = {
    selected, isolated, roofVisible, layers: [...visibleLayers], view: activeView,
    position: camera.position.clone(), target: orbit.target.clone(), desired
  };
  document.body.classList.add('simulating');
  simRoot.hidden = false;
  simAccessories.hidden = false;
  el('sim-open').setAttribute('aria-pressed','true');
  visibleLayers.add('校准附件');
  showPanel('front');
  objects.get('front-touchscreen').traverse(mesh => mesh.material?.emissive?.setHex(0));
  ecalWires.visible = true;
  orbit.enabled = false;
  el('sim-open').focus();
  simulator.render();
  resize();
}

function closeSimulator() {
  if (!atlasView) return;
  const saved = atlasView;
  atlasView = null;
  document.body.classList.remove('simulating');
  simRoot.hidden = true;
  simAccessories.hidden = true;
  ecalWires.visible = false;
  orbit.enabled = true;
  el('sim-open').setAttribute('aria-pressed','false');
  activeView = saved.view;
  selected = saved.selected;
  isolated = saved.isolated;
  roofVisible = saved.roofVisible;
  visibleLayers.clear();
  for (const layer of saved.layers) visibleLayers.add(layer);
  desired = amount = saved.desired;
  setAmount(saved.desired * 100);
  activeView = saved.view;
  camera.position.copy(saved.position);
  orbit.target.copy(saved.target);
  orbit.update();
  updateUI();
  el('sim-open').focus();
}

function positionSimulator() {
  if (!atlasView) return;
  const [x,y,z] = byId.get('front-touchscreen').home;
  const v = viewport.getBoundingClientRect();
  const container = simRoot.parentElement.getBoundingClientRect();
  camera.updateMatrixWorld();
  const a = new T.Vector3(x - 1.06,y + 0.79,z + 0.013).project(camera);
  const b = new T.Vector3(x + 1.06,y - 0.79,z + 0.013).project(camera);
  simRoot.style.setProperty('--sim-left',(v.left-container.left+(a.x+1)*v.width/2)+'px');
  simRoot.style.setProperty('--sim-top',(v.top-container.top+(1-a.y)*v.height/2)+'px');
  simRoot.style.setProperty('--sim-width',((b.x-a.x)*v.width/2)+'px');
  simRoot.style.setProperty('--sim-height',((a.y-b.y)*v.height/2)+'px');
}

el('sim-open').onclick = () => atlasView ? closeSimulator() : openSimulator();
document.addEventListener('keydown',event=>{
  if (atlasView && !el('guide').open) simulator.pressFromKeyboard(event);
});

el('roof').onclick = () => { roofVisible = !roofVisible; updateUI(); };
el('isolate').onclick = () => {
  isolated = !isolated;
  updateUI();
  fit('perspective');
};

const raycaster = new T.Raycaster();
let start;
const canvas = renderer.domElement;
canvas.onpointerdown = event => { start = [event.clientX, event.clientY]; };
function pickPart(event) {
  const box = canvas.getBoundingClientRect();
  raycaster.setFromCamera(new T.Vector2(
    (event.clientX - box.left) / box.width * 2 - 1,
    -(event.clientY - box.top) / box.height * 2 + 1
  ), camera);
  const hit = raycaster.intersectObjects([...objects.values()].filter(object => object.visible), true)[0];
  if (!hit) return null;
  let part = hit.object;
  while (!part.userData.partId) part = part.parent;
  return part;
}

canvas.addEventListener('wheel', event => {
  if (!atlasView || pickPart(event)?.userData.partId !== 'front-knob') return;
  event.preventDefault();
  simulator.press(event.deltaY > 0 ? 'nav-down' : 'nav-up');
}, {passive:false});

canvas.onpointerup = event => {
  if (!start || Math.hypot(event.clientX - start[0], event.clientY - start[1]) > 5) return;
  const part = pickPart(event);
  if (!part) return;
  const id = part.userData.partId;
  if (atlasView) {
    if (simulator.pickConnector(id)) return;
    if (id === 'front-touchscreen' || !id.startsWith('front-')) return;
    simulator.press(id.slice(6));
    part.traverse(mesh => mesh.material?.emissive?.setHex(0x24796c));
    setTimeout(() => part.traverse(mesh => mesh.material?.emissive?.setHex(0)),145);
    return;
  }
  select(id);
};

function resize() {
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  camera.aspect = width / Math.max(height, 1);
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
  if (activeView === 'front' || activeView === 'rear') fit(activeView);
  positionSimulator();
}
function applyLanguage(next) {
  language = next;
  try {
    localStorage.setItem(languageKey, language);
  } catch {
    // The current choice remains active until this page closes.
  }
  updateStrings();
  updateUI();
  if (atlasView) simulator.render();
}
for (const button of document.querySelectorAll('[data-language]')) {
  button.onclick = () => applyLanguage(button.dataset.language);
}
watchSiteLanguage(applyLanguage);
watchVerification({
  setup(attempt){if(!atlasView)openSimulator();simulator.setupVerification(attempt);},
  update:simulator.updateVerification,
  snapshot:simulator.verificationSnapshot
});
watchSiteIntent((view,id)=>{
  if(view==='sim'){
    if(!['sweep-setup','meas','format','cal'].includes(id))return;
    if(!atlasView)openSimulator();
    simulator.press(id);
    if(id==='cal')el('sim-ecal').open=true;
    return;
  }
  const part=byId.get(id);
  if(!part)return;
  if(atlasView)closeSimulator();
  if(part.panel)showPanel(part.parent,id);
  else {
    isolated=false;
    roofVisible=false;
    select(id);
    setAmount(65);
    fit('perspective');
  }
});

updateStrings();
new ResizeObserver(resize).observe(viewport);
resize();
setAmount(50);
updateUI();
fit('perspective');
renderer.setAnimationLoop(() => {
  if (!viewport.clientWidth) return;
  amount = Math.abs(amount - desired) < 0.001 ? desired : T.MathUtils.lerp(amount, desired, 0.13);
  for (const [id, object] of objects) object.position.fromArray(positionAt(byId.get(id), byId, amount));
  orbit.update();
  renderer.render(scene, camera);
});










