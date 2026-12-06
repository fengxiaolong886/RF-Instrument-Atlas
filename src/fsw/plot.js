const bounds = [62, 20, 665, 352];
export function hz(f) {
  const [base, unit] = f >= 1e9 ? [1e9,'GHz'] : f >= 1e6 ? [1e6,'MHz'] : f >= 1e3 ? [1e3,'kHz'] : [1,'Hz'];
  return Number((f / base).toPrecision(8)) + ' ' + unit;
}

export function drawPlot(canvas, points, sweep, cursor, on) {
  const ctx = canvas.getContext('2d');
  const [left,top,w,h] = bounds;
  ctx.fillStyle = '#101a22'; ctx.fillRect(0,0,canvas.width,canvas.height);
  if (!on) return;
  ctx.font = '14px Consolas, monospace';
  ctx.lineWidth = 1;
  const ymin = sweep.reference - 10 * sweep.division;
  const y = value => top + h * (sweep.reference - value) / (sweep.reference - ymin);
  for(let i=0;i<=10;i++) {
    ctx.strokeStyle = '#364954'; ctx.fillStyle = '#a8bec6';
    const gx=left+i*w/10, gy=top+i*h/10;
    ctx.beginPath(); ctx.moveTo(gx,top); ctx.lineTo(gx,top+h); ctx.moveTo(left,gy); ctx.lineTo(left+w,gy); ctx.stroke();
    ctx.fillText((sweep.reference-i*sweep.division).toFixed(1),6,gy+5);
  }
  const zero = sweep.start === sweep.stop;
  const f = x => zero ? Number((x*1e3).toFixed(4))+' ms' : hz(x);
  if (points.length) {
    ctx.fillText(f(points[0].x),left,top+h+23);
    const end=f(points.at(-1).x);
    ctx.fillText(end,left+w-ctx.measureText(end).width,top+h+23);
  }
  ctx.fillText('dBm',6,canvas.height-13);
  ctx.save(); ctx.beginPath();ctx.rect(left,top,w,h);ctx.clip();
  if(sweep.limit !== null){
    ctx.strokeStyle='#ef8b7c';ctx.setLineDash([7,6]);ctx.beginPath();
    ctx.moveTo(left,y(sweep.limit));ctx.lineTo(left+w,y(sweep.limit));ctx.stroke();ctx.setLineDash([]);
  }
  if(points.length){
    ctx.beginPath();ctx.strokeStyle='#f3d985';ctx.lineWidth=1.6;
    for(let i=0;i<points.length;i++)ctx[i?'lineTo':'moveTo'](left+i*w/(points.length-1),y(points[i].y));
    ctx.stroke();
    if(cursor!==null){
      const x=left+cursor*w/(points.length-1), yy=y(points[cursor].y);
      ctx.fillStyle='#a9e6ce';ctx.beginPath();ctx.moveTo(x,yy);ctx.lineTo(x-7,yy-12);ctx.lineTo(x+7,yy-12);ctx.closePath();ctx.fill();
    }
  }
  ctx.restore();
}
export function traceIndex(canvas, clientX, count) {
  const rect = canvas.getBoundingClientRect();
  const fraction = ((clientX-rect.left)/rect.width*canvas.width-bounds[0])/bounds[2];
  return Math.round(Math.max(0, Math.min(1, fraction)) * (count - 1));
}
