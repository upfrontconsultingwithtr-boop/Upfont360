export const signatureLayout=Object.freeze({
 preset:'signature',mood:'signature',prop:'desk',propX:0,
 aX:-.55,aZ:.10,bX:.55,bZ:.07,angle:3,height:1.63,distance:2.80,lens:37,focus:'ensemble'
})
const palette={teal:0x25ddc8,amber:0xffc778,gold:0xb77935,obsidian:0x0d1822,tealGlass:0x0d353b}
function wordmark(THREE){
 const tile=document.createElement('canvas');tile.width=1024;tile.height=640
 const g=tile.getContext('2d')
 const panel=(x,y,w,h,r)=>{g.beginPath();g.roundRect(x,y,w,h,r)}
 const vignette=g.createLinearGradient(0,0,0,tile.height);vignette.addColorStop(0,'#123947f2');vignette.addColorStop(1,'#071822f2')
 panel(22,27,980,580,52);g.fillStyle=vignette;g.fill()
 const bloom=g.createRadialGradient(508,356,10,508,356,485);bloom.addColorStop(0,'#15939037');bloom.addColorStop(1,'#16415600')
 g.fillStyle=bloom;g.fill()
 g.strokeStyle='#62e2dba0';g.lineWidth=3;g.stroke()
 g.strokeStyle='#57bdcf2a';g.lineWidth=1;panel(37,43,950,548,42);g.stroke()
 for (let y=66;y<562;y+=12){g.fillStyle=y%24===0?'#46b4b41e':'#5cebdc0d';g.fillRect(78,y,868,1)}
 g.textAlign='center';g.lineJoin='round'
 g.font='600 119px system-ui';g.shadowColor='#b9eee455';g.shadowBlur=13;g.fillStyle='#edf5e7';g.fillText('UPFRONT',512,214)
 g.shadowColor='#2ce9de9c';g.shadowBlur=25;g.font='700 235px system-ui';g.fillStyle='#76fcf0';g.fillText('360°',512,450)
 g.shadowBlur=0;g.font='550 38px system-ui';g.fillStyle='#f2ce9c';g.fillText('WITH TIFF & RECO',512,529)
 g.fillStyle='#edbc7d';g.fillRect(88,123,72,4);g.fillRect(864,123,72,4)
 g.fillStyle='#80fae1';g.fillRect(88,507,48,3);g.fillRect(888,507,48,3)
 const tex=new THREE.CanvasTexture(tile);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4
 return new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,alphaTest:.18})
}
// Single static texture for the distant skyline; the physical mullions,
// sign and practical lights still have parallax and stay in the room.
function distantCity(T){
 const c=document.createElement('canvas');c.width=1536;c.height=768
 const g=c.getContext('2d')
 const grad=g.createLinearGradient(0,0,0,c.height)
 grad.addColorStop(0,'#080f21');grad.addColorStop(.61,'#14263b');grad.addColorStop(1,'#22394a')
 g.fillStyle=grad;g.fillRect(0,0,1536,768)
 const shine=g.createRadialGradient(865,520,40,865,520,830)
 shine.addColorStop(0,'#68759135');shine.addColorStop(1,'#15202700')
 g.fillStyle=shine;g.fillRect(0,0,1536,768)
 let seed=19731
 const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 function layer(start,rise,hues,sharp){
  let x=-40
  while(x<1556){
   const w=22+r()*54,h=56+r()*rise,y=start-h;
   g.fillStyle=hues[Math.floor(r()*hues.length)]
   g.fillRect(x,y,w,h+768-start)
   if(r()>.68)g.fillRect(x+w*.23,y-5-r()*13,w*.41,20)
   for(let j=y+10;j<start;j+=8+4*sharp)for(let i=x+4;i<x+w-5;i+=6+5*sharp){
    if(r()<.68)continue
    const warm=r()>.55,alpha=(.18+r()*.36)*sharp
    g.fillStyle=warm?`rgba(241,182,126,${alpha})`:`rgba(148,197,229,${alpha})`
    const size=2+r()*(1.6+sharp)
    g.globalAlpha=.43;g.fillRect(i-1,j-1,size+2,4);g.globalAlpha=1
    g.fillRect(i,j,size,2)
   }
   x+=w+3+r()*13
  }
 }
 layer(675,250,['#17283b','#1b3043','#1a2b41'],.57)
 layer(748,245,['#0d1929','#122234','#101d2a','#122031'],.9)
 // Very soft pane tint, not high-contrast pattern behind the talent.
 const veil=g.createLinearGradient(0,144,1536,768)
 veil.addColorStop(0,'#15254a15');veil.addColorStop(.64,'#101f3322');veil.addColorStop(1,'#1b476323')
 g.fillStyle=veil;g.fillRect(0,0,1536,768)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 return new T.MeshBasicMaterial({map:tex})
}
export function buildSignature({THREE,group,box,column,sphere,mesh,mat,glass}){
 const p=palette
 box(group,20,5,.24,mat(0x0a1a23),0,2.24,-4.67)
 // Windows, skyline and practicals stay in 3D so angles do not move the room.
 const windowZ=-4.34
 mesh(group,new THREE.PlaneGeometry(9.05,4.32),distantCity(THREE),-1.79,2.29,windowZ-.12)
 for(let i=-8;i<=4;i++){
  const x=i*1.06
  box(group,.047,4.4,.16,mat(0x1b303e,.5,.25),x,2.31,windowZ)
 }
 for(const y of [.54,4.14])box(group,11,.08,.26,mat(p.obsidian,.4,.27),-.6,y,windowZ+.11)
 for(const x of [-3.7,-1.42,3.63,4.36]){
  box(group,.10,4.0,.25,mat(0x71583f,.45,.40),x,2.01,-3.27)
  box(group,.035,3.93,.036,glass(0x28a6a1),x-.046,2.01,-3.10)
 }
 const bezel=box(group,2.30,.042,.14,glass(0x388988),2.04,1.99,-3.32)
 bezel.rotation.y=-.10
 const logo=mesh(group,new THREE.PlaneGeometry(2.58,1.56),wordmark(THREE),2.04,1.99,-3.19)
 logo.rotation.y=-.1;logo.castShadow=false
 // A low, warm light strip gives the desk a practical source of reflection.
 box(group,12,.049,.09,glass(0xc68d4f),0,.73,-3.07)
 box(group,12,.028,.087,glass(p.teal),0,.64,-3.05)
}
function deskDisplay(T){
 const panel=document.createElement('canvas');panel.width=640;panel.height=330
 const c=panel.getContext('2d')
 const shade=c.createLinearGradient(0,0,640,330);shade.addColorStop(0,'#0b4953');shade.addColorStop(1,'#0b212e')
 c.fillStyle=shade;c.fillRect(0,0,640,330)
 c.strokeStyle='#589e9d';c.lineWidth=2;c.strokeRect(9,9,622,312)
 c.fillStyle='#b9ebe4';c.font='500 22px system-ui';c.fillText('STUDIO MONITOR',28,53);c.fillStyle='#88d5c8';c.fillText('READY',535,53)
 c.fillStyle='#5096924a'
 for(let y=100;y<290;y+=34)c.fillRect(24,y,592,1)
 for(let x=24;x<630;x+=44)c.fillRect(x,86,1,202)
 for(let i=0;i<84;i++){
  const amp=8+53*Math.abs(Math.sin(i*.37)*Math.cos(i*.91))+21*(.5+.5*Math.cos(i/6))
  c.fillStyle=i%11===0?'#a0a180':'#5fb8b5'
  c.fillRect(30+i*7,190-amp,2,amp*2)
 }
 const t=new T.CanvasTexture(panel);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return new T.MeshBasicMaterial({map:t})
}
export function signatureDesk({THREE,group,box,column,sphere,mesh,mat,glass}){
 const p=palette
 box(group,2.49,.11,.79,mat(0x18303b,.28,.41),0,.91,1.02)
 box(group,2.36,.022,.67,mat(0x102731,.23,.45),0,.975,1.016)
 box(group,2.38,.017,.025,glass(0x23716c),0,.982,1.365)
 for(const side of [-1,1]){
   box(group,.018,.017,.64,glass(0x326966),side*1.18,.982,1.02)
   const slate=box(group,.36,.004,.22,mat(0x3f5158,.48,.22),side*.49,.989,1.19);slate.rotation.y=side*.16
 }
 box(group,2.49,.034,.04,glass(p.teal),0,.87,1.42)
 box(group,2.48,.022,.039,glass(p.amber),0,.933,1.42)
 for(const x of [-.94,.94])box(group,.13,.84,.45,mat(p.obsidian,.4,.25),x,.39,1.00)
 for(const sign of [-1,1]){
  const x=.76*sign, z=1.02
  column(group,.12,.13,.033,mat(0x141c24,.32,.4),x,.986,z)
  const arm=column(group,.022,.027,.30,mat(p.gold,.3,.7),x,1.12,z)
  arm.rotation.z=sign*.32
  const mike=sphere(group,.070,mat(0x20252a,.71),x-sign*.049,1.32,z,1,1.78,1)
  mike.rotation.z=sign*.38
  const ring=column(group,.067,.069,.028,mat(p.gold,.37,.6),x-sign*.032,1.255,z)
  ring.rotation.z=sign*.38
  const cup=.96*sign
  column(group,.07,.055,.145,mat(0x10171a,.23,.35),cup,1.027,1.28)
  column(group,.071,.071,.016,mat(p.gold,.34,.62),cup,1.10,1.28)
  for(let i=-1;i<=1;i++){const o=box(group,.013,.035-(Math.abs(i)*.009),.012,glass(p.amber),cup+i*.017,1.035,1.344);o.rotation.z=i*.18}
 }
 const tablet=box(group,.57,.36,.041,mat(0x173336,.37,.45),0,1.062,1.06)
 tablet.rotation.x=-.56
 const monitor=mesh(group,new THREE.PlaneGeometry(.54,.33),deskDisplay(THREE),0,1.069,1.084)
 monitor.rotation.x=-.56
 const trim=box(group,.56,.017,.012,glass(p.amber),0,1.214,.966);trim.rotation.x=-.56
}
