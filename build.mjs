import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { categories, devices, workshops } from './devices/catalog.js';
import { validateCatalog } from './src/site/catalog.js';

validateCatalog(devices,workshops);
await mkdir('dist',{recursive:true});
const license=await readFile('node_modules/three/LICENSE','utf8');
const json=value=>JSON.stringify(value).replace(/</g,'\\u003c');
const media=async file=>'data:image/'+(file.endsWith('.png')?'png':'jpeg')+';base64,'+(await readFile(file)).toString('base64');
const readText=file=>readFile(file,'utf8');

async function renderPage(page,includeLicense=true){
  const {source,styles=[],photos,photoPrefix,views=[]}=page;
  const [bundle,template,css,...images]=await Promise.all([
    build({entryPoints:[source+'/main.js'],bundle:true,write:false,format:'iife',minify:true,legalComments:'eof'}),
    readText(source+'/index.html'),
    Promise.all(styles.map(readText)).then(values=>values.join('\n')),
    ...views.map(view=>media(photos+'/'+view+'.jpg'))
  ]);
  let js=bundle.outputFiles[0].text;
  for(const [i,view] of views.entries()){
    js=js.replace('/* '+photoPrefix+'_'+view.toUpperCase()+' */',()=>images[i]);
  }
  const html=includeLicense
    ? template.replace('</head>',()=> '<!-- Three.js license\n'+license+'-->\n</head>')
    : template;
  return html.replace('/* INLINE_CSS */',()=>css)
    .replace('/* INLINE_JS */',()=>js.replace(/<\/script/gi,'<\\/script'));
}

const pages=Object.fromEntries(await Promise.all(devices.map(async entry=>{
  const html=await renderPage(entry.page);
  await writeFile('dist/'+entry.page.output,html);
  return [entry.id,html];
})));

const workshopShells=Object.fromEntries(await Promise.all(workshops.map(async entry=>{
  const shell=await renderPage(entry.page,false);
  const sources=Object.fromEntries(Object.entries(entry.members).map(([role,id])=>[role,pages[id]]));
  await writeFile('dist/'+entry.page.output,shell.replace('/* DEVICES */',()=>json(sources)));
  return [entry.id,shell];
})));
const covers=Object.fromEntries(await Promise.all(devices.map(async entry=>[entry.id,await media(entry.cover)])));
const publicEntries=entries=>entries.map(({page,cover,...entry})=>entry);
const site=await renderPage({source:'src/site',styles:['src/site/style.css']},false);
await writeFile('dist/index.html',site.replace('/* SITE_CONTENT */',()=>json({
  devices:publicEntries(devices),workshops:publicEntries(workshops),categories,pages,workshopShells,covers
})));

