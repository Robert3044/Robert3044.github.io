// Procedural textures are painted once. The live layer only moves the camera,
// orbiting lights and stars. Coordinates inside a scene are in planet radii.
const sky = (() => {
  const canvas = document.querySelector('#sky');
  const ctx = canvas.getContext('2d');
  const hero = document.querySelector('#home');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const originals = ['蔚蓝星环','旋臂星系','信号之海'];
  const particles=window.space;
  const names=[...originals];
  const isParticle=()=>particles.available;
  function syncRenderer(){
    names.splice(3,6,...(particles.available?['引力星环','深海潮汐','日冕之心','旋臂星河','双星共舞','星尘花信']:[]));
    document.querySelector('.total').textContent='0'+names.length;
    if(index>=names.length)index=0;
    if(w){initialized=false;resize()}
  }
  hero.addEventListener('rendererchange',syncRenderer);
  const tau = 2 * Math.PI;
  const {sin, cos, sqrt, pow, exp, abs, min, max} = Math;
  let seed = 3044;
  const random = () => (seed = Math.imul(seed,1664525) + 1013904223 >>> 0) / 4294967296;
  const normal = () => sqrt(-2*Math.log(1-random())) * cos(tau*random());
  const clamp = x => min(1,max(0,x));
  function surface(w,h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c.getContext('2d');
  }
  function glow(c,x,y,r,color,opacity) {
    const g = c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'rgba('+color+','+opacity+')');
    g.addColorStop(.28,'rgba('+color+','+opacity*.32+')');
    g.addColorStop(1,'rgba('+color+',0)');
    c.fillStyle = g;
    c.fillRect(x-r,y-r,2*r,2*r);
  }
  function star(c,x,y,r) {
    glow(c,x,y,r*2.8,'123,182,255',.42);
    glow(c,x,y,r,'207,228,255',.82);
    c.fillStyle='#f7fcff';
    c.beginPath();
    c.moveTo(x-r,y);
    for(let k=1;k<=4;k++){
      const a=k*Math.PI/2;
      c.quadraticCurveTo(x-(cos(a)+sin(a))*r*.06,y+(cos(a)-sin(a))*r*.06,x-cos(a)*r,y-sin(a)*r);
    }
    c.fill();
  }
  const noise = Float32Array.from({length:65536},random);
  function valueNoise(x,y) {
    const i=Math.floor(x), j=Math.floor(y);
    let a=x-i,b=y-j;
    a=a*a*(3-2*a); b=b*b*(3-2*b);
    const k=i+256*j;
    return (1-b)*((1-a)*noise[k&65535]+a*noise[k+1&65535])
        + b*((1-a)*noise[k+256&65535]+a*noise[k+257&65535]);
  }
  function clouds(x,y) {
    let sum=0, gain=.46;
    for(let i=0;i<8;i++){
      sum+=gain*valueNoise(x,y);
      [x,y]=[1.68*x+1.25*y,1.68*y-1.25*x];
      gain*=.56;
    }
    return sum;
  }
  function planet() {
    const radius=390, size=radius*2;
    const c=surface(size,size);
    const pixels=c.createImageData(size,size), data=pixels.data;
    for(let py=0;py<size;py++) for(let px=0;px<size;px++){
      const x=(px-radius+.5)/radius,y=(py-radius+.5)/radius;
      const d=x*x+y*y;
      if(d>1) continue;
      const z=sqrt(1-d), index=(py*size+px)*4;
      const sun=-.52*x-.82*y-.36*z;
      const light=clamp(sun+.18), rim=1-z;
      const u=x*3+z*1.6,v=y*4-z*.85;
      const base=clouds(u,v);
      const haze=clouds(u*2+base*2.4,v*3+base*2);
      const ice=pow(clamp((haze-.38)*3.1),2);
      const ground=clamp((base-.48)*18);
      const texture=(ice*.75+ground*.23+.07)*(.12+.88*light);
      const scattering=pow(rim,2.8)*(.1+light*1.35);
      const arc=pow(rim,12)*(.24+light);
      const grain=random()*5;
      data[index]=3+grain+light*16+texture*128*light+scattering*85+arc*215;
      data[index+1]=9+grain+light*53+texture*155*light+scattering*184+arc*235;
      data[index+2]=22+grain+light*109+texture*160*light+scattering*295+arc*255;
      data[index+3]=255;
      if(sun<.05 && ground>.1 && random()<.04 && haze<.47 && noise[px>>4 | (py>>4)<<8]>.63){
        const city=pow(random(),3)*180;
        data[index]+=city; data[index+1]+=city*.8; data[index+2]+=city*.55;
      }
    }
    c.putImageData(pixels,0,0);
    return c.canvas;
  }
  function orbit(c,r,ratio,color,width=.002,tilt=0) {
    c.strokeStyle=color; c.lineWidth=width;
    c.beginPath();c.ellipse(0,0,r,r*ratio,tilt,0,tau);c.stroke();
  }
  const bands=[
    // radius, thickness, amount, tint
    [1.65,.048,7000,'#7ab1ff'], [1.77,.038,12000,'#8ec2ff'],
    [1.87,.012,6000,'#dceeff'], [1.98,.046,33000,'#9dcaff'],
    [2.04,.018,32000,'#e7f5ff'], [2.105,.044,25000,'#b0d5ff'],
    [2.24,.045,17500,'#74abfb'], [2.32,.012,5200,'#afd4ff'],
    [2.48,.1,12000,'#7cb4ff'], [2.18,.36,31000,'#6da6f8']
  ];
  function rings(c,front){
    c.save();
    c.rotate(-.51);
    c.globalCompositeOperation='lighter';
    for(const [r,spread,count,tint] of bands){
      c.fillStyle=tint;
      for(let i=0;i<count/2;i++){
        const a=(random()+(front?0:1))*Math.PI;
        const rr=r+normal()*spread;
        const x=cos(a)*rr,y=sin(a)*rr*.294+normal()*(.002+spread*.28);
        const s=.0013+.006*random()**3;
        c.globalAlpha=(.12+random()*.68)*(spread>.09?.64:1);
        c.fillRect(x,y,s,s);
      }
    }
    c.globalAlpha=1;
    c.beginPath(); c.rect(-4,front?0:-3,8,3); c.clip();
    for(const r of [1.48,1.8,1.9,2.04,2.18,2.38,2.65,2.97,3.02]){
      orbit(c,r,.294,'#a1cfff68',r===2.04?.006:.002);
    }
    orbit(c,2.05,.294,'#8bbfff16',.1);
    orbit(c,2.035,.294,'#c2deff33',.025);
    c.restore();
  }
  function saturn(c){
    glow(c,0,0,2.4,'33,107,232',.53);
    orbit(c,2.68,.58,'#91bdff4d',.002,-.72);
    orbit(c,2.84,.49,'#91bdff45',.002,-.26);
    rings(c,false);
    glow(c,-.49,-.82,.91,'71,148,255',.86);
    glow(c,-.52,-.86,.39,'154,215,255',.85);
    c.drawImage(planet(),-1,-1,2,2);
    c.save(); c.globalCompositeOperation='lighter';
    glow(c,-.52,-.855,.44,'116,199,255',.77);
    star(c,-.525,-.855,.095);
    c.restore();
    rings(c,true);
    for(const [x,y,r] of [[-1.82,1.03,.07],[1.57,-.28,.043],[-1.41,-.46,.03],[1.08,-1.58,.051],[-.4,1.49,.033]]){
      star(c,x,y,r);
    }
  }
  function galaxy(c) {
    c.rotate(-.52);c.scale(1,.69);
    c.globalCompositeOperation='lighter';
    glow(c,0,0,2.6,'58,95,216',.66);
    glow(c,0,0,1.12,'182,124,230',.8);
    for(let i=0;i<146000;i++){
      const r=random()**1.4*2.35;
      const a=i%3*tau/3+Math.log(r+.18)*2.9+normal()*.135;
      const s=.001+.008*random()**3;
      const blur=.016+r*.044+random()**9*.6;
      c.fillStyle=i%4?'#83baff':'#ffcbf2';
      c.globalAlpha=random()*.8;
      c.fillRect(cos(a)*r+normal()*blur,sin(a)*r+normal()*blur,s,s);
    }
    c.globalAlpha=1;
    glow(c,0,0,.65,'255,228,247',1);
    star(c,0,0,.32);
  }
  function waveform(c) {
    c.rotate(-.26);
    c.globalCompositeOperation='lighter';
    glow(c,0,0,2,'46,118,193',.62);
    for(let j=0;j<145;j++){
      c.fillStyle=j%3?'#62e7fa':'#7687ff';
      const offset=j/144;
      for(let i=0;i<475;i++){
        const x=i/84-2.8;
        const y=sin(x*3.2+offset*5)*.44+sin(x*1.7-offset*2)*.65+offset-.5;
        const s=.004+.007*(sin(x*4+offset*3)+1)*.5;
        c.globalAlpha=(.35+.45*random())*clamp(2.7-abs(x));
        c.fillRect(x,y,s,s);
      }
    }
  }
  let w,h,ratio,backdrop,art,frame=0,last=0,time=0;
  let index=0, initialized=false, visible=false,paused=reduced.matches,exploring=false;
  let angle=0,zoom=1,dx=0,dy=0,tx=0,ty=0;
  function makeScene(){
    initialized=true;
    particles.enable(isParticle());
    canvas.style.opacity=isParticle()?0:1;
    if(isParticle())particles.scene(index);
    else {
      seed=103407;
      const c=surface(2280,1650);
      c.translate(1140,825);c.scale(330,330);
      [saturn,galaxy,waveform][index](c);
      art=c.canvas;
    }
    document.querySelector('.hint').textContent='拖动旋转 · 滚轮或双指缩放'+(isParticle()?' · 点击涟漪':'');
    playback();
    hero.dispatchEvent(new CustomEvent('scenechange',{detail:index}));
    document.querySelector('#scene').textContent=names[index];
    document.querySelector('#number').textContent='0'+(index+1);
    document.querySelector('.progress').style.setProperty('--progress',(index+1)*100/names.length+'%');
    angle=0;zoom=1;
    draw();
  }
  const stars=Array.from({length:58},()=>[random(),random(),1+random()**3*7,random()*tau]);
  function resize(){
    if(!hero.clientWidth) return;
    w=hero.clientWidth;h=hero.clientHeight;
    if(isParticle()){
      if(!initialized)makeScene();
      return;
    }
    ratio=min(devicePixelRatio,2,2500/w);
    canvas.width=w*ratio;canvas.height=h*ratio;
    backdrop=surface(canvas.width,canvas.height);
    backdrop.scale(ratio,ratio);
    seed=3044;
    const light=document.documentElement.dataset.theme==='light';
    backdrop.fillStyle=light?'#255b95':'#c4ddff';
    for(let i=0;i<w*h/380;i++){
      backdrop.globalAlpha=(.15+.75*random())*(light?.5:1);
      const s=.36+random()**5*1.2;
      backdrop.fillRect(random()*w,random()*h,s,s);
    }
    backdrop.globalAlpha=1;
    if(!initialized) makeScene();
    else draw();
  }
  // Keep a moving layer even when hardware acceleration is unavailable.
  const dust=Array.from({length:2600},()=>[random()*tau,random(),normal()*.038]);
  function drawDust(){
    ctx.fillStyle=['#94cbff','#e5acff','#86faff'][index];
    for(const [a,b,jitter] of dust){
      let x,y;
      if(index===0){
        const radius=1.68+b*.83+jitter;
        const q=a+time*1.6/radius;
        const u=radius*cos(q),v=.294*radius*sin(q)+jitter;
        if(v<0&&u*u+v*v<1)continue;
        x=u*cos(.51)+v*sin(.51);y=v*cos(.51)-u*sin(.51);
      }else if(index===1){
        const radius=2.35*b;
        const q=Math.floor(a*3/tau)*tau/3+Math.log(radius+.18)*2.9+time*.48+jitter*5;
        const u=radius*cos(q),v=radius*sin(q)*.69;
        x=u*cos(.52)+v*sin(.52);y=v*cos(.52)-u*sin(.52);
      }else{
        const u=a/tau*5.4-2.7;
        const v=sin(u*3.2+5*b-time*2)*.44+sin(u*1.7-2*b+time)*.65+b-.5;
        x=u*cos(.26)+v*sin(.26);y=v*cos(.26)-u*sin(.26);
      }
      ctx.globalAlpha=.46+.4*cos(a*3-time*2.2);
      ctx.fillRect(x,y,.012,.012);
    }
  }
  function draw(){
    if(isParticle()||!art)return;
    if(!backdrop) return;
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(backdrop.canvas,0,0);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    for(const [x,y,s,p] of stars){
      const nearText=!exploring && (w<=760 || w/h<=.8 ? y<.48 : x<.45 && y>.22 && y<.8);
      ctx.globalAlpha=(.51+sin(p+time*1.45)*.31)*(nearText?.14:1);
      star(ctx,x*w,y*h,s);
    }
    ctx.globalAlpha=1;
    const mobile=w<=760 || w/h<=.8;
    const r=exploring?min(w*.17,h*.245):mobile?min(w*.217,h*.135):min(w*.133,h*.243);
    const x=exploring?w/2:mobile?w*.53:w*.747;
    const y=exploring?h/2:mobile?(document.querySelector('.intro').offsetTop+document.querySelector('.intro').offsetHeight+h-80)/2:h*.51;
    ctx.save();
    ctx.translate(x+dx,y+dy);
    ctx.scale(r*zoom,r*zoom);
    ctx.rotate(angle+(index===1?time*.033:.026*sin(time*.32)));
    ctx.drawImage(art,-1140/330,-2.5,2280/330,5);
    ctx.globalCompositeOperation='lighter';
    drawDust();
    for(let i=0;i<33;i++){
      const a=i*2.399+time*(.035+(i%5)*.006);
      let x,y;
      if(index===0){
        const rr=[2.04,2.32,2.65,1.8,2.97][i%5];
        const u=rr*cos(a),v=rr*.294*sin(a);
        if(v<0&&u*u+v*v<1)continue;
        x=u*cos(.51)+v*sin(.51);y=v*cos(.51)-u*sin(.51);
      }else{
        x=2.2*cos(a); y=1.2*sin(a*1.93);
      }
      ctx.globalAlpha=.55+.44*sin(time*1.25+i);
      star(ctx,x,y,i%6?.018:.052);
    }
    ctx.restore();
  }
  function animate(now){
    if(now-last>=32){
      time+=min((now-last)/1000,.06); last=now;
      dx+=(tx-dx)*.07;dy+=(ty-dy)*.07;
      draw();
    }
    frame=requestAnimationFrame(animate);
  }
  function playback(){
    cancelAnimationFrame(frame);
    particles.setPaused(paused);
    if(!isParticle() && !paused && visible && !document.hidden) frame=requestAnimationFrame(animate);
    const button=document.querySelector('#motion');
    button.setAttribute('aria-label',paused?'播放动画':'暂停动画');
    button.querySelector('use').setAttribute('href',paused?'#i-play':'#i-pause');
  }
  syncRenderer();
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    playback();
  }).observe(hero);
  new ResizeObserver(resize).observe(hero);
  document.addEventListener('visibilitychange',playback);
  document.querySelector('#motion').onclick=()=>{paused=!paused;playback()};
  document.querySelector('#prev').onclick=()=>{index=(index+names.length-1)%names.length;makeScene()};
  document.querySelector('#next').onclick=()=>{index=(index+1)%names.length;makeScene()};
  function explore(on){
    particles.focus(on);
    exploring=on;
    document.body.classList.toggle('exploring',on);
    document.querySelector('#leave').hidden=!on;
    document.querySelector('.hint').hidden=!on;
    document.querySelector('main ~ footer').inert=on;
    document.querySelectorAll('.chapter').forEach(el=>el.inert=on);
    angle=dx=dy=tx=ty=0;zoom=1;
    window.scrollTo({top:0,behavior:'instant'});
    document.querySelector(on?'#leave':'#explore').focus({preventScroll:true});
    draw();
  }
  document.querySelector('#explore').onclick=()=>explore(true);
  document.querySelector('#leave').onclick=()=>explore(false);
  const pointers=new Map();
  function distance(){
    const [a,b]=pointers.values();
    return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
  }
  function scale(factor){if(isParticle())return particles.scale(factor);zoom=min(3,max(.55,zoom*factor));draw()}
  canvas.onpointerdown=e=>{
    if(!exploring)return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,e);
  };
  canvas.onlostpointercapture=e=>pointers.delete(e.pointerId);
  hero.onpointermove=e=>{
    if(!exploring){
      tx=(e.clientX/w-.5)*18;ty=(e.clientY/h-.5)*14;
      return;
    }
    const prev=pointers.get(e.pointerId);
    if(!prev)return;
    const before=pointers.size===2?distance():0;
    pointers.set(e.pointerId,e);
    if(before) scale(distance()/before);
    else if(!isParticle()){angle+=((e.clientX-prev.clientX)+(e.clientY-prev.clientY))*.008;draw()}
  };
  canvas.addEventListener('wheel',e=>{
    if(exploring){e.preventDefault();scale(exp(-e.deltaY*.001))}
  },{passive:false});
  return {resize,leave(){if(exploring)explore(false)}};
})();

