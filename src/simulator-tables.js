import { emptySegment } from './ena-sweep.js';
import { processedSamples } from './ena-processing.js';

const segmentColumns = [
  ['on','ON','checkbox'], ['start','Start (Hz)','number'],['stop','Stop (Hz)','number'],['points','Points','number'],
  ['ifbw','IFBW (Hz)','number'],['power','Power (dBm)','number'],['delay','Delay (s)','number'],
  ['time','Time (s)','number'],['mode','Mode',['Stepped','Swept']]
];
const limitColumns = [
  ['type','Type',['MAX','MIN']],['x1','Begin stimulus','number'],['x2','End stimulus','number'],
  ['y1','Begin response','number'],['y2','End response','number']
];

export function openSimulationTable({sim,type,language,closed}) {
  const zh=language==='zh-CN', segment=type==='segments';
  const dialog=document.createElement('dialog');
  dialog.className='sim-table-dialog';
  dialog.setAttribute('aria-label',segment?'Edit Segment Table':'Edit Limit Line');
  const form=document.createElement('form');
  const title=document.createElement('h2');
  title.textContent=segment?'Edit Segment Table':'Edit Limit Line';
  const hint=document.createElement('p');
  hint.textContent=zh ? (segment?'频率用 Hz，时间用秒。Time 填 0 表示自动。':'响应以当前迹线格式的单位为准，激励以当前横轴单位为准。')
    : (segment?'Enter frequency in Hz and time in seconds. Use zero for automatic time.':'Use the current trace response and stimulus units.');
  const table=document.createElement('table'), header=document.createElement('thead'), tr=document.createElement('tr');
  const columns=segment?segmentColumns:limitColumns;
  for(const [,name] of columns){const th=document.createElement('th');th.scope='col';th.textContent=name;tr.append(th);}
  tr.append(document.createElement('th'));header.append(tr);
  const body=document.createElement('tbody');table.append(header,body);
  function button(label,action){
    const node=document.createElement('button');node.type='button';node.textContent=label;node.onclick=action;return node;
  }
  function appendRow(row) {
    const line=document.createElement('tr');
    for(const [key,name,type] of columns) {
      const cell=document.createElement('td');
      const input=document.createElement(Array.isArray(type)?'select':'input');
      input.dataset.key=key;
      input.setAttribute('aria-label',name);
      if (Array.isArray(type)) input.append(...type.map(value=>new Option(value)));
      else {input.type=type;if(type==='number'){input.required=true;input.step='any';}}
      if(type==='checkbox')input.checked=row[key];else input.value=row[key];
      cell.append(input);line.append(cell);
    }
    const end=document.createElement('td');
    end.append(button(zh?'删除':'Remove',()=>line.remove()));line.append(end);
    body.append(line);
    return line;
  }
  const source=segment?sim.channel.segments:sim.trace.limits;
  source.forEach(appendRow);
  const wrap=document.createElement('div');wrap.className='sim-table-scroll';wrap.append(table);
  const actions=document.createElement('div');actions.className='sim-table-actions';
  const warning=document.createElement('p');warning.setAttribute('role','alert');
  const done=document.createElement('button');done.type='submit';done.textContent=zh?'应用':'Apply';
  const add=button(zh?'添加':'Add',()=>{
    if(body.rows.length >= (segment?100:100))return;
    if(segment) {
      const end=Number(body.lastElementChild?.querySelector('[data-key="stop"]').value)||emptySegment.start;
      const stop=Math.min(20e9,end+50e6);
      appendRow({...emptySegment,start:end,stop}).querySelector('input[type="number"]').focus();
    } else {
      const trace=processedSamples(sim.trace,sim.channel);
      appendRow({type:'MAX',x1:trace[0]?.[0]??sim.channel.start,x2:trace.at(-1)?.[0]??sim.channel.stop,y1:-3,y2:-3})
        .querySelector('select').focus();
    }
  });
  actions.append(add,button(zh?'取消':'Cancel',()=>dialog.close()),done);
  form.append(title,hint,wrap,actions,warning);
  form.onsubmit=event=>{
    event.preventDefault();
    const data=[...body.rows].map(row=>Object.fromEntries([...row.querySelectorAll('[data-key]')].map(input=>
      [input.dataset.key,input.type==='checkbox'?input.checked:input.type==='number'?Number(input.value):input.value])));
    if(sim.editTable(type,data))dialog.close();
    else warning.textContent=zh?'请检查各行数值、频率顺序和总点数。':'Check row values, sweep order, and total point count.';
  };
  dialog.append(form);
  document.body.append(dialog);
  dialog.addEventListener('close',()=>{dialog.remove();closed();},{once:true});
  dialog.showModal();
}
