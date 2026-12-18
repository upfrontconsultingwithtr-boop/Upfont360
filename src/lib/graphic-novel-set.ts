/** Vector-painted broadcast room. No subjects or private reference images are baked into either set layer. */
const W=960,H=540
type Ctx=CanvasRenderingContext2D
function palette(ctx:Ctx,x0:number,y0:number,x1:number,y1:number,stops:[number,string][]){
 const g=ctx.createLinearGradient(x0,y0,x1,y1);for(const [n,color] of stops)g.addColorStop(n,color)
 return g
}
const gold:[number,string][]=[[0,'#614020'],[.24,'#e5a957'],[.4,'#fff1aa'],[.53,'#9a5725'],[.71,'#ffe8a8'],[1,'#6d411e']]
const teal:[number,string][]=[[0,'#0b514e'],[.34,'#31c5ba'],[.62,'#8ef7e1'],[1,'#06706e']]
const point=(ctx:Ctx,x:number,y:number)=>ctx.lineTo(x,y)

export function drawGraphicNovelRoom(ctx:Ctx){
 ctx.save()
 ctx.fillStyle=palette(ctx,0,0,0,H,[[0,'#070d22'],[.35,'#172641'],[.62,'#08242d'],[1,'#050b13']])
 ctx.fillRect(0,0,W,H)
 const skyline=ctx.createRadialGradient(227,223,15,227,223,340)
 skyline.addColorStop(0,'#566687');skyline.addColorStop(1,'#14274000')
 ctx.fillStyle=skyline;ctx.fillRect(0,0,660,270)
 for(let i=0;i<23;i++){
  const x=4+i*32,bw=19+(i*13)%26,top=96+(i*47)%130,h=265-top
  ctx.fillStyle=i%2?'#0d1b31':'#101828';ctx.fillRect(x,top,bw,h)
  ctx.fillStyle=i%3?'#314159':'#667d92';ctx.fillRect(x-1,top,bw+2,2)
  if(i%5===1){ctx.strokeStyle='#9dcee1';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(x+bw*.56,top-21);point(ctx,x+bw*.56,top);ctx.stroke()}
  for(let yy=top+10;yy<260;yy+=9)for(let xx=x+4;xx<x+bw-3;xx+=6){
   const lit=Math.abs(Math.sin(xx*2.3+yy*3.7));if(lit<.44)continue
   ctx.fillStyle=lit>.89?'#edd4a2':lit>.74?'#aa8253':i%3?'#526b84':'#3d9da2'
   ctx.fillRect(xx,yy,2.3,1.7)
  }
 }
 ctx.fillStyle=palette(ctx,0,258,0,360,[[0,'#142d35'],[.07,'#0a121c'],[.5,'#102731'],[1,'#050e15']])
 ctx.fillRect(0,258,W,102)
 for(const x of [23,145,266,410,550,662]){
  ctx.fillStyle='#020a13';ctx.fillRect(x,0,11,259)
  ctx.fillStyle='#4c6566';ctx.fillRect(x+10,0,1,259)
  if(x===23||x===662){ctx.fillStyle=palette(ctx,x,0,x,218,teal);ctx.fillRect(x+12,9,2,232)}
 }
 ctx.fillStyle='#bea471';ctx.fillRect(0,258,W,2)
 ctx.fillStyle='#153c4b';ctx.fillRect(0,269,W,3)
 ctx.fillStyle='#05151b';ctx.fillRect(671,0,289,258)
 const bezel=palette(ctx,673,20,957,249,gold)
 ctx.fillStyle=bezel;ctx.beginPath();ctx.roundRect(681,25,260,221,12);ctx.fill()
 ctx.fillStyle=palette(ctx,688,29,935,235,[[0,'#0f3845'],[.36,'#051722'],[.73,'#07131d'],[1,'#123740']])
 ctx.beginPath();ctx.roundRect(685,30,252,210,9);ctx.fill()
 ctx.strokeStyle='#08706f';ctx.lineWidth=1;ctx.beginPath();ctx.roundRect(692,37,238,196,6);ctx.stroke()
 ctx.save();ctx.beginPath();ctx.roundRect(695,38,230,188,6);ctx.clip()
 ctx.fillStyle='#12646d'
 for(let row=0;row<14;row++)for(let col=0;col<37;col++){
   const a=(col-7-row*.32)**2/36+(row-4.4)**2/10
   const b=(col-27+row*.19)**2/150+(row-4.8)**2/14
   const c=(col-17+row*.64)**2/15+(row-9.3)**2/11
   if((a<1||b<1||c<1)&&Math.sin(col*6.9+row*2.7)>.04)ctx.fillRect(700+col*6,49+row*6,1.6,1.6)
 }
 ctx.restore()
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.shadowColor='#020709';ctx.shadowBlur=9
 ctx.fillStyle=palette(ctx,800,84,800,118,gold)
 ctx.font='900 italic 37px Georgia';ctx.fillText('UPFRONT',810,102)
 ctx.fillStyle=palette(ctx,797,122,797,184,teal)
 ctx.font='900 italic 75px Georgia';ctx.fillText('360°',807,152)
 ctx.shadowBlur=0
 ctx.strokeStyle='#b5874e';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(715,176);ctx.bezierCurveTo(754,202,869,184,904,163);ctx.stroke()
 ctx.fillStyle='#a1e6dd';ctx.font='700 12px system-ui';ctx.fillText('WITH TIFF & RECO',810,203)
 ctx.fillStyle='#dcc08f';ctx.font='italic 10px Georgia';ctx.fillText('Real News. Real Perspectives.',810,219)
 const warm=ctx.createRadialGradient(465,65,0,465,65,350)
 warm.addColorStop(0,'#edab6a28');warm.addColorStop(1,'#db854200')
 ctx.fillStyle=warm;ctx.fillRect(0,0,W,360)
 ctx.restore()
}

function mic(ctx:Ctx,x:number,y:number,flip:number){
 ctx.save();ctx.translate(x,y);ctx.scale(flip,1)
 ctx.fillStyle='#02090f';ctx.beginPath();ctx.ellipse(0,0,34,9,0,0,7);ctx.fill()
 ctx.strokeStyle='#6ee1d2';ctx.lineWidth=1.6;ctx.stroke()
 ctx.fillStyle=palette(ctx,-13,0,14,0,gold);ctx.fillRect(-4,-62,8,59)
 ctx.translate(0,-53);ctx.rotate(-.15)
 ctx.fillStyle=palette(ctx,-19,0,18,0,gold);ctx.beginPath();ctx.roundRect(-16,-61,32,64,10);ctx.fill()
 ctx.beginPath();ctx.roundRect(-14,-59,28,56,8);ctx.fillStyle=palette(ctx,-14,0,14,0,[[0,'#0b0e16'],[.39,'#46505b'],[.67,'#252936'],[1,'#10131c']]);ctx.fill()
 ctx.save();ctx.clip();ctx.strokeStyle='#a3a09a99';ctx.lineWidth=.65
 for(let yy=-55;yy<-24;yy+=4){ctx.beginPath();ctx.moveTo(-13,yy);point(ctx,15,yy-3);ctx.stroke()}
 ctx.restore()
 ctx.fillStyle='#ead39c';ctx.fillRect(-15,-19,30,3)
 ctx.restore()
}

export function drawGraphicNovelDesk(ctx:Ctx,illustratedPlacement=false){
 ctx.save()
 ctx.fillStyle=palette(ctx,0,382,0,540,[[0,'#092630'],[.25,'#071821'],[1,'#030810']])
 ctx.beginPath();ctx.moveTo(0,366);ctx.quadraticCurveTo(484,399,960,366);point(ctx,960,H);point(ctx,0,H);ctx.closePath();ctx.fill()
 const top=new Path2D()
 top.moveTo(0,361);top.quadraticCurveTo(469,321,960,361);top.lineTo(960,425);top.quadraticCurveTo(480,475,0,425);top.closePath()
 ctx.fillStyle=palette(ctx,0,348,0,447,[[0,'#121e30'],[.23,'#22384a'],[.38,'#354959'],[.56,'#101e2a'],[.74,'#203948'],[1,'#10313a']]);ctx.fill(top)
 ctx.save();ctx.clip(top)
 for(const [x,color] of [[112,'#078e8c'],[312,'#b08351'],[472,'#55d1c6'],[748,'#a96f3f'],[837,'#0c9d91']] as const){
  const reflection=ctx.createRadialGradient(x,407,0,x,407,73)
  reflection.addColorStop(0,color+'99');reflection.addColorStop(1,color+'00')
  ctx.save();ctx.translate(x,407);ctx.scale(1,.37);ctx.translate(-x,-407)
  ctx.fillStyle=reflection;ctx.fillRect(x-75,333,150,148);ctx.restore()
 }
 ctx.fillStyle='#b6e5df32';ctx.fillRect(0,394,W,1)
 ctx.restore()
 ctx.strokeStyle=palette(ctx,0,0,W,0,gold);ctx.lineWidth=4;ctx.stroke(top)
 ctx.beginPath();ctx.moveTo(0,434);ctx.quadraticCurveTo(480,484,960,434)
 ctx.strokeStyle='#138783';ctx.lineWidth=12;ctx.stroke();ctx.strokeStyle='#7df6e4';ctx.lineWidth=3;ctx.stroke()
 ctx.beginPath();ctx.moveTo(0,445);ctx.quadraticCurveTo(480,491,960,445);ctx.strokeStyle='#124550';ctx.lineWidth=2;ctx.stroke()
 ctx.fillStyle='#62b9b145';ctx.textAlign='center';ctx.font='700 9px system-ui';ctx.fillText('U P F R O N T   S T U D I O',W/2,503)
 mic(ctx,242,395,-1);mic(ctx,illustratedPlacement?729:622,395,1)
 const tablet=new Path2D();tablet.moveTo(414,357);tablet.lineTo(552,357);tablet.lineTo(568,404);tablet.lineTo(392,404);tablet.closePath()
 ctx.fillStyle=palette(ctx,0,356,0,407,[[0,'#0f3b44'],[.62,'#101f2c'],[1,'#27706e']]);ctx.fill(tablet)
 ctx.lineWidth=2;ctx.strokeStyle=palette(ctx,392,0,571,0,gold);ctx.stroke(tablet)
 ctx.fillStyle='#63c3bb';ctx.font='italic 700 11px Georgia';ctx.textAlign='center';ctx.fillText('UPFRONT 360°',482,385)
 ctx.restore()
}
