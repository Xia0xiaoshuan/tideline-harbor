let atRail=false;
const railCtx=el('railCanvas').getContext('2d');railCtx.scale(2,2);
function railRoute(open){
 if(atRail===open)return;
 atRail=open;keys.clear();el('railPage').hidden=!open;document.body.classList.toggle('atRail',open);
 (open?el('railInfo'):el('scene')).append(el('angler'));
 el('leave').hidden=open;
 if(open){el('backHelm').focus({preventScroll:true});window.scrollTo(0,0)}
 else el('openRail').focus({preventScroll:true})
}
el('openRail').onclick=()=>{if(!sailing||repairing()||chartOpen)return;railRoute(true)};
el('backHelm').onclick=()=>leaveStation();
function railButton(){
 if(mode==='航行'&&t<catchUntil)return;
 fish()
}
el('railAction').onclick=e=>{if(e.detail===0){if(mode==='搏鱼'){if(keys.has(' '))keys.delete(' ');else keys.add(' ')}else railButton()}};
for(const btn of el('railControls').querySelectorAll('button')){
 btn.onpointerdown=e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);
  if(btn.dataset.key)keys.add(btn.dataset.key);
  else if(mode==='搏鱼')keys.add(' ');else railButton()
 };
 btn.onlostpointercapture=()=>keys.delete(btn.dataset.key||' ');
 btn.onpointerup=btn.onpointercancel=()=>keys.delete(btn.dataset.key||' ')
}
function railWater(H){
 const sky=sunParams(),tw=twilight(sky),heading=yaw;
 const facing=Math.max(0,Math.cos(sky.sun.az-heading));
 const red=tw.ember*(tw.evening?.91:.56)*(.20+.80*facing);
 const noon=tw.day*(1-tw.ember)*(1-.2*weather);
 const deep=skyMix(skyMix([23,50,68],[30,99,112],1-sky.night),[56,137,146],noon);
 const far=skyMix(skyMix([101,159,167],[38,55,76],sky.night),tw.evening?[231,105,63]:[244,170,107],red);
 const band=g.createLinearGradient(0,H,0,270);
 band.addColorStop(0,skyRGB(far));band.addColorStop(.28,skyRGB(skyMix(deep,far,.45)));band.addColorStop(1,skyRGB(deep));
 g.fillStyle=band;g.fillRect(-20,H,520,300-H);
 g.save();g.strokeStyle=skyRGB(skyMix(far,[183,218,216],.28));
 for(let i=0;i<64;i++){
  const v=(i+.5)/64,Y=H+3+192*v*v,phase=i*2.39996+t*.35;
  const X=240+250*Math.sin(i*7.281+Math.sin(i*.71))+v*3*Math.sin(phase);
  const w=3+v*(13+9*Math.sin(i*1.4));
  g.globalAlpha=(.07+.10*v)*(.7+.3*Math.sin(phase));g.lineWidth=.5+v*.8;
  g.beginPath();g.moveTo(X-w,Y);g.quadraticCurveTo(X,Y-v*(1+seaState*.45),X+w,Y+.6*v*Math.sin(phase));g.stroke();
 }
 g.restore();seaSunDrawn=false;sunPath(H,heading,265)
}
function paintRail(){
 const old=g;g=railCtx;
 try{
  const idle=mode==='航行'&&t>=catchUntil;
  if(!idle)fishingPage();else{
   skyArt(yaw,76);railWater(76);el('spotName').textContent=port()?'港湾':'海上';
   el('stageName').textContent='准备抛竿';el('instruction').textContent=note&&t<until?note:'选好时机，点击抛竿。';
   el('strain').hidden=true;el('readout').textContent='';
  }
  const label=mode==='搏鱼'?'按住收线 · 松开卸力':mode==='等漂'?'扬竿':mode==='待抄'?'抄网':'抛竿';
  if(el('railAction').textContent!==label)el('railAction').textContent=label;
  el('railAction').disabled=mode==='起网'||t<catchUntil;
  const stamp=clockLabel()+'　'+skies[weather];if(el('railSky').textContent!==stamp)el('railSky').textContent=stamp;
 }finally{g=old}
}
