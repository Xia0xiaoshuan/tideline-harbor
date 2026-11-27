const fishKeys=['mackerel','bream','marlin','bass','yellowfin','ribbon'];
// Game habitats, preferred hours, reference weight and fighting strength.
const fishGuide=[
 ['银鳞鲭','近岸浅湾',0,330,5,12,1,.7,13],
 ['赤背鲷','近海礁坡',70,520,10,18,1.7,1.1,17],
 ['星纹旗鱼','远洋深槽',480,850,12,20,4,2.1,32],
 ['花身鲈','港湾沿岸',0,280,16,7,1.4,.9,16],
 ['黄鳍金枪鱼','外海水道',240,850,4,11,3.2,1.8,27],
 ['银带鱼','深水沙洲',120,850,18,6,1.8,1.25,23]
];
const names=fishGuide.map(f=>f[0]),rates=fishGuide.map(f=>f[8]);
save.dayOrigin??=labNow(); // One simulated day takes eight minutes of the game clock.
function clockHour(){return ((5.75+(labNow()-save.dayOrigin)/20000)%24+24)%24}
function clockLabel(){const m=Math.floor(clockHour()*60);return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
function preferred(f,h){return f[4]<f[5]?h>=f[4]&&h<f[5]:h>=f[4]||h<f[5]}
function pickSpecies(distance,h){
 const weights=fishGuide.map(f=>distance>=f[2]&&distance<=f[3]?(preferred(f,h)?8:1):0);
 let n=Math.random()*weights.reduce((a,b)=>a+b,0);
 for(let i=0;i<weights.length;i++){n-=weights[i];if(n<0)return i}return 0
}
let fishSignal=null,hookPulse=-100,rodLoad=0,rodSpeed=0,castLabel='';
function updateSignal(){
 if(fishSignal&&t<fishSignal.end)return;
 let X,Z,r;
 do{r=40+Math.random()*(Math.min(839,save.boat*280-6)-40);const a=Math.random()*Math.PI*2;X=r*Math.sin(a);Z=r*Math.cos(a)}while(shoreDistance(X,Z)<15);
 fishSignal={X,Z,i:pickSpecies(r,clockHour()),opens:t+7,end:t+50+Math.random()*15};
}
function signalLive(){return fishSignal&&t>=fishSignal.opens&&t<fishSignal.end}
function signalText(){if(!fishSignal)return '搜索鱼讯';return (signalLive()?'珍稀鱼群 · ':'鱼群预警 · ')+names[fishSignal.i]+' · '+Math.ceil((signalLive()?fishSignal.end:fishSignal.opens)-t)+' 秒'}
function drawSignal(ctx,ax,az){
 if(!fishSignal)return;
 const px=ax(fishSignal.X),py=az(fishSignal.Z);ctx.save();ctx.strokeStyle=signalLive()?'#fbd68f':'#9be0df';
 ctx.setLineDash(signalLive()?[]:[2,2]);ctx.beginPath();ctx.arc(px,py,6+Math.sin(t*3)*1.5,0,7);ctx.stroke();ctx.restore();
 ctx.fillStyle='#f7ddb0';ctx.fillText(signalText(),12,242);
}
// Equinox reference sky at 30 degrees north, using local apparent solar time.
function sunParams(){
 const rad=Math.PI/180, latitude=30*rad, obliquity=23.44*rad;
 const hours=5.75+(labNow()-save.dayOrigin)/20000;
 const sidereal=(hours-12)*Math.PI/12;
 const elongation=2*Math.PI*(.25+hours/(24*29.53059));
 function body(ra,dec){
  const H=sidereal-ra, cd=Math.cos(dec),sd=Math.sin(dec);
  const east=-cd*Math.sin(H),north=sd*Math.cos(latitude)-cd*Math.cos(H)*Math.sin(latitude);
  const up=sd*Math.sin(latitude)+cd*Math.cos(H)*Math.cos(latitude);
  return {az:Math.atan2(east,north),alt:Math.asin(clamp(up,-1,1))};
 }
 const sun=body(0,0),moon=body(Math.atan2(Math.sin(elongation)*Math.cos(obliquity),Math.cos(elongation)),Math.asin(Math.sin(elongation)*Math.sin(obliquity)));
 return {sun,moon,lit:(1-Math.cos(elongation))/2,night:clamp((3*rad-sun.alt)/(15*rad),0,1)};
}
const skyMix=(a,b,f)=>a.map((c,i)=>Math.round(c+(b[i]-c)*f));
const skyRGB=c=>'rgb('+c.join(',')+')';
function twilight(s){
 const deg=s.sun.alt*180/Math.PI;
 const smooth=v=>{const k=clamp(v,0,1);return k*k*(3-2*k)};
 return {day:smooth((deg+8)/24),ember:smooth((deg+11)/9)*(1-smooth((deg-3)/17))*(1-.23*weather),
  evening:clockHour()>12, direct:smooth((deg+.27)/1.8)*(1-.30*weather)};
}
function sunPath(horizon,heading,bottom){
 const s=sunParams(),tw=twilight(s);
 if(!atRail&&!seaSunDrawn){
  const f=Math.max(0,Math.cos(s.sun.az-heading)),alpha=tw.ember*(.1+.53*f);
  const mist=g.createLinearGradient(0,horizon,0,horizon+48);
  mist.addColorStop(0,'rgba(239,116,72,'+alpha+')');mist.addColorStop(1,'rgba(239,116,72,0)');
  g.fillStyle=mist;g.fillRect(0,horizon,480,48);
 }
 for(const [body,solar,strength] of [[s.sun,true,1],[s.moon,false,s.lit*s.night]]){
  const a=body.az-heading,front=Math.cos(a);
  if(body.alt<-.008||front<.25||strength<.02)continue;
  const cx=240+175*Math.tan(a),dy=175*Math.tan(body.alt)/front;
  if(cx<-40||cx>520)continue;
  const radius=solar?7:2.8,cy=horizon-dy;
  g.save();g.beginPath();g.rect(-20,-30,520,horizon+30);g.clip();
  g.globalAlpha=strength*(1-.29*weather);g.fillStyle=solar?(tw.ember>.35?'#ffe6a1':'#fff9d8'):'#d7e4f0';
  g.beginPath();g.ellipse(cx,cy,radius,radius*(1-.18*tw.ember),0,0,7);g.fill();g.restore();
  if(solar&&seaSunDrawn)continue;
  const glint=sprites[solar?'sun-glint':'moon-glint'];
  if(!glint?.naturalWidth||weather===3||body.alt<=0)continue;
  g.save();
  for(let j=0;j<32;j++){
   const v=(j+.5)/32,y=horizon+2+v*v*(bottom-horizon);
   const spread=9+(y-horizon)*.56,reflect=Math.exp(-(((y-horizon-dy)/spread)**2)*.55);
   g.globalAlpha=strength*reflect*(.54-.15*weather)*(.65+.35*Math.sin(j*2.27+t*(1.15+v)));
   const w=3+v*31;g.drawImage(glint,cx-w*.5+Math.sin(j*4+t*.71)*v*9,y,w,.65+v*1.8);
  }
  g.restore();
 }
}
let seaSunDrawn=false;
function skyArt(heading,H){
 const s=sunParams(),tw=twilight(s),a=s.sun.az-heading;
 const facing=.5+.5*Math.cos(a);
 const zenith=skyMix([17,27,57],[120,183,221],tw.day);
 const upper=skyMix(zenith,tw.evening?[109,94,138]:[108,137,166],tw.ember*.7);
 const base=skyMix([42,51,79],[223,236,229],tw.day);
 const horizon=skyMix(base,tw.evening?[255,136,69]:[255,189,135],tw.ember*(.12+.8*facing*facing));
 const grad=g.createLinearGradient(0,-20,0,H);
 grad.addColorStop(0,skyRGB(upper));grad.addColorStop(.56,skyRGB(skyMix(upper,horizon,.32)));
 grad.addColorStop(.87,skyRGB(skyMix(upper,horizon,.78)));grad.addColorStop(1,skyRGB(horizon));
 g.fillStyle=grad;g.fillRect(-30,-40,540,H+41);
 const front=Math.cos(a),cx=240+175*Math.sin(a)/Math.max(.18,front);
 if(front>.1&&tw.ember>.001){
  const halo=g.createRadialGradient(cx,H,1,cx,H,106);
  halo.addColorStop(0,'rgba(255,226,161,'+.81*tw.ember+')');halo.addColorStop(.25,'rgba(255,177,98,'+.54*tw.ember+')');
  halo.addColorStop(1,'rgba(255,151,99,0)');g.fillStyle=halo;g.fillRect(-20,-25,520,H+26);
 }
 const cloud=sprites['cloud-bank'];
 if(cloud?.naturalWidth){
  const drift=((heading/(2*Math.PI)*960+t*.24)%960+960)%960;
  g.save();g.globalAlpha=.27+.21*tw.ember+.10*weather;
  for(let k=-1;k<=1;k++)g.drawImage(cloud,k*960-drift,-8,960,H*.91);
  g.restore()
 }
}
function fishFeedback(dt){
 const reel=mode==='搏鱼'&&keys.has(' ')&&!release,target=reel?clamp(tension/90,.16,1.1):0;
 rodSpeed+=(72*(target-rodLoad)-12*rodSpeed)*dt;rodLoad+=rodSpeed*dt;
}

let slackTime=0;
function followDirection(){
 // Lead the moving fish slightly. Near the middle, let the rod settle upright.
 const lead=lateral+.24*fishVelocity;
 return Math.abs(lead)<.19?0:Math.sign(lead)
}
function followQuality(){
 const error=Math.abs(rodSide-followDirection());
 return 1-clamp((error-.25)/1.5,0,1)
}
function followHint(){
 const side=followDirection(), cue=side<0?'← A 左跟竿':side>0?'D 右跟竿 →':'松开方向键回中';
 return cue+' · '+(tension<22?'线松了，按住收线':tension>=76?'张力高，跟竿并松开收线':followQuality()>.84?'跟稳了，可收线':'顺着鱼走')
}
