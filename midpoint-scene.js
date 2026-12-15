function drawCoordinateGrid(ctx, width, height, {points, destination, progress, correct}) {
  ctx.save();
  ctx.scale(width / 960, height / 540);
  ctx.fillStyle = '#251638';
  ctx.fillRect(0, 0, 960, 540);

  const xMin = Math.min(0, Math.floor(Math.min(...points.map(([x]) => x))) - 1);
  const xMax = Math.max(1, Math.ceil(Math.max(...points.map(([x]) => x))) + 1);
  const yMin = Math.min(0, Math.floor(Math.min(...points.map(([, y]) => y))) - 1);
  const yMax = Math.max(1, Math.ceil(Math.max(...points.map(([, y]) => y))) + 1);
  const project = ([x, y]) => [
    78 + (x - xMin) * 804 / (xMax - xMin),
    470 - (y - yMin) * 406 / (yMax - yMin),
  ];
  const line = (from, to, color, weight = 1) => {
    ctx.beginPath();
    ctx.moveTo(...from);
    ctx.lineTo(...to);
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.stroke();
  };
  ctx.font = '26px system-ui';
  ctx.fillStyle = '#eee5fc';
  ctx.textAlign = 'center';
  for (let x = xMin; x <= xMax; x++) {
    line(project([x, yMin]), project([x, yMax]), x === 0 ? '#e7ddf3' : '#6b5284', x === 0 ? 3 : 1);
    ctx.fillText(String(x), project([x,0])[0], 508);
  }
  ctx.textAlign = 'right';
  for (let y = yMin; y <= yMax; y++) {
    line(project([xMin, y]), project([xMax, y]), y === 0 ? '#e7ddf3' : '#6b5284', y === 0 ? 3 : 1);
    ctx.fillText(String(y), 62, project([0,y])[1] + 8);
  }
  ctx.fillText('x', 921, 508);
  ctx.fillText('y', 62, 43);
  ctx.setLineDash([8, 9]);
  const [a, b] = points.map(project);
  line(a, b, '#e5d8f4', 3);
  ctx.setLineDash([]);
  ctx.font = 'bold 34px system-ui';
  ctx.textAlign = 'left';
  [a,b].forEach(([x,y], index) => {
    ctx.beginPath();
    ctx.arc(x,y,12,0,Math.PI * 2);
    ctx.fillStyle = '#51e1ec';
    ctx.fill();
    ctx.fillStyle = '#f8f3ff';
    ctx.fillText(index === 0 ? 'A' : 'B', x + 15, y - 15);
  });
  if (destination) {
    const [x,y] = project([
      Math.max(xMin,Math.min(xMax,destination[0])),
      Math.max(yMin,Math.min(yMax,destination[1])),
    ]);
    ctx.beginPath();
    ctx.arc(a[0] + (x-a[0])*progress,a[1] + (y-a[1])*progress,10,0,Math.PI * 2);
    ctx.fillStyle = correct ? '#b7f597' : '#ff9bc3';
    ctx.fill();
  }
  ctx.restore();
}

export function drawMidpointScene(ctx, width, height, state) {
  if (state.coordinateGrid) {
    drawCoordinateGrid(ctx,width,height,state);
    return;
  }
  const { points, answer, destination, progress, correct, time, sector = 0, cover = false } = state;
  ctx.save();
  ctx.scale(width / 960, height / 540);
  const point = ([x,y]) => [480 + x*32, 270 - y*24];
  const color = (x,y,r,c) => {
    const gradient=ctx.createRadialGradient(x,y,0,x,y,r);
    gradient.addColorStop(0,c);
    gradient.addColorStop(1,'transparent');
    ctx.fillStyle=gradient;
    ctx.fillRect(x-r,y-r,2*r,2*r);
  };
  const stroke = (points, color, width=2, glow=0) => {
    ctx.beginPath();
    points.forEach(([x,y],i)=>i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    ctx.strokeStyle=color;
    ctx.lineWidth=width;
    ctx.shadowColor=color;
    ctx.shadowBlur=glow;
    ctx.stroke();
    ctx.shadowBlur=0;
  };
  ctx.fillStyle='#080519';
  ctx.fillRect(0,0,960,540);
  const sectorLights = [
    ['#4d156a','#143161','#7130bb'], ['#651f45','#114960','#a24389'],
    ['#164f60','#252a75','#267fa8'], ['#763124','#461477','#b43d7e'],
    ['#2e246f','#0d6567','#365db7'], ['#113c4e','#382074','#4660c2'],
  ];
  const [leftLight,rightLight,trim] = sectorLights[sector];
  color(240,270,380,leftLight);
  color(740,260,330,rightLight);
  for(let i=0;i<54;i++){
    const x=(i*137 + 960 - time*5%960)%960;
    const y=28+i*79%480;
    ctx.fillStyle=i%3 ? '#79679d' : '#dbb7ff';
    ctx.fillRect(x,y,i%4===0?3:1,1);
  }
  for(let layer=0;layer<2;layer++){
    for(let i=0;i<13;i++){
      const x=i*88-52;
      const edge=58+(i*37+layer*19+sector*41)%92;
      const color=layer?'#1c123d':'#251544';
      ctx.fillStyle=color;
      ctx.fillRect(x,0,66,edge);
      ctx.fillRect(x,540-edge,66,edge);
      stroke([[x,edge],[x+66,edge],[x+66,edge-20]],layer?trim:'#4d246f',2,layer?7:0);
      stroke([[x,540-edge],[x+66,540-edge],[x+66,540-edge+20]],layer?trim:'#4d246f',2,layer?7:0);
      for(let k=0;k<3;k++){
        ctx.fillStyle=k===i%3?'#c751ed':'#511d74';
        ctx.fillRect(x+8+k*14,edge-14,7,2);
        ctx.fillRect(x+8+k*14,554-edge,7,2);
      }
    }
  }
  const [a,b]=points.map(point);
  const portal=point(answer);
  const target=destination?point(destination):a;
  ctx.setLineDash([5,8]);
  stroke([a,b],'#8873c2');
  ctx.setLineDash([]);
  for(const [i,[x,y]] of [a,b].entries()){
    color(x,y,55,'#116982');
    stroke([[x-22,y+16],[x-14,y+25],[x+14,y+25],[x+22,y+16]],'#5ddfff',3,9);
    ctx.fillStyle='#f4e9ff';ctx.font='bold 19px system-ui';
    if (!cover) ctx.fillText(`${'AB'[i]} (${points[i].join(', ')})`,x-43,y-26);
  }
  const [px,py]=portal;
  const open=correct&&progress===1;
  if(open)color(px,py,110,'#476df5');
  ctx.save();
  ctx.translate(px,py);
  for(let i=0;i<4;i++){
    ctx.beginPath();
    ctx.ellipse(0,0,20+i*5,36+i*5,-0.24,time*1.5+i, time*1.5+i+3.8);
    ctx.strokeStyle=open?['#e5ffff','#70faff','#ab89ff','#63dcff'][i]:'#9d63e6';
    ctx.lineWidth=open?4:2;
    ctx.shadowColor='#7b8aff';ctx.shadowBlur=open?18:7;ctx.stroke();
  }
  ctx.restore();
  const flight=destination ? 1-(1-progress)**2 : 0;
  const x=a[0]+(target[0]-a[0])*flight;
  const y=a[1]+(target[1]-a[1])*flight - 22*Math.sin(Math.PI*flight);
  if(destination){
    for(let i=1;i<=18;i++){
      const t=Math.max(0,flight-i*.022);
      const tx=a[0]+(target[0]-a[0])*t;
      const ty=a[1]+(target[1]-a[1])*t-22*Math.sin(Math.PI*t);
      ctx.globalAlpha=(19-i)/24;ctx.fillStyle=i%2?'#6deeff':'#f285ff';
      ctx.fillRect(tx-7,ty+i%3-2,4,4);
    }
    ctx.globalAlpha=1;
    if(progress===1&&!correct){
      stroke([[x-9,y-9],[x+9,y+9]],'#ff6c96',3,6);
      stroke([[x-9,y+9],[x+9,y-9]],'#ff6c96',3,6);
    }
  }
  if(!open){
    ctx.save();
    ctx.translate(x,y+(destination?0:3*Math.sin(time*5)));
    ctx.fillStyle='#14172d';
    ctx.beginPath();ctx.moveTo(-18,-12);ctx.lineTo(10,-10);ctx.lineTo(22,0);ctx.lineTo(8,12);ctx.lineTo(-18,9);ctx.closePath();ctx.fill();
    stroke([[-18,-12],[10,-10],[22,0],[8,12],[-18,9],[-18,-12]],'#79eaff',2,8);
    color(4,0,15,'#71caff');
    stroke([[-26,-6],[-35,0],[-26,6]],'#f477ff',2,8);
    ctx.restore();
  }
  ctx.restore();
}
