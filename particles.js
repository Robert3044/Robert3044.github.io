// Nine scenes share a single particle buffer and interpolate in world space.
(() => {
  'use strict';
  const canvas = document.querySelector('#cosmos');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const tau = Math.PI * 2;
  let seed = 733161;
  const random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
  const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(tau * random());
  const vertex = `
    precision highp float;
    attribute vec4 seed;
    attribute vec4 style;
    uniform vec2 viewport,center,look,spin,shock;
    uniform float time,scale,ratio,pulse,zoom;
    uniform vec3 original,mixScene,extraScene;
    varying vec3 tint;
    varying float type;
    const float pi=3.14159265359;
    mat2 turn(float a){ float s=sin(a), c=cos(a); return mat2(c,s,-s,c); }
    float sat(float x){return clamp(x,0.,1.);}
    float sq(float x){return x*x;}
    void main(){
      // seed: angle, radial layer, height, noise. style: family, size, light, group.
      float a=seed.x, d=seed.y, h=seed.z, n=seed.w;
      float k=style.x, size=style.y, power=style.z, b=style.w;
      float t=time;
      type=k;
      vec2 frag;
      float phase=6.2831853*n;
      if(k<0.){
        // Fixed stars, with depth-dependent parallax.
        vec2 pos=vec2(a,d)*viewport + (look*14.+vec2(sin(t*.09+phase),cos(t*.085+phase))*6.)*h;
        frag=mod(pos,viewport);
        tint=mix(vec3(.45,.542,.64),vec3(1.,.976,.937),n);
        tint*=power*(.78+.22*sin(t*(.4+1.7*n)+a*532.));
      } else {
        bool orbit=k>3.5&&k<7.;
        float speed=.105+(.5-n)*.022;
        if(k==1.||k==7.||k==8.) speed=.09+.06*b;
        if(orbit) speed=.12+.09*b;
        float angle=a+t*speed+spin.x*.24;
        float r=1.+d;
        vec3 w=mixScene,v=extraScene,u0=original;
        vec3 obj=vec3(0.),color=vec3(0.);
        vec3 milk=vec3(1.,.976,.937);
        if(dot(w+v,vec3(1.))>.0001){
          // Flow ridges share a phase so the core remains continuous at any frame.
          float l=angle+t*.108;
          float bend=.094*sin(2.*l+.28)+.049*sin(3.*l-1.2)+.016*sin(l*5.);
  
          float lift=.097*sin(l*2.+.84)+.098*cos(l-.7);
          float bandOffset=.08*sin(l*3.+d*4.3+t*.09);
          float rw=(1.+.25*sin(l*2.+.7)+.14*sin(3.*l));
          float rad=1.+d*rw+bend+bandOffset;
          float z=h+.28*d*sin(l*2.+1.)+lift;
          if(k==1.||k==7.||k==8.){
            rad+=.028*cos(l*3.+b*13.);
            z+=.042*cos(l*2.+b*8.);
          }
          if(orbit){rad=r; z=h;}
          vec3 disk=vec3(rad*cos(angle),rad*sin(angle),z);
          disk.yz=turn(.93+look.y*.125+.065*sin(t*.138)+spin.y*.5+(orbit ? h*.48:0.))*disk.yz;
          disk.xy=turn(-.57+look.x*.09+spin.x*.11+(orbit ? h*.64:0.))*disk.xy;
          disk.xy/=1.-disk.z*.098;
          // Warm ivory highlights and softer pearl tones in the shadow layers.
          vec3 pearl=vec3(.92,.905,.89);
          float crest=exp(-sq((d+.14)/.108));
          float facing=.5+.5*cos(angle+.32+.23*sin(t*.19)+d*2.1);
          vec3 dc=mix(pearl,milk,facing)*(.69+.16*crest+.1*facing);
          dc*=1.+.26*sin(angle*3.+.4)+.16*cos(angle*2.+d*6.5);
          if(orbit)dc=mix(dc,milk,.45);
          // Wide, folded wave front.
          float x=(a/pi-1.)*1.95;
          float p=2.2*x+1.18*t*.45+1.8*d+spin.x;
          float y=.31*sin(p)+.166*sin(1.8*p-d*4.+1.)+.52*d+.72*h;
          float f=sin(2.9*x-t*.35+d*4.);
          y+=.26*f-.07*x;
          vec3 wave=vec3(x,(y+h*.55)*1.21,d+.29*cos(p));
          wave.yz=turn(.45*look.y+spin.y*.48)*wave.yz;
          wave.xy=turn(-.26+look.x*.12)*wave.xy;
          vec3 wc=mix(.53*pearl,.84*milk,sat(.48+.5*sin(p*.92+.44)));
          wc+=.19*milk*(.5+.5*cos(p*2.9+1.8*d));
          wc*=1.-smoothstep(1.12,1.95,abs(x));
          // A rippling stellar surface with satellite orbits.
          float latitude=asin(clamp(a/pi-1.,-.99999,.99999));
          float lng=phase+t*.133+spin.x;
          float cr=cos(latitude);
          float gain=.046*sin(8.*latitude+lng*3.+t*.4)+.032*cos(7.*lng-t*.56)*cr;
          float globeR=.862+gain+.23*h+.17*d;
          vec3 globe=vec3(cos(lng)*cr,sin(latitude),sin(lng)*cr)*globeR;
          if(orbit){
            globe=vec3(r*cos(angle),r*sin(angle),h);
            globe.yz=turn(1.28+h*.4)*globe.yz;
          }
          globe.yz=turn(.1+look.y*.22+spin.y*.38)*globe.yz;
          globe.xy=turn(-.38+look.x*.13+(orbit?h:0.))*globe.xy;
          vec3 gc=mix(.57*pearl,.92*milk,sat(.55-.61*globe.y+.24*cos(5.*latitude+t*.3)));
          if(!orbit)gc*=.26+.94*pow(sat(1.-abs(globe.z)),3.);
          else gc+=.16*milk;
          obj=w.x*disk+w.y*wave+w.z*globe;
          color=w.x*dc+w.y*wc+w.z*gc;
          if (v.x>.0001){
            // Three density-wave arms with an inclined central bulge.
            float arm=floor(n*3.)*2.0943951;
            float u=a/6.2831853;
            float len=1.54*pow(u,.88);
            float q=arm+log(1.+len*3.)*3.8+t*.11+spin.x+d*.69+h*.9;
            vec3 spiral=vec3(len*cos(q),len*sin(q),h*(.46+.95*(1.-u))+.052*sin(q*2.+t*.34));
            spiral.yz=turn(.74+spin.y*.4+look.y*.24)*spiral.yz;
            spiral.xy=turn(-.48+look.x*.14)*spiral.xy;
            obj+=v.x*spiral;
            color+=v.x*mix(milk,pearl,u)*(.38+.6*(1.-u)+.22*sin(3.*q-2.*len))*(1.-smoothstep(.72,1.,u));
          }
          if(v.y>.0001){
            // Two opposite orbits. The outer paths describe the common centre of mass.
            float pair=step(.5,n)*2.-1.;
            float phi=angle*pair+.28*t;
            float rr=.39+.35*d+.045*sin(3.*phi+.21*t+6.*b);
            vec3 twin=vec3(.615*pair+rr*cos(phi),rr*sin(phi),.52*h);
            twin.yz=turn(pair*.79+spin.y*.64+look.y*.33)*twin.yz;
            if(orbit)twin=vec3(1.13*r*cos(angle),.55*r*sin(angle),h);
            twin.xy=turn(-.45+.28*sin(t*.26)+spin.x*.24+look.x*.2)*twin.xy;
            obj+=v.y*twin;
            color+=v.y*mix(milk,pearl,step(0.,pair))*(.43+.14*sin(phi*3.));
          }
          if(v.z>.0001){
            // Fold a breathing silk torus into a many-petalled rosette.
            float f0=a+t*.08+spin.x*.25;
            float helix=5.*a+b*1.7+2.2*d+t*.14;
            float rr=.73+.34*cos(helix)+.24*d+.04*cos(3.*f0+t*.65);
            vec3 petal=vec3(rr*cos(f0),rr*sin(f0),.34*sin(helix)+.61*h);
            petal.yz=turn(.48+.18*sin(t*.25)+look.y*.2+spin.y*.57)*petal.yz;
            petal.xy=turn(-.54+look.x*.15)*petal.xy;
            obj+=v.z*petal;
            color+=v.z*mix(milk,pearl,.5+.5*sin(helix))*(.59+.27*cos(helix+.6));
          }
          // Soft sky blue strands and milk-white high points.
          float cold=smoothstep(-.72,.74,.61*sin(2.*angle+.19*t+3.*d)+.7*cos(b*6.28+1.8*angle)+h);
          if(v.y>.5)cold=mix(cold,step(.5,n),.7);
          color*=mix(vec3(1.04,1.035,1.02),vec3(.57,.858,1.215),cold);
          if(k==1.||k==7.)color+=milk*.14;
          if(k==7.) color*=.78+.54*sin(l*3.+b*6.)+.24*cos(l*4.) ;
          if(k==6.||k==5.)color+=milk*.4;
          if(k==8.)color=pow(max(color,vec3(.01)),vec3(1.45))*.62;
        }
        if(u0.x>.0001){
          // A rotating ocean world. Back arcs disappear behind the globe.
          vec3 point,light;
          float tilt=1.23+.115*sin(.49*t)+.22*look.y+.58*spin.y;
          if((k==0.||k==2.||k==3.) && b<.67){
            float lat=a/pi-1.;
            float lon=phase+.33*t+spin.x;
            float cl=sqrt(max(0.,1.-lat*lat));
            vec3 normal=vec3(cl*cos(lon),cl*sin(lon),lat);
            normal.yz=turn(tilt)*normal.yz;
            point=normal*(.524+.012*h);
            float clouds=.5+.25*sin(23.*lat+3.*sin(4.*lon+t*.45))+.25*cos(lon*7.+lat*13.+t*.4);
            float sun=sat(dot(normal,vec3(-.56,-.78,.29)));
            float edge=pow(1.-abs(normal.z),3.);
            light=mix(vec3(.024,.11,.35),vec3(.52,.84,1.),clouds);
            light*=.045+sun*(.29+.43*clouds);
            light+=vec3(.09,.44,1.)*edge*(.24+sun);
            if(normal.z<0.)light*=.07;
            if(k==2.)light*=2.;
          }else{
            float rr=max(.68,1.04+.64*d+.025*sin(5.*a+t+b*6.));
            float q=a+t*(.66+.19*b)/pow(rr,1.5)+spin.x;
            point=vec3(rr*cos(q),rr*sin(q),.52*h+.025*sin(q*3.+t+5.*d));
            point.yz=turn(tilt+.022*cos(t+b*6.))*point.yz;
            float beam=pow(.5+.5*cos(3.*q-2.9*t+8.*d),5.);
            light=mix(vec3(.19,.49,1.),vec3(.97,1.,1.),.32+beam*.68);
            light*=.54+.64*beam+.25*sin(q*2.+t+7.*b);
            if(point.z<0.)light*=smoothstep(.515,.534,length(point.xy));
          }
          point.xy=turn(-.51+.09*look.x+.07*sin(t*.32)+.13*spin.x)*point.xy;
          obj+=u0.x*point;
          color+=u0.x*light;
        }
        if(u0.y>.0001){
          // Three blue-violet arms with faster stars near the core.
          float u=a/6.2831853;
          float rr=1.46*pow(u,1.23);
          float q=floor(n*3.)*2.094395+3.1*log(.14+rr)+.37*t+spin.x+
                  .48*sin(.82*t-rr*4.)+.82*d+1.18*h+.34*rr*(b-.5);
          vec3 arm=vec3(rr*cos(q),rr*sin(q),.52*h+.065*sin(2.*q+t)*rr);
          arm.yz=turn(.82+.16*sin(.45*t)+spin.y*.55+look.y*.26)*arm.yz;
          arm.xy=turn(-.52+.14*look.x)*arm.xy;
          float spark=.5+.5*sin(q*3.-t*2.2+6.*d);
          vec3 light=mix(vec3(.23,.56,1.),vec3(.94,.45,1.),spark);
          light=mix(milk,light,smoothstep(.01,.31,rr));
          obj+=u0.y*arm;
          color+=u0.y*light*(.38+.54*spark)*(1.-smoothstep(1.05,1.5,rr));
        }
        if(u0.z>.0001){
          // Traveling signal ribbons, with crests running through the strands.
          float sx=(a/pi-1.)*1.8;
          float layer=k==1.||k==7.?b:n;
          float phi=3.65*sx+4.5*layer-1.85*t+spin.x;
          float sy=.31*sin(phi)+.35*sin(2.45*sx-2.*layer+t*1.27)+.58*(layer-.5);
          vec3 ribbon=vec3(sx,sy+.4*h+.18*d,.49*cos(phi)+.29*d);
          ribbon.yz=turn(.19*sin(t*.6)+look.y*.33+spin.y*.6)*ribbon.yz;
          ribbon.xy=turn(-.22+look.x*.14)*ribbon.xy;
          float peak=pow(.5+.5*cos(phi-1.3*t),4.);
          vec3 light=mix(vec3(.26,.32,1.),vec3(.2,.96,1.),layer);
          obj+=u0.z*ribbon;
          color+=u0.z*(light*(.46+.54*peak)+.26*peak)*(1.-smoothstep(1.04,1.8,abs(sx)));
        }
        float disperse=max(0.,1.-dot(w,w)-dot(v,v)-dot(u0,u0));
        obj.xy+=disperse*vec2(sin(a*3.+phase),cos(phase*2.))*.86;
        float bright=1.02*power*(.82+.24*obj.z)*(.91+.18*sin(phase*2.+t*1.22));
        vec2 delta=obj.xy-shock;
        float radius=length(delta);
        float ring=exp(-sq((radius-pulse*1.7)*6.5))*max(0.,1.-pulse*.57);
        obj.xy+=delta/(.001+radius)*ring*(.069+.079*n);
        obj.xy+=vec2(cos(phase),sin(phase))*ring*.012;
        tint=(color+milk*.115*ring)*bright*(1.-.6*disperse);
        frag=center+scale*obj.xy*zoom;
        size*=max(.66,min(1.38,scale/313.))*(1.16+.14*obj.z+ring*.15);
      }
      gl_Position=vec4((frag/viewport*2.-1.)*vec2(1.,-1.),0.,1.);
      float pixels=size*ratio;
      gl_PointSize=max(1.,pixels);
      if(pixels<1.)tint*=pixels;
    }
  `;
  const fragment = `
    precision mediump float;
    varying vec3 tint;
    varying float type;
    void main(){
      vec2 p=gl_PointCoord*2.-1.;
      float r=dot(p,p);
      if(r>1.)discard;
      float alpha=1.-smoothstep(.08,1.,r);
      if(type==2.||type==8.)alpha=exp(-4.1*r);
      if(type==3.||type==5.||type==-2.){
        alpha=.19*exp(-3.5*r)+.9*exp(-60.*r);
      }
      if(type==-3.||type==6.){
        vec2 q=abs(p);
        alpha=1.55*exp(-320.*r)+.26*exp(-6.*sqrt(r))+
          .85*exp(-94.*min(q.x,q.y)-4.6*max(q.x,q.y));
      }
      gl_FragColor=vec4(tint*alpha,1.);
    }
  `;
  function cloud(small) {
    // Preallocate to keep the transient memory footprint low on phones.
    const density = small ? .54 : 1;
    const data = new Float32Array(8*Math.ceil(394000*density));
    let used=0;
    function point(a,b,c,d,e,f,g,h){
      data[used++]=a;data[used++]=b;data[used++]=c;data[used++]=d;
      data[used++]=e;data[used++]=f;data[used++]=g;data[used++]=h;
    }
    // Stellar background and a handful of larger diffraction spikes.
    for(let i=0;i<Math.round(density*2050);i++){
      const x=random(),y=random(),z=random(),c=random();
      point(x,y,z,c,-1,.55+z*z*1.66,.16+random()*.69,0);
      if(i%11===0) point(x,y,z,c,-2,5+random()*10,.48,0);
      if(i%91===0) point(x,y,z,c,-3,12+random()*23,1.16,0);
    }
    // Broad mist, distant dust, near particles and sharply focused grains.
    for(let i=0;i<Math.round(density*97000);i++){
      const a=random()*tau, n=random(), k=random();
      const spread=k<.18 ? .56 : k<.68 ? .22 : .1;
      const d=-.025+Math.abs(normal()*.22)+normal()*spread;
      if(d<-.4) continue;
      const h=normal()*(.027+spread*.29+Math.abs(d)*.12);
      const sz=.63+random()**3*1.81;
      point(a,d,h,n,0,sz,.23+.88*random()**2,random());
      if(i%12===0) point(a,d,h,n,2,8+15*random(),.022,0);
      if(i%174===0)point(a,d,h,n,3,4+12*random(),.66+random()*.62,0);
      if(i%2477===0)point(a,d,h,n,6,15+random()*35,1.44,0);
    }
    // Fine filaments around the inner edge, with independently drifting layers.
    for(let j=0;j<86;j++){
      const b=random(), layer=-.198+.76*random()**2.48;
      const count=Math.round((550+random()*940)*density);
      const fuzz=j<32?.0029:.011;
      const height=normal()*(.029+.074*Math.abs(layer));
      const brightness=(.28+random()**3*.77)*(1.12-layer);
      for(let i=0;i<count;i++){
        let a=tau*(i+random()*.82)/count;
        const n=random(), d=layer+normal()*fuzz, h=height+normal()*fuzz;
        point(a,d,h,n,1,.65+random()*.84,brightness*(.44+.58*random()),b);
        if(i%16===0)point(a,d,h,n,2,12+11*random(),.016,b);
      }
    }
    // Concentrated light follows very narrow streams flowing through the haze.
    for(let j=0;j<33;j++){
      const b=random(), layer=-.173+.64*random()**3.5;
      const height=.013*normal()+.08*layer;
      const size=1+random()**2*.78;
      const count=Math.round(3200*density);
      for(let i=0;i<count;i++) {
        const a=tau*i/count;
        point(a,layer+normal()*.0019,height+normal()*.0015,random(),7,size,.26+random()*.28,b);
      }
    }
    // Feather the emissive threads with soft, additive light.
    for(let j=0;j<16;j++){
      const b=random(), d=-.183+.53*random()**3;
      const steps=low?80:160;
      for(let i=0;i<steps;i++){
        point(tau*i/steps,d,.008*Math.sin(j),.45,8,42+random()*48,.024,b);
      }
    }
    for(let j=0;j<5;j++){
      const h=[-.27,.17,-.08,.39,-.51][j],d=[.62,.48,.94,.26,.8][j];
      const count=small?2300:4200;
      for(let i=0;i<count;i++) {
        const a=tau*i/count;
        point(a,d,h,.5,4,1.08,.114+.19*(.5+.5*Math.cos(2*a+j)),j*.187);
      }
      const p=[2.53,4.63,5.44,.8,3.25][j];
      point(p,d,h,.5,4,3.6,1.96,j*.187);
      point(p,d,h,.5,5,19,1.4,j*.187);
      point(p,d,h,.5,6,39,1.54,j*.187);
    }
    return data.subarray(0,used);
  }

  let gl, program, loc={}, count, width,height,ratio,screen,centerX,centerY,unit;
  let start=0,elapsed=0,anim=0,lastPaint=0,paused=reduced.matches,scene=0,progress=0;
  let focused=false,zoom=1,tx=0,ty=0,px=0,py=0,rotX=0,rotY=0,drag,shock=[0,0],pulse=9;
  const weights=[1,0,0,0,0,0,0,0,0];
  let active=false;
  const stage=document.querySelector('#home');
  const low = matchMedia('(max-width: 760px)').matches || (navigator.hardwareConcurrency||8)<5;
  function compile(kind,source){
    const shader=gl.createShader(kind);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  }
  function setup(){
    gl=canvas.getContext('webgl',{antialias:false, alpha:false,depth:false,stencil:false,powerPreference:'low-power'});
    if(!gl)return;
    program=gl.createProgram();
    gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));
    gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const points=cloud(low);
    count=points.length/8;
    const buffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,points,gl.STATIC_DRAW);
    for(const [i,name] of ['seed','style'].entries()){
      const slot=gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(slot);
      gl.vertexAttribPointer(slot,4,gl.FLOAT,false,32,i*16);
    }
    for(const name of ['viewport','center','scale','ratio','time','look','spin','original','mixScene','extraScene','pulse','shock','zoom']){
      loc[name]=gl.getUniformLocation(program,name);
    }
    gl.clearColor(0,0,0,1);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE_MINUS_DST_COLOR,gl.ONE);
  }
  function resize(){
    if(!stage.clientWidth)return;
    width=stage.clientWidth; height=stage.clientHeight;
    screen=matchMedia('(max-width:760px), (max-aspect-ratio: 4/5)').matches;
    ratio=Math.min(devicePixelRatio,low?2:1.65,Math.sqrt(4200000/(width*height)));
    canvas.width=Math.round(width*ratio); canvas.height=Math.round(height*ratio);
    if(gl) gl.viewport(0,0,canvas.width,canvas.height);
    request();
  }
  let inView=true;
  if('IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{
      inView=entry.isIntersecting;
      if(inView){start=0;request()}
    }).observe(stage);
  }
  function request(){ if(active&&inView&&!anim&&!document.hidden)anim=requestAnimationFrame(render); }
  function render(now) {
    anim=0;
    if(!active||!inView)return;
    if(!paused && now-lastPaint<(low?30:15))return request();
    const dt=Math.min((now-(start||now))/1000,.052);
    start=lastPaint=now;
    const ease=paused?1:1-Math.exp(-dt*5.4);
    if(!paused) {elapsed+=dt; pulse+=dt;}
    for(let i=0;i<weights.length;i++)weights[i]+=((i===scene?1:0)-weights[i])*(paused?1:1-Math.exp(-dt*3.75));
    px+=(tx-px)*ease; py+=(ty-py)*ease;
    progress+=((focused?1:0)-progress)*ease;
    const compact=screen&&height<751;
    const base=screen?Math.min(width*.355,height*(compact?.151:.18)):Math.min(width*.228,height*.361);
    unit=base+(Math.min(width*.36,height*.365)-base)*progress;
    centerX=width*(screen?.5:.736-.236*progress)+px*unit*.038;
    centerY=height*(screen?(.69-.19*progress):.49+.01*progress)+py*unit*.048;
    if(gl){
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(loc.viewport,width,height);
      gl.uniform2f(loc.center,centerX,centerY);
      gl.uniform2f(loc.look,px,py);
      gl.uniform2f(loc.spin,rotX,rotY);
      gl.uniform2fv(loc.shock,shock);
      gl.uniform3f(loc.original,weights[0],weights[1],weights[2]);
      gl.uniform3f(loc.mixScene,weights[3],weights[4],weights[5]);
      gl.uniform3f(loc.extraScene,weights[6],weights[7],weights[8]);
      gl.uniform1f(loc.scale,unit);
      gl.uniform1f(loc.time,elapsed);
      gl.uniform1f(loc.ratio,ratio);
      gl.uniform1f(loc.pulse,pulse);
      gl.uniform1f(loc.zoom,1+(zoom-1)*progress);
      gl.drawArrays(gl.POINTS,0,count);
    }
    if(!paused)request();
  }
  function usePoster(){
    gl=null;
    canvas.hidden=true;
    stage.dispatchEvent(new Event('rendererchange'));
  }
  stage.addEventListener('pointermove',e=>{
    if(!active||paused)return;
    tx=clamp((e.clientX/width-.5)*2,-1,1);
    ty=clamp(((e.clientY-stage.getBoundingClientRect().top)/height-.5)*2,-1,1);
    if(drag&&drag.id===e.pointerId){
      rotX+=(e.clientX-drag.x)/unit*3.2;
      rotY=clamp(rotY+(e.clientY-drag.y)/unit*2.4,-3.6,2.2);
      drag.x=e.clientX;drag.y=e.clientY;
    }
  });
  stage.addEventListener('pointerleave',()=>{tx=ty=0});
  stage.addEventListener('pointerdown',e=>{
    if(!active||paused||e.button!==0||e.target.closest('a,button,dialog'))return;
    if(focused){
      drag={x:e.clientX,y:e.clientY,id:e.pointerId};
      // The sky canvas owns pointer capture for both renderers.
    }
    pulse=0;
    shock=[(e.clientX-centerX)/unit/zoom,(e.clientY-stage.getBoundingClientRect().top-centerY)/unit/zoom];
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(event,()=>{drag=null});
  document.addEventListener('visibilitychange',()=>{start=0;request()});
  window.addEventListener('resize',resize);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();usePoster()});
  canvas.addEventListener('webglcontextrestored',()=>{initialize();resize()});
  function initialize(){
    try{setup()}catch(error){console.warn(error);gl=null}
    if(!gl)usePoster();
    else stage.dispatchEvent(new Event('rendererchange'));
  }
  initialize();resize();
  new ResizeObserver(resize).observe(stage);
  window.space={
    get available(){return !!gl},
    scale(factor){zoom=clamp(zoom*factor,.55,3);request()},
    enable(value){if(value===active)return;active=value;canvas.hidden=!value;if(value)resize()},
    setPaused(value){paused=value;pulse=9;start=0;tx=ty=0;request()},
    focus(value){focused=value;rotX=rotY=0;zoom=1;tx=ty=0;request()},
    scene(index){
      scene=index;rotX=rotY=0;zoom=1;
      request();
    }
  };
})();
