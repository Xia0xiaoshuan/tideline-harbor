let previousBowGap=null,impactAge=10,impactPower=0,seatOffset=0,seatVelocity=0;
function updateImpact(dt,load){
 if(!dt)return;
 impactAge+=dt;
 const reach=6+save.boat;
 const bowWater=waveHeight(x+Math.sin(yaw)*reach,z+Math.cos(yaw)*reach);
 const gap=bowWater*load.response-hullLift-reach*Math.sin(hullTrim);
 const closing=previousBowGap===null?0:(gap-previousBowGap)/dt;
 if(previousBowGap!==null&&previousBowGap<=0&&gap>0&&closing>.32&&speed>3&&load.response>.18&&impactAge>.65){
  impactPower=clamp(closing*.23*Math.min(speed/10,1.4),.09,1);
  impactAge=0;seatVelocity+=impactPower*52;speed*=1-impactPower*.045;
  if(cam===2&&audio?.state==='running'){
   const osc=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;
   osc.frequency.setValueAtTime(88,now);osc.frequency.exponentialRampToValueAtTime(32,now+.18);
   gain.gain.setValueAtTime(.09*impactPower,now);gain.gain.exponentialRampToValueAtTime(.0001,now+.23);
   osc.connect(gain);gain.connect(audio.destination);osc.start(now);osc.stop(now+.24);
  }
 }
 previousBowGap=gap;
 seatVelocity+=(-52*seatOffset-8*seatVelocity)*dt;seatOffset+=seatVelocity*dt;
}
// Two sheets peel outward from the bow and settle back below the sill.
function drawBowWash(){
 const u=impactAge/.78;
 if(u>=1)return;
 const lift=Math.sin(Math.PI*Math.pow(u,.67))*impactPower;
 g.save();g.globalAlpha=(1-u)*.85;
 for(const side of [-1,1]){
  const edge=[],lip=[];
  for(let j=0;j<=18;j++){
   const f=j/18,arch=Math.sin(f*Math.PI);
   const px=240+side*(10+f*102+u*(18+f*38));
   const py=171+8*f-lift*(16+arch*(43+4*Math.sin(11*f+u*4)));
   edge.push([px,py]);lip.push([px,py+1+arch*2]);
  }
  poly([...edge,[edge[18][0],190],[edge[0][0],190]],'#61999d');
  poly([...edge,...lip.reverse()],'#d6e4d9');
 }
 g.restore()
}
