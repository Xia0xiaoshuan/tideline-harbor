function drawClassicSea(top,helm,H,cy,co,si){
 const first=top?0:Math.ceil(H/2);
 const data=pixels.data;
 for(let row=first;row<135;row++){
   const depth=top?0:(cy-H)*(helm?8.4:32)/Math.max(1,row*2+1-H);
   const v=top?(cy-row*2)/1.5:depth-(helm?8.4:32);
   const step=top?2/1.5:depth*2/175;
   let X=x+v*si-120*step*co,Z=z+v*co+120*step*si;
   for(let col=0;col<240;col++,X+=step*co,Z-=step*si){
     const q=shoreDistance(X,Z),dist=Math.sqrt(X*X+Z*Z),o=clamp((dist-115)/260,0,1);
     const phase=X*.09+Z*.14-t*1.8,w=Math.sin(phase+.55*Math.sin(Z*.075))+0.38*Math.sin(X*.21-Z*.12+t*.9);
     let r=48-20*o,green=132-60*o,blue=141-30*o;
     let light=w*(4+11*o+5*seaState);
     if(q<28){
       let k=clamp(q/28,0,1);r=160+(r-160)*k;green=202+(green-202)*k;blue=173+(blue-173)*k;
       const caustic=Math.sin(X*.65+t*.8+Math.sin(Z*.43))+Math.cos(Z*.69-t*.55+Math.sin(X*.49));
       if(Math.abs(caustic)<.14)light+=13*(1-k);
       const rx=(X+10)%12,rz=(Z+7)%13;
       if(rx*rx+rz*rz<4&&q>2)light-=22*(1-k);
       const tide=q+Math.sin(t*1.7+Z*.2)*.85;
       if(tide<0){r=227;green=197;blue=132;light=Math.sin(Math.floor(X)*43+Math.floor(Z)*17)*5}
       else if(tide<1.05){r=232;green=246;blue=216;light=0}
       else if(tide<2.4){r=153;green=225;blue=207}
     }
     if(q< -2){
       const dune=Math.sin(X*.19+Z*.12+Math.sin(Z*.23))*Math.cos(Z*.16);
       light+=dune*8;r+=Math.min(-q,12)*.36;green+=Math.min(-q,12)*.22;
     }
     if(q>3 && (top||depth<230)){
       const wavePhase=phase+.55*Math.sin(Z*.075);
       const band=Math.cos(wavePhase);
       const feather=.56+.44*Math.sin(X*.22-Z*.12+.8*Math.sin(Z*.21));
       if(Math.sin(wavePhase)>.55){
         const crest=clamp(1-Math.abs(band+.18)*3.8,0,1);
         const lace=.74+.26*Math.sin(X*.81-Z*.69+t*2.1);const foam=Math.min(.94,crest*feather*lace*(.62+.28*seaState))*clamp((q-2)/6,0,1);
         r+=(219-r)*foam;green+=(240-green)*foam;blue+=(222-blue)*foam;
         light-=clamp(1-Math.abs(band-.35)*3,0,1)*feather*13;
       }
     }
     if(!top&&depth>220){const haze=clamp((depth-220)/750,0,1)*.72;r+=(162-r)*haze;green+=(171-green)*haze;blue+=(169-blue)*haze;light*=1-haze}
     const i=(row*240+col)*4;data[i]=r+light;data[i+1]=green+light;data[i+2]=blue+light;data[i+3]=255;
   }
 }
 wg.putImageData(pixels,0,0);g.drawImage(water,0,first,240,135-first,0,2*first,480,270-2*first);
}
