"""Apply the experimental sea surface and hull response to the debug build only."""
from pathlib import Path

def apply(game):
    def between(start,end,replacement):
        nonlocal game
        a=game.index(start)
        b=game.index(end,a)
        game=game[:a]+replacement+game[b:]

    between('     // Intersect the view ray','     let r=43', '''     const wet=clamp((q-1)/15,0,1);
     const wx=X,wz=Z,phase=swellPhase(X,Z),w=waveHeight(X,Z);
     const slope=Math.cos(phase)*(.035+.17*seaState)+Math.cos(X*.19-Z*.095+t*.96)*seaState*.055;
''')
    game=game.replace(' for(let row=first;row<135;row++){',''' const silhouette=new Int16Array(240).fill(135);
 // Scan outward from the boat. Each near ridge hides lower samples behind it.
 for(let row=134;row>=first;row--){''')
    between('     const i=(row*240+col)*4;', '\n   }', '''     const observer=helm?hullLift*.78:0;
     const heightPixels=top?0:(w*wet-observer)*87.5/depth;
     const yPixel=row===first?first:clamp(Math.round(row-heightPixels),first,135);
     for(let yPixelOut=yPixel;yPixelOut<silhouette[col];yPixelOut++){
       const i=(yPixelOut*240+col)*4;data[i]=r+light;data[i+1]=green+light;data[i+2]=blue+light;data[i+3]=255;
     }
     silhouette[col]=Math.min(silhouette[col],yPixel);''')
    between('function swellPhase(', 'function tick(now)', '''function swellPhase(X,Z){
 return X*.058+Z*.091-t*1.04+.36*Math.sin(X*.018-Z*.032+t*.16)
}
function waveHeight(X,Z){
 const phase=swellPhase(X,Z),s=Math.sin(phase);
 const packet=.82+.18*Math.sin(X*.022+Z*.012-t*.24);
 return (.14+.72*seaState)*packet*(s+.18*(2*s*s-1))+
        (.035+.15*seaState)*Math.sin(X*.19-Z*.095+t*.96)+
        .18*seaState*Math.sin(X*.037+Z*.061-t*.71);
}
function waveLoad(){
 const sx=Math.sin(yaw),sz=Math.cos(yaw),length=6+save.boat,beam=2+.4*save.boat;
 const bow=waveHeight(x+sx*length,z+sz*length),stern=waveHeight(x-sx*length,z-sz*length);
 const starboard=waveHeight(x+sz*beam,z-sx*beam),portHeight=waveHeight(x-sz*beam,z+sx*beam);
 const shelter=clamp((range()-18)/95,0,1),stability=[1,.78,.62][save.boat-1];
 return {strength:shelter*(.58+seaState*.67)*stability,crest:Math.cos(swellPhase(x,z)),
   level:shelter*(bow+stern+starboard+portHeight)*.25,
   bowSlope:(bow-stern)/(2*length),sideSlope:(starboard-portHeight)/(2*beam),
   response:shelter*stability};
}
let hullRoll=0,hullLift=0,liftSpeed=0,hullTrim=0,turnRate=0,courseYaw=0;
let pitchVelocity=0,rollVelocity=0;
function rideWave(dt,load){
 if(!dt)return;
 const pitchTarget=Math.atan(load.bowSlope)*load.response;
 const rollTarget=-Math.atan(load.sideSlope)*load.response;
 liftSpeed+=(12*(load.level-hullLift)-4.8*liftSpeed)*dt;
 pitchVelocity+=(15*(pitchTarget-hullTrim)-4.4*pitchVelocity)*dt;
 rollVelocity+=(9*(rollTarget-hullRoll)-2.8*rollVelocity)*dt;
 hullLift+=liftSpeed*dt;hullTrim+=pitchVelocity*dt;hullRoll+=rollVelocity*dt;
}
''')
    game=game.replace('hullTrim*5.4-hullLift*2,-12,12','hullTrim*105,-22,22').replace('-.085,.085','-.19,.19').replace('hullTrim*3,-8,8','hullTrim*29,-8,8')
    game=game.replace('speed-=dt*load.strength*load.bowSlope*flow*5.2','speed-=dt*load.response*load.bowSlope*flow*20')
    game=game.replace('helm?2.8:32','helm?8.4:32')
    game=game.replace('hullTrim*105,-22,22','hullTrim*142+liftSpeed*1.1,-32,32')
    game=game.replace('153+clamp(liftSpeed*.32,-3,3)','153+clamp(-liftSpeed*1.15+seatOffset,-9,9)')
    game=game.replace('g.scale(1.13,1.13)','g.scale(1.24,1.24)')
    game=game.replace('g.scale(1.035,1.035)','g.scale(1.08,1.08)')
    between('let slamCool=', 'function swellPhase(', Path(__file__).with_name('debug-impact.js').read_text(encoding='utf-8-sig')+'\n')
    game=game.replace('weatherLayer();g.restore();let bob','if(helm)drawBowWash();weatherLayer();g.restore();let bob')
    # Sample water at the scene canvas resolution. Subpixel depth slices near the
    # horizon keep one distant sample from painting a whole band across the bay.
    start=game.index("const water=document.createElement")
    end=game.index("const artData=",start)
    sea=game[start:end]
    # CPU fallback samples at 240x135; the GPU path has its own framebuffer.
    a=sea.index('       const ripple=')
    b=sea.index('       r+=(190',a)
    sea=sea[:a]+'''       // Small wind ripples only contribute while their wavelength is resolved.
       const detail=top?1:clamp((115-depth)/90,0,1);
       const ridge=Math.sin(wx*.78+wz*.49-t*1.32+.85*cross);
       const capillary=Math.sin(wx*1.22-wz*.82+t*1.46+.65*ridge);
       const ripple=(ridge+.45*capillary)*detail;
       const normal=slope+.13*ripple;
       const glint=Math.max(0,1-Math.abs(normal+.20)*8);
       light+=(ripple*(3+2*seaState)+glint*glint*14*detail)*wet;
       const backlight=Math.max(0,-slope)*wet;
       green+=backlight*16;blue+=backlight*12;
       const spill=Math.sin(phase)+.22*cross+.11*ripple-(1.32-.17*seaState);
       const foam=clamp(spill*3.1,0,.88)*wet;
'''+sea[b:]
    gpu=Path(__file__).with_name('debug-sea-gpu.js').read_text(encoding='utf-8-sig')
    sea=sea.replace(' const first=top?', """ if(seaGpu===undefined){
  try{seaGpu=createSeaGpu()}catch(error){console.warn(error);seaGpu=null}
 }
 if(seaGpu && seaGpu(top,helm,H,cy,co,si))return;
 const first=top?""")
    classic=Path(__file__).with_name('debug-classic-sea.js').read_text(encoding='utf8')
    sea=sea.replace(' if(seaGpu===undefined)', ' if(classicWater)return drawClassicSea(top,helm,H,cy,co,si);\n if(seaGpu===undefined)')
    game=game[:start]+gpu+classic+sea+game[end:]
    game=game.replace('let save={', """function fitScene(){
 const width=Math.max(480,Math.min(1440,Math.round(c.clientWidth*Math.min(devicePixelRatio,1.5)/16)*16));
 if(c.width!==width){c.width=width;c.height=width*9/16}
 g.setTransform(width/480,0,0,width/480,0,0);
}
fitScene();new ResizeObserver(fitScene).observe(c);
let nextLedgerPaint=0;
let save={""",1)
    game=game.replace("else render();for(const id", """else render();
 if(now<nextLedgerPaint){requestAnimationFrame(tick);return}
 nextLedgerPaint=now+100;
 for(const id""")
    # Raster effects outside the transformed camera rectangle must not leak
    # through from the previous frame when the wheelhouse rolls.
    game=game.replace('function render(){usedLabels=0;', "function render(){g.fillStyle='#263f4a';g.fillRect(0,0,480,270);usedLabels=0;")
    game=game.replace('node.hidden=false;node.textContent=value;', 'node.hidden=false;if(node.textContent!==String(value))node.textContent=value;')
    return game
