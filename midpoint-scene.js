// MathVerse Midpoint Portal: original vector concept art, no paid assets.
// The world-space geometry is square-scaled: x=202+48*x, y=496-48*y.
const W=960,H=540;
const P=([x,y])=>[202+x*48,496-y*48];
const A=P([1,2]),B=P([9,6]),M=P([5,4]);
const TAU=Math.PI*2;
function ellipse(c,x,y,rx,ry,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fill()}
function path(c,points,color,width=2,dash=[]){c.beginPath();c.moveTo(...points[0]);for(const p of points.slice(1))c.lineTo(...p);c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);c.stroke();c.setLineDash([])}
function polygon(c,points,color){c.beginPath();c.moveTo(...points[0]);for(const p of points.slice(1))c.lineTo(...p);c.closePath();c.fillStyle=color;c.fill()}
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function text(c,str,x,y,size,color,weight='600',align='left'){c.fillStyle=color;c.font=weight+' '+size+'px system-ui, sans-serif';c.textAlign=align;c.fillText(str,x,y)}
function glow(c,x,y,r,colors){const g=c.createRadialGradient(x,y,1,x,y,r);for(const [stop,color] of colors)g.addColorStop(stop,color);ellipse(c,x,y,r,r,g)}
function turret(c,x,y,scale,col){c.save();c.translate(x,y);c.scale(scale,scale);rect(c,-36,-8,72,166,col);rect(c,-43,-20,86,15,'#2f255e');for(let i=0;i<5;i++)rect(c,-42+i*19,-37,12,21,'#382760');rect(c,-15,33,30,56,'#10182f');polygon(c,[[-21,30],[0,5],[21,30]],'#66509d');rect(c,-38,95,76,11,'#55427f');for(let i=0;i<4;i++)rect(c,-30+i*19,115,11,10,'#43346b');c.restore()}
function star(c,x,y,r,alpha){c.globalAlpha=alpha;path(c,[[x-r,y],[x+r,y]],'#ffe9c8',1.4);path(c,[[x,y-r],[x,y+r]],'#ffe9c8',1.4);ellipse(c,x,y,1.4,1.4,'#fff4d6');c.globalAlpha=1}
function hero(c,x,y,t){c.save();c.translate(x,y+Math.sin(t/240)*2);glow(c,0,0,49,[[0,'#6ef8ed44'],[1,'#6ef8ed00']]);ellipse(c,0,20,22,5,'#0b1529b0');polygon(c,[[-8,-2],[-18,19],[0,12],[18,19],[8,-2]],'#6e49d1');path(c,[[-11,1],[-21,17]],'#f9bd76',5);path(c,[[11,1],[21,17]],'#f9bd76',5);rect(c,-9,5,7,15,'#1a183d');rect(c,3,5,7,15,'#1a183d');ellipse(c,0,-11,14,17,'#c98f6b');ellipse(c,0,-22,17,8,'#282341');polygon(c,[[-17,-23],[-8,-37],[7,-38],[17,-22]],'#282341');rect(c,-11,-14,22,7,'#52f0e4');rect(c,-8,-12,6,2,'white');rect(c,3,-12,6,2,'white');ellipse(c,0,0,6,5,'#f6c35e');c.restore()}
function badge(c,label,x,y){c.save();c.font='bold 17px system-ui';const wid=c.measureText(label).width+28;c.fillStyle='#0c193be6';c.strokeStyle='#8ed4ef88';c.lineWidth=1;c.beginPath();c.roundRect(x-wid/2,y-20,wid,31,9);c.fill();c.stroke();text(c,label,x,y,17,'#f3ecff','700','center');c.restore()}
export function drawMidpointScene(c,canvasWidth,canvasHeight,amount=0){
 const t=performance.now(), p=Math.min(1,Math.max(0,amount));
 c.save();c.setTransform(canvasWidth/W,0,0,canvasHeight/H,0,0);c.clearRect(0,0,W,H);
 const sky=c.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#090e30');sky.addColorStop(.52,'#2e2567');sky.addColorStop(1,'#7452a4');rect(c,0,0,W,H,sky);
 glow(c,790,105,208,[[0,'#e7a2ff6c'],[1,'#e7a2ff00']]);ellipse(c,790,95,48,48,'#f8daec');ellipse(c,810,80,41,42,'#312359');
 for(let i=0;i<85;i++){let x=(i*179+38)%960,y=(i*71+29)%380;star(c,x,y,i%7===0?4:2,.28+.4*(.5+.5*Math.sin(t/780+i)))}
 for(let layer=0;layer<2;layer++){
  const shift=layer?0:30,base=layer?494:425;
  for(let i=0;i<21;i++){let bx=i*55-16+shift,hei=45+((i*23+layer*29)%116);rect(c,bx,base-hei,46,hei,layer?'#1b1d46':'#282250');for(let j=0;j<3;j++)for(let k=0;k<2;k++)if((i+j+k)%3!==0)rect(c,bx+9+k*20,base-hei+12+j*22,5,9,layer?'#e4ae8878':'#f1b0dc34')}
 }
 // The coordinate lattice is deliberately faint but uses equal 48px units on both axes.
 for(let i=0;i<=10;i++){path(c,[P([i,0]),P([i,10])],'#d8cff014',1);path(c,[P([0,i]),P([10,i])],'#d8cff014',1)}
 text(c,'MIDPOINT PORTAL',44,66,30,'#fff3fd','900');text(c,'CODE YOUR HERO  /  LEVEL 01',45,92,13,'#b5e7eb','700');
 text(c,'Find the midpoint. Route the hero. Activate the gate.',45,116,15,'#d1c5ec','500');
 // The two towers are placed at actual graph positions A and B.
 turret(c,A[0],A[1]+6,1,'#44336b');turret(c,B[0],B[1]+6,1.22,'#46316e');
 rect(c,0,497,W,43,'#151633');rect(c,0,493,W,7,'#bd84d0');for(let i=0;i<25;i++)rect(c,i*40+4,505,22,3,'#8f69c04a');
 // Coordinate-to-action connection A—M—B. Segments retain their true midpoint.
 path(c,[A,B],'#16132d',19);path(c,[A,B],'#e5bbff',5,[13,11]);path(c,[A,B],'#73efea',2);
 const wave=.5+.5*Math.sin(t/260);
 glow(c,M[0],M[1],115,[[0,'#78faed3a'],[.55,'#9b84ff12'],[1,'#6454ff00']]);
 c.save();c.translate(...M);
 c.shadowColor='#a7fdf8';c.shadowBlur=25+15*wave;
 c.strokeStyle=p===1?'#72ffe4':'#9e87f0';c.lineWidth=12;c.beginPath();c.ellipse(0,0,41,68,0,0,TAU);c.stroke();
 c.strokeStyle='#e8cbff';c.lineWidth=3;c.beginPath();c.ellipse(0,0,52,78,t/1100,0,TAU*.85);c.stroke();c.shadowBlur=0;
 for(let i=0;i<9;i++){let theta=i*TAU/9+t/1800;ellipse(c,Math.cos(theta)*48,Math.sin(theta)*78,3.2,3.2,'#bafaf0')}
 if(p>0){c.globalAlpha=p;const portal=c.createRadialGradient(0,0,2,0,0,57);portal.addColorStop(0,'#f9ffffdd');portal.addColorStop(1,'#74ffe900');ellipse(c,0,0,54,76,portal);c.globalAlpha=1}
 else {ellipse(c,0,0,26,47,'#3b337bc0');text(c,'?',0,13,38,'#f8dbff','800','center')}
 c.restore();
 const traveled=[A[0]+(M[0]-A[0])*p,A[1]+(M[1]-A[1])*p];hero(c,...traveled,t);
 badge(c,'A  (1, 2)',A[0],A[1]-73);badge(c,'B  (9, 6)',B[0],B[1]-94);
 if(p===1){badge(c,'M  (5, 4)',M[0],M[1]-94);text(c,'PORTAL OPEN',M[0],468,18,'#a9ffeb','900','center')}
 else {text(c,'M  =  ?',M[0],M[1]+108,18,'#e2c9ff','800','center')}
 // Mission UI embedded in the scene: show the rule without revealing the solution.
 c.fillStyle='#0d153bd8';c.beginPath();c.roundRect(22,439,354,44,12);c.fill();
 text(c,'Midpoint = ((x₁ + x₂)/2, (y₁ + y₂)/2)',37,466,17,'#d7fefa','600');
 if(p>0){const n=Math.floor(p*12);for(let i=0;i<n;i++){let ang=i*TAU/12+t/480;star(c,M[0]+Math.cos(ang)*102,M[1]+Math.sin(ang)*105,5,.9)}}
 c.restore();
}