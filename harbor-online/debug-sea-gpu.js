function createSeaGpu(){
 const surface=document.createElement('canvas');
 surface.width=c.width;surface.height=c.height;
 const gl=surface.getContext('webgl2',{failIfMajorPerformanceCaveat:true,alpha:true,antialias:false,depth:false,stencil:false,premultipliedAlpha:true});
 if(!gl)return null;
 const program=gl.createProgram();
 function compile(type,source){
  const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(program,shader);
 }
 compile(gl.VERTEX_SHADER,`#version 300 es
 precision highp float;
 in vec2 uv;
 uniform mat3 screenTransform;
 uniform vec4 camera; // world X/Z and camera direction
 uniform vec4 view; // horizon, boat row, perspective offset, overhead flag
 uniform vec3 swell; // time, sea state, observer height
 uniform sampler2D coastMap;
 out vec3 waterPos;
 void main(){
  float row=mix(view.x,285.,uv.y);
  bool overhead=view.w>.5;
  float d=(view.y-view.x)*view.z/max(.2,row-view.x);
  float forward=overhead?(view.y-row)/1.5:d-view.z;
  float lateral=(uv.x-.5)*480.*(overhead?1./1.5:d/175.);
  vec2 p=camera.xy+camera.zw*lateral+vec2(-camera.w,camera.z)*forward;
  float t=swell.x,k=swell.y;
  float phase=dot(p,vec2(.058,.091))-t*1.04+.36*sin(dot(p,vec2(.018,-.032))+t*.16);
  float s=sin(phase);
  float h=(.14+.72*k)*(.82+.18*sin(dot(p,vec2(.022,.012))-t*.24))*(s+.18*(2.*s*s-1.))
   +(.035+.15*k)*sin(dot(p,vec2(.19,-.095))+t*.96)+.18*k*sin(dot(p,vec2(.037,.061))-t*.71);
  float q=textureLod(coastMap,(p+512.)/1024.,0.).r*128.-48.;
  if(!overhead)row-=(h*smoothstep(1.,16.,q)-swell.z)*175./d;
  waterPos=vec3(p,overhead?1.:d);
  float w=overhead?1.:d;
  vec3 pixel=screenTransform*vec3(uv.x*480.,row,1.);
  gl_Position=vec4((pixel.x/240.-1.)*w,(1.-pixel.y/135.)*w,0.,w);
 }`);
 compile(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 in vec3 waterPos;
 uniform vec4 sunLight; // east, up, north, direct intensity
 uniform vec4 camera;
 uniform vec3 skyGlow; // twilight and night factors
 uniform vec3 swell;
 uniform vec4 view;
 uniform sampler2D coastMap;
 out vec4 color;
 void main(){
  vec2 p=waterPos.xy;float d=waterPos.z,t=swell.x,k=swell.y;
  float q=texture(coastMap,(p+512.)/1024.).r*128.-48.;
  float phase=dot(p,vec2(.058,.091))-t*1.04+.36*sin(dot(p,vec2(.018,-.032))+t*.16);
  float crest=sin(phase),crossWave=sin(dot(p,vec2(.19,-.095))+t*.96);
  float fine=(1.-smoothstep(.16,1.8,max(fwidth(p.x),fwidth(p.y))))*sin(dot(p,vec2(.32,.59))-t*1.17+crossWave);
  float slope=cos(phase)*(.035+.17*k)+.055*k*crossWave+.055*fine;
  vec3 rgb=mix(vec3(.16,.48,.52),vec3(.07,.26,.38),smoothstep(100.,400.,length(p)));
  rgb=mix(vec3(.59,.79,.68),rgb,smoothstep(0.,28.,q));
  rgb+=smoothstep(1.,14.,q)*(vec3(.025,.05,.055)*crest-slope*.17+.03*(1.-smoothstep(.02,.24,abs(slope+.14))));
  float foam=smoothstep(1.35-.14*k,1.54-.14*k,crest+.19*crossWave+.045*fine)*smoothstep(4.,12.,q);
  rgb=mix(rgb,vec3(.75,.85,.82),foam*.68);
  float tide=q+.85*sin(t*1.7+p.y*.2);
  rgb=mix(vec3(.9,.95,.84),rgb,smoothstep(.4,2.6,tide));
  rgb=mix(vec3(.88,.77,.52)+.018*sin(p.x*.34+p.y*.43),rgb,smoothstep(-.6,.45,tide));
  float storm=smoothstep(1.6,3.,k);
  rgb=mix(rgb,vec3(.18,.23,.28),storm*.30);
  rgb=mix(rgb,vec3(.55,.61,.62),smoothstep(140.,720.,d)*.86);
  vec2 fromEye=p-camera.xy+vec2(-camera.w,camera.z)*view.z;
  vec3 eye=normalize(vec3(-fromEye.x,view.w>.5?1000.:max(1.,(view.y-view.x)*view.z/175.+swell.z),-fromEye.y));
  float forwardGlow=pow(max(0.,dot(normalize(fromEye+vec2(.00001)),normalize(sunLight.xz+vec2(.00001)))),5.);
  float wet=smoothstep(.5,4.,tide);
  float farBand=view.w>.5?0.:smoothstep(25.,210.,d);
  float twilightBand=wet*skyGlow.x*(.20+.80*forwardGlow)*(.12+.84*farBand);
  rgb=mix(rgb,mix(vec3(.94,.62,.39),vec3(.93,.38,.20),skyGlow.z),twilightBand);
  rgb+=wet*vec3(.072,.105,.105)*max(0.,sunLight.y)*sunLight.w;
  vec2 grad=vec2(.058,.091)*cos(phase)*(.14+.72*k)+vec2(.19,-.095)*cos(dot(p,vec2(.19,-.095))+t*.96)*(.035+.15*k);
  grad+=vec2(.09,.14)*fine+.06*vec2(cos(p.y*.63-t*.85),sin(p.x*.51+t*.76));
  vec3 normal=normalize(vec3(-grad.x,1.,-grad.y)),halfway=normalize(eye+sunLight.xyz);
  float spec=pow(max(dot(normal,halfway),0.),mix(180.,65.,k/3.));
  rgb+=vec3(1.,.65,.28)*spec*sunLight.w*wet*(.38+.76*skyGlow.x);
  color=vec4(rgb,1.);
 }`);
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const cols=112,rows=96,verts=[],indices=[];
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++)verts.push(i/cols,Math.pow(j/rows,1.45));
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=j*(cols+1)+i,b=a+cols+1;indices.push(a,b,a+1,b,b+1,a+1)}
 for(const [target,data] of [[gl.ARRAY_BUFFER,new Float32Array(verts)],[gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices)]]){
  gl.bindBuffer(target,gl.createBuffer());gl.bufferData(target,data,gl.STATIC_DRAW)
 }
 const attr=gl.getAttribLocation(program,'uv');gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
 const shore=new Uint8Array(1024*1024);shore.fill(255);
 for(const [bx,bz,rx,rz] of beaches)for(let j=Math.floor(bz-rz-55);j<=bz+rz+55;j++)for(let i=Math.floor(bx-rx-55);i<=bx+rx+55;i++)
  shore[(j+512)*1024+i+512]=Math.round(clamp((shoreDistance(i+.5,j+.5)+48)/128,0,1)*255);
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,1024,1024,0,gl.RED,gl.UNSIGNED_BYTE,shore);
 for(const param of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,param,gl.LINEAR);
 for(const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE);
 const loc=n=>gl.getUniformLocation(program,n),camera=loc('camera'),view=loc('view'),swell=loc('swell');
 // Keep WebGL on its own compositor layer. Copying it into a 2D canvas can
 // force the browser to wait for GPU completion on every input frame.
 surface.id='harborSea';surface.setAttribute('aria-hidden','true');
 surface.style.cssText='position:absolute;inset:0;width:100%;height:auto;pointer-events:none';
 c.before(surface);c.style.position='relative';
 const sunLoc=loc('sunLight'),glowLoc=loc('skyGlow');
 const transform=loc('screenTransform'),matrix=new Float32Array(9);matrix[8]=1;
 // Only thin out the sea layer when sustained frame intervals exceed 20 ms.
 let quality=1,windowStart=0,previous=0,frames=0,slow=0,fastWindows=0;
 return function(top,helm,H,cy,co,si){
  if(gl.isContextLost())return false;
  const now=performance.now(),gap=now-previous;previous=now;
  if(!windowStart||gap>200){windowStart=now;frames=slow=fastWindows=0}
  frames++;if(gap>20)slow++;
  if(now-windowStart>=1800){
   if(slow>frames*.25){quality=Math.max(.65,quality-.15);fastWindows=0}
   else if(slow<frames*.03 && ++fastWindows>=4){quality=Math.min(1,quality+.15);fastWindows=0}
   else if(slow>=frames*.03)fastWindows=0;
   windowStart=now;frames=slow=0
  }
  const width=Math.round(c.width*quality/16)*16;
  if(surface.width!==width){
   surface.width=width;surface.height=width*9/16;gl.viewport(0,0,width,surface.height)
  }
  const m=g.getTransform(),scale=c.width/480;
  matrix[0]=m.a/scale;matrix[1]=m.b/scale;matrix[3]=m.c/scale;matrix[4]=m.d/scale;
  matrix[6]=m.e/scale;matrix[7]=m.f/scale;gl.uniformMatrix3fv(transform,false,matrix);
  gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform4f(camera,x,z,co,-si);gl.uniform4f(view,top?0:H,cy,helm?8.4:32,+top);
  const sky=sunParams(),light=twilight(sky),alt=sky.sun.alt,az=sky.sun.az;
  gl.uniform4f(sunLoc,Math.cos(alt)*Math.sin(az),Math.sin(alt),Math.cos(alt)*Math.cos(az),light.direct);
  gl.uniform3f(glowLoc,light.ember,sky.night,+light.evening);seaSunDrawn=true;
  gl.uniform3f(swell,t,seaState,helm?hullLift*.78:0);gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
  g.clearRect(0,top?0:H,480,270-(top?0:H));return true;
 }
}
let seaGpu,classicWater=localStorage.harborDebugClassic==='1';
