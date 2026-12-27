const studio = (() => {
  'use strict';
  let audio;
  function audioContext(){
    if(!audio)audio=new (window.AudioContext||window.webkitAudioContext)();
    return audio;
  }
  // Keep the action inside the originating gesture, including on HTTP.
  async function copyText(text) {
    if(navigator.clipboard?.writeText){
      try { await navigator.clipboard.writeText(text);return true } catch {}
    }
    const field=document.createElement('textarea');
    const focus=document.activeElement;
    field.value=text;field.readOnly=true;
    field.style.cssText='position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;font-size:16px';
    (document.querySelector('dialog[open]')||document.body).append(field);
    let copied=false;
    try {
      field.focus({preventScroll:true});field.select();field.setSelectionRange(0,text.length);
      copied=document.execCommand('copy');
    } catch {} finally {
      field.remove();focus?.focus({preventScroll:true});
    }
    return copied;
  }
  function selectText(el,value){
    el.hidden=false;el.value=value;
    el.focus({preventScroll:true});el.select();el.setSelectionRange(0,value.length);
  }
// Use a true-position star and a gently trailing orbit only for a fine pointer.
(() => {
  'use strict';
  const el=document.getElementById('pointer'),body=document.body;
  const ring=el.querySelector('i');
  const media=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference) and (forced-colors:none)');
  let x=0,y=0,trailX=0,trailY=0,frame=0;
  function hide(){
    body.classList.remove('customPointer');
    el.classList.remove('held');el.hidden=true;
    cancelAnimationFrame(frame);frame=0;
  }
  function trail(){
    trailX+=(x-trailX)*.26;trailY+=(y-trailY)*.26;
    const dx=trailX-x,dy=trailY-y;
    ring.style.translate=dx.toFixed(2)+'px '+dy.toFixed(2)+'px';
    frame=Math.abs(dx)+Math.abs(dy)>.2?requestAnimationFrame(trail):0;
  }
  function move(e){
    if(!document.querySelector('#page-home.active')||!media.matches||e.pointerType==='touch'||e.target.closest('input,textarea,dialog')||document.querySelector('dialog[open]')){
      if(!el.hidden)hide();
      return;
    }
    x=e.clientX;y=e.clientY;
    if(el.hidden){
      el.hidden=false;body.classList.add('customPointer');
      trailX=x;trailY=y;ring.style.translate='0 0';
    }
    el.style.transform='translate3d('+x+'px,'+y+'px,0)';
    el.classList.toggle('hot',!!e.target.closest('a,button'));
    if(!frame)frame=requestAnimationFrame(trail);
  }
  document.addEventListener('pointermove',move,{passive:true});
  document.addEventListener('pointerdown',()=>el.classList.add('held'));
  document.addEventListener('pointerup',()=>el.classList.remove('held'));
  document.addEventListener('pointercancel',hide);
  document.documentElement.addEventListener('pointerleave',hide);
  document.addEventListener('keydown',e=>{if(e.key==='Tab')hide()});
  document.addEventListener('visibilitychange',hide);
  document.querySelectorAll('dialog').forEach(el=>el.addEventListener('toggle',hide));
  window.addEventListener('blur',hide);
  media.addEventListener('change',hide);
})();

let drawCover;
// All illustrations are generated locally. Small, repeatable random sequences
// keep compositions stable on resize, re-entry and export.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const TAU=2*Math.PI, clamp=x=>Math.max(0,Math.min(1,x));
  function generator(seed){
    let v=seed>>>0;
    return ()=>{v=(Math.imul(v,1664525)+1013904223)>>>0;return v/4294967296};
  }
  function circle(c,x,y,r,fill){
    c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
  }
  function halo(c,x,y,r,stops){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    stops.forEach(([offset,color])=>g.addColorStop(offset,color));
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  function glint(c,x,y,r){
    halo(c,x,y,r*1.85,[[0,'#b6d9ff96'],[.3,'#9dcaff24'],[1,'#9dcaff00']]);
    c.fillStyle='#fff9ef';
    c.beginPath();c.moveTo(x,y-r);
    for(let j=0;j<4;j++){
      const t=j*Math.PI/2;
      const u=Math.cos(t),v=Math.sin(t);
      c.bezierCurveTo(x+.1*r*v,y-.1*r*u,x+.1*r*u,y+.1*r*v,x+r*u,y+r*v);
    }
    c.fill();
    circle(c,x,y,r*.13,'white');
  }
  function stars(c,rng,w,h,count){
    for(let i=0;i<count;i++){
      const x=w*rng(),y=h*rng(),weight=rng()**6;
      c.globalAlpha=.16+.67*rng();
      circle(c,x,y,.42+weight*1.55,'#e4f0ff');
      if(i%153===0)glint(c,x,y,3+rng()*11);
    }
    c.globalAlpha=1;
  }
  function field(c,w,h){
    const g=c.createLinearGradient(0,0,w,h);
    g.addColorStop(0,'#0b111b');g.addColorStop(.6,'#152131');g.addColorStop(1,'#090c12');
    c.fillStyle=g;c.fillRect(0,0,w,h);
  }
  drawCover=cover;
  function cover(canvas,idx){
    canvas.dataset.art=String(idx);
    const c=canvas.getContext('2d'),rand=generator(1930+idx);
    field(c,900,570);
    stars(c,rand,900,570,930);
    c.save();
    if(idx===0){
      // Eclipse with a fine, uneven ring of light and a single solar bead.
      const x=457,y=288,r=163;
      halo(c,x,y,454,[[0,'#fff9ef'],[.34,'#d5eaff'],[.37,'#9dcaff85'],[.44,'#97c4fc35'],[.7,'#8ab6ea0d'],[1,'#8ab6ea00']]);
      for(let i=0;i<6000;i++){
        let a=rand()*TAU,l=r+rand()**4*(80+35*Math.sin(a*8));
        c.strokeStyle='rgba(191,220,255,'+(rand()*.08)+')';c.lineWidth=.85;
        c.beginPath();c.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);c.stroke();
      }
      circle(c,x,y,r+2,'#ecf4ff');circle(c,x+2,y+2,r+1,'#0b0c0f');
      halo(c,335,179,184,[[0,'#fff9efff'],[.11,'#b6d9ff8e'],[.35,'#97c4fc20'],[1,'#97c4fc00']]);
      glint(c,335,179,47);
    }else if(idx===1){
      // Phase-shifted harmonics.
      halo(c,480,300,444,[[0,'#9dcaff2d'],[1,'#9dcaff00']]);
      c.translate(448,277);c.rotate(-.22);
      for(let q=0;q<118;q++){
        const k=q/118;
        c.lineWidth=.8+.72*Math.sin(k*Math.PI);
        c.strokeStyle='rgba(198,225,254,'+(.18+.58*(1-k))+')';
        c.beginPath();
        for(let x=-540;x<=540;x+=3){
          const y=(112*Math.sin(x/124+k*4)+64*Math.sin(x/74+k*2)+24*Math.sin(x/47-k*3))*Math.cos(x*.0023)+k*140-56;
          c.lineTo(x,y);
        }c.stroke();
      }
    }else{
      // Long exposures and a single fixed point.
      const x=545,y=209;
      halo(c,x,y,510,[[0,'#a4cfff24'],[1,'#a4cfff00']]);
      for(let i=0;i<1180;i++){
        const rad=26+rand()**.77*620,a=rand()*TAU;
        c.lineWidth=.5+rand()**5*1.7;
        c.strokeStyle='rgba(196,224,254,'+(.13+rand()**3*.77)+')';
        c.beginPath();c.arc(x,y,rad,a,a+rand()*.83+.13);c.stroke();
      }
      glint(c,x,y,45);
      for(let i=0;i<7;i++)glint(c,rand()*900,rand()*570,rand()*14+6);
    }
    c.restore();
  }
  function seedFrom(name){
    let v=1779033703;
    for(const ch of name)v=Math.imul(v^ch.codePointAt(0),3432918353)>>>0;
    return v;
  }
  function chart(c,name,print){
    const key=seedFrom(name),rng=generator(key),side=c.canvas.width;
    c.clearRect(0,0,side,side);c.save();
    c.scale(side/1200,side/1200);
    if(print){
      c.fillStyle='#090c12';c.fillRect(0,0,1200,1200);
      field(c,1200,1200);
    }
    stars(c,rng,1200,1200,3050);
    c.translate(600,print?553:585);
    if(print)c.scale(.91,.91);
    halo(c,0,0,570,[[0,'#a5ceff21'],[.62,'#a5ceff08'],[1,'#a5ceff00']]);
    c.save(); c.rotate(rng()*Math.PI);
    for(let i=0;i<8400;i++){
      const t=(rng()-.5)*970;
      const offset=(rng()+rng()+rng()-1.5)*154+Math.sin(t/175)*79;
      circle(c,t,offset,rng()*1.64,'rgba(182,217,255,'+(rng()*.31)+')');
    }
    c.restore();
    c.lineWidth=1.4;
    for(const radius of [138,268,402,456,467]){
      c.strokeStyle=radius===456?'#b6d9ff9c':'#b6d9ff45';
      c.setLineDash(radius<403?[3,8]:[]);
      c.beginPath();c.arc(0,0,radius,0,TAU);c.stroke();
    }
    c.setLineDash([]);
    for(let i=0;i<180;i++){
      const h=i%15===0?29:i%5===0?18:8;
      c.strokeStyle=i%15===0?'#fff9efd9':'#b6d9ff76';
      c.beginPath();c.moveTo(0,-447);c.lineTo(0,h-447);c.stroke();
      if(i%15===0&&i%45){
        c.font='500 18px Outfit,sans-serif';c.fillStyle='#b8cce3bb';c.textAlign='center';
        c.fillText(i*2+'°',0,-482);
      }
      c.rotate(TAU/180);
    }
    c.fillStyle='#fff9ef';c.font='500 27px Outfit,sans-serif';c.textAlign='center';
    for(const [s,x,y] of [['N',0,-493],['E',503,9],['W',-503,9],['S',0,516]])c.fillText(s,x,y);
    c.lineWidth=1.3;c.strokeStyle='#b6d9ff35';
    c.beginPath();c.moveTo(-406,0);c.lineTo(406,0);c.moveTo(0,-406);c.lineTo(0,406);c.stroke();
    c.beginPath();c.ellipse(0,0,406,178,rng()*Math.PI,0,TAU);c.stroke();
    const pts=[],n=10+key%5;
    const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
    for(let k=0;k<450&&pts.length<n;k++){
      const a=TAU*rng(),r=50+Math.sqrt(rng())*320;
      const pt=[Math.cos(a)*r,Math.sin(a)*r];
      if(pts.every(q=>dist(pt,q)>116))pts.push(pt);
    }
    const remaining=pts.slice(1),placed=[pts[0]];
    while(remaining.length){
      let best=Infinity,index=0,source=placed[0];
      for(const point of placed)remaining.forEach((p,j)=>{
        const d=dist(point,p);if(d<best){best=d;source=point;index=j}
      });
      const target=remaining.splice(index,1)[0];
      c.strokeStyle='#d3eaff98';c.lineWidth=2.3;
      c.beginPath();c.moveTo(...source);c.lineTo(...target);c.stroke();
      placed.push(target);
    }
    pts.forEach(([x,y],j)=>{
      const r=j%3===0?29+rng()*16:11+rng()*10;
      glint(c,x,y,r);
      if(j%3===0){c.strokeStyle='#b6d9ff6c';c.lineWidth=1.5;c.beginPath();c.arc(x,y,r*.62,0,TAU);c.stroke()}
    });
    if(print){
      c.setTransform(side/1200,0,0,side/1200,0,0);
      c.textAlign='center';c.fillStyle='#fff9ef';c.font='550 44px Outfit,"PingFang SC",sans-serif';
      c.fillText(name,600,1081,1030);
      c.font='500 16px Outfit,sans-serif';c.fillStyle='#adc6e5';
      c.fillText('Robert     /     STAR ATLAS     ·     '+key.toString(16).toUpperCase().padStart(8,'0'),600,1131);
    }
    c.restore();
    return pts;
  }
  const input=$('seedName'),map=$('chart'),status=$('mapStatus');
  const words=['落在海里的月亮','Midnight','春日来信','远山','慢半拍','Stardust','云外来客','银河漫游','在风里','Whisper','第九颗星','海盐汽水'];
  const readyText='仅在本机生成 · 2048 × 2048 PNG';
  const homeUrl=location.protocol==='file:'?'Robert · Star Atlas':location.origin+location.pathname;
  const linkBase=location.href.split(/[?#]/)[0];
  const ink=map.getContext('2d',{willReadFrequently:true});
  let plotted='',points=[],revision=0;
  const clean=value=>value.normalize('NFC').trim();
  function resetActions(){
    stopChime();
    showSizes(false);
    $('linkFallback').hidden=$('sendToMe').hidden=true;
    input.removeAttribute('aria-invalid');
    revision++;
  }
  function generate(shared=false){
    const name=clean(input.value);
    if(!name||name.length>24){
      input.setAttribute('aria-invalid','true');
      status.textContent=name?'请缩短到 24 个字符以内。':'先写下一个名字或短句。';
      input.focus();return false;
    }
    resetActions();
    const initial=!plotted;
    plotted=name;
    points=chart(ink,plotted,false);
    // A shared link may arrive before the local font has finished loading.
    if(document.fonts&&initial){
      const pending=plotted;
      document.fonts.load('500 27px Outfit').then(()=>{
        if(pending===plotted)points=chart(ink,plotted,false);
      }).catch(()=>{});
    }
    map.setAttribute('aria-label',plotted+' 的专属星图');
    if(!initial){
      map.classList.remove('newMap');void map.offsetWidth;map.classList.add('newMap');
    }
    status.textContent=shared?'已打开分享的星图':initial?readyText:'已生成「'+plotted+'」的星图';
    return true;
  }
  function ensureMap(){
    return (plotted!==''&&clean(input.value)===plotted)||generate();
  }
  function clearSharedHash(){
    if(location.hash.startsWith('#atlas='))history.replaceState(null,'','#atlas');
  }
  input.addEventListener('input',()=>{
    resetActions();clearSharedHash();status.textContent='按回车或点「生成」';
  });
  $('atlasForm').onsubmit=e=>{e.preventDefault();if(generate())input.blur()};
  $('randomMap').onclick=()=>{
    const list=words.filter(item=>item!==plotted);
    input.value=list[Math.floor(Math.random()*list.length)];clearSharedHash();generate();
  };

  // Only deliberate sharing adds a name to a link. Never put it in a query.
  function receive(){
    if(!location.hash.startsWith('#atlas='))return;
    const encoded=location.hash.slice(7);
    let name='';
    try{if(encoded.length<=300)name=clean(decodeURIComponent(encoded))}catch{}
    if(name&&name.length<=24&&!/[\u0000-\u001F\u007F]/.test(name)){
      input.value=name;generate(true);
    }else{
      if(!plotted)generate();
      status.textContent='这个链接无法识别，请重新输入名字。';
    }
    requestAnimationFrame(()=>$('atlas').scrollIntoView({block:'start',behavior:'instant'}));
  }
  window.addEventListener('hashchange',receive);
  $('shareMap').onclick=async()=>{
    if(location.protocol==='file:'){status.textContent='本地预览请保存图片。通过网站访问即可分享链接。';return}
    if(!ensureMap())return;
    const when=revision;
    let link;
    try{link=linkBase+'#atlas='+encodeURIComponent(plotted)}
    catch{status.textContent='请检查输入的文字。';return}
    const done=await copyText(link);
    if(when!==revision)return;
    $('linkFallback').hidden=done;
    status.textContent=done?'链接已复制 · 对方能看到名字':'链接含所填文字，可手动复制';
    if(!done)selectText($('linkText'),link);
  };

  // The same five stars and tones are selected whenever a name is replayed.
  let concert=null;
  const chime=$('chime'),lights=$('lights');
  function chimeButton(active){
    chime.setAttribute('aria-pressed',String(active));
    chime.querySelector('span').textContent=active?'停止':'听星铃';
    chime.querySelector('use').setAttribute('href',active?'#stop':'#notes');
  }
  function stopChime(){
    if(!concert)return;
    const {ctx,bus,notes,frame}=concert;
    concert=null;
    cancelAnimationFrame(frame);
    if(bus){
      const now=ctx.currentTime;
      bus.gain.cancelScheduledValues(now);bus.gain.setTargetAtTime(0,now,.014);
      notes.forEach(osc=>{try{osc.stop(now+.075)}catch{}});
      setTimeout(()=>bus.disconnect(),110);
    }
    lights.replaceChildren();chimeButton(false);
  }
  function illuminate(pt){
    lights.replaceChildren();
    const star=document.createElement('i');
    star.style.left=((600+pt[0])/12)+'%';star.style.top=((585+pt[1])/12)+'%';
    lights.append(star);
  }
  chime.onclick=async()=>{
    if(concert){stopChime();return}
    if(!ensureMap())return;
    const score={notes:[],frame:0,bus:null};
    concert=score;chimeButton(true);
    try{
      const ctx=audioContext();
      if(ctx.state!=='running')await ctx.resume();
      if(concert!==score)return;
      const bus=ctx.createGain();
      score.bus=bus;score.ctx=ctx;bus.gain.value=.42;bus.connect(ctx.destination);
      const rng=generator(seedFrom(plotted)),scale=[0,2,4,7,9,12,14,16,19];
      const order=points.slice().sort((a,b)=>a[0]-b[0]);
      const tune=[];
      let time=ctx.currentTime+.035,prev=-1;
      for(let i=0;i<5;i++){
        const lo=Math.floor(i*order.length/5),hi=Math.floor((i+1)*order.length/5);
        const pt=order[lo+Math.floor(rng()*(hi-lo))];
        let tone=Math.max(0,Math.min(8,Math.round(4-pt[1]/108+(rng()-.5)*3)));
        if(tone===prev)tone=(tone+2)%scale.length;
        prev=tone;
        const hz=293.665*2**(scale[tone]/12);
        tune.push({time,pt});
        for(const [freq,vol,length] of [[1,.24,1.36],[2.006,.055,.7],[3.01,.015,.37]]){
          const osc=ctx.createOscillator(),amp=ctx.createGain();
          osc.frequency.value=hz*freq;
          amp.gain.setValueAtTime(.0001,time);
          amp.gain.exponentialRampToValueAtTime(vol,time+.016);
          amp.gain.exponentialRampToValueAtTime(.0001,time+length);
          osc.connect(amp);amp.connect(bus);osc.start(time);osc.stop(time+length+.04);
          score.notes.push(osc);
        }
        time+=.4+.09*Math.floor(rng()*3);
      }
      // Some muted or disconnected outputs report "running" with a frozen audio clock.
      const start=performance.now(),origin=ctx.currentTime;
      let index=0;
      function frame(){
        if(concert!==score)return;
        const elapsed=(performance.now()-start)/1000;
        const cursor=Math.max(ctx.currentTime,origin+elapsed-.07);
        while(index<tune.length&&cursor>=tune[index].time)illuminate(tune[index++].pt);
        if(cursor>=tune[4].time+1.42){stopChime();return}
        score.frame=requestAnimationFrame(frame);
      }
      frame();
    }catch{
      stopChime();status.textContent='暂时无法播放，请检查浏览器音频设置。';
    }
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopChime()});

  // Keep the original square export and add a 4:5 poster for sharing.
  const sizes=$('sizes'),sizeTrigger=$('openSizes');
  function showSizes(open){
    sizes.hidden=!open;sizeTrigger.setAttribute('aria-expanded',String(open));
  }
  sizeTrigger.onclick=()=>showSizes(sizes.hidden);
  document.addEventListener('click',e=>{if(!e.target.closest('.saveGroup'))showSizes(false)});
  document.addEventListener('focusin',e=>{if(!e.target.closest('.saveGroup'))showSizes(false)});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!sizes.hidden){showSizes(false);sizeTrigger.focus({preventScroll:true})}
  });
  function poster(c,name){
    const w=c.canvas.width,h=c.canvas.height;
    field(c,w,h);stars(c,generator(8101),w,h,3400);
    const square=document.createElement('canvas');square.width=square.height=w;
    chart(square.getContext('2d'),name,false);
    c.drawImage(square,0,122);
    c.fillStyle='#b6d9ff';
    c.font='500 38px Outfit,sans-serif';
    c.textAlign='left';
    const mark=document.querySelector('.logo img');
    if(location.protocol!=='file:' && mark.naturalWidth)c.drawImage(mark,112,89,103,93.34);
    c.fillText('Robert',location.protocol==='file:'?112:245,151);
    c.textAlign='right';c.font='500 31px Outfit,sans-serif';
    c.fillText('STAR  ATLAS    /    '+seedFrom(name).toString(16).toUpperCase().padStart(8,'0'),w-114,148);
    c.textAlign='center';c.fillStyle='#fff9ef';
    c.font='600 108px Outfit,"PingFang SC","Microsoft Yahei",sans-serif';
    c.fillText(name,w/2,2158,1760);
    c.font='400 40px Outfit,"PingFang SC","Microsoft Yahei",sans-serif';c.fillStyle='#c5d1e1';
    c.fillText('画 PCB，写嵌入式程序，造会跑的机器人。',w/2,2268);
    c.strokeStyle='#b6d9ff5e';c.lineWidth=1.6;c.beginPath();c.moveTo(124,2377);c.lineTo(w-124,2377);c.stroke();
    c.fillStyle='#b6d9ff';c.font='500 35px Outfit,sans-serif';
    c.fillText(homeUrl.replace(/\/$/,''),w/2,2471);
  }
  function save(portrait){
    showSizes(false);
    if(!ensureMap())return;
    const out=document.createElement('canvas');out.width=2048;out.height=portrait?2560:2048;
    const exportName=plotted,when=revision;
    if(portrait)poster(out.getContext('2d'),exportName);
    else chart(out.getContext('2d'),exportName,true);
    out.toBlob(blob=>{
      if(!blob){status.textContent='保存失败，请重新尝试。';return}
      const link=document.createElement('a');
      link.href=URL.createObjectURL(blob);link.download='Star-Atlas-'+seedFrom(exportName).toString(16)+(portrait?'-4x5':'')+'.png';
      document.body.append(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(link.href),45000);
      if(when!==revision)return;
      status.textContent='已生成 2048 × '+out.height+' PNG';
      $('sendToMe').hidden=false;
    },'image/png');
  }
  $('saveMap').onclick=$('squareCard').onclick=()=>save(false);
  $('tallCard').onclick=()=>save(true);
  receive();
  function near(element,draw){
    // Prewarm the artwork during idle time even for a full-page capture.
    let ready=false;
    const paint=()=>{if(!ready){ready=true;draw()}};
    if('requestIdleCallback' in window)requestIdleCallback(paint,{timeout:1600});
    else setTimeout(paint,550);
    if(!('IntersectionObserver' in window))return;
    const observer=new IntersectionObserver(([item])=>{
      if(item.isIntersecting){observer.disconnect();paint()}
    },{rootMargin:'450px'});
    observer.observe(element);
  }
  near($('atlas'),()=>{if(!plotted)generate()});
})();

  const chords=[[110,164.81,220,277.18,329.63,493.88],[98,146.83,196,246.94,293.66,440],[130.81,164.81,196,261.63,392,587.33],[87.31,130.81,174.61,220,261.63,392],[123.47,185,246.94,293.66,369.99,554.37],[73.42,110,146.83,220,293.66,369.99]];
  const scenes = ['引力星环','深海潮汐','日冕之心','旋臂星河','双星共舞','星尘花信'];
  const el=id=>document.getElementById(id);
  const posts=[
    {id:'line', tag:'循迹控制', title:'小车入弯时，左右轮该差多少？', paragraphs:[
      '八路灰度传感器能告诉小车黑线偏向哪一边。假设黑线向左偏，左轮就要慢一点，右轮快一点，让车头向左转。偏差越大，通常需要的轮速差也越大。',
      '但给电机不同的占空比，不能保证两侧轮速刚好合适。我的双轮小车还用两个编码器测量实际轮速，每隔 10 毫秒调整一次驱动。',
      '调试时可以把黑线偏差、目标轮速和实测轮速放在同一条时间轴上。入弯时如果目标轮速已经变了，实际速度却跟不上，就能先从电机控制这一段查起。']},
    {id:'gateway', tag:'仓储巡检', title:'一条传感器读数怎么到达电脑？', paragraphs:[
      '智巡慧拣在货架之间巡检。STM32F407 负责行驶和任务切换，ESP32-C5 负责采集环境信息，也承担网关的工作。',
      '车端通过 UART4 和网关双向通信。网关把数据整理成 JSON，再通过 MQTT 发给上位机。电脑下发的任务沿相反方向回到小车。',
      '联调时可以先看串口收到的原始数据，再核对上位机收到的消息。这样能把车内通信和无线传输分开排查。']},
    {id:'atlas', tag:'小站实验', title:'同一个名字，为什么能画出同一张星图？', paragraphs:[
      '在星图工坊输入名字，点一次生成。换成别的名字，再把原来的名字输回去，你会看到熟悉的星星回到原位。',
      '关键在于随机数的起点。工坊先把文字转换成一个数字，用它初始化伪随机数生成器。只要输入和绘图步骤相同，星点的位置和连线就能重现。星铃也从这组星点里选出五颗，按位置依次奏响。',
      '分享链接把文字放在网址的 # 后面。打开链接时，浏览器在本地重新画图。拿到链接的人也能读到原文，适合分享昵称或短句。']}
  ];
  const reader=el('reader');
  const covers=posts.map((post,i)=>{
    const canvas=document.createElement('canvas');
    canvas.width=900;canvas.height=570;drawCover(canvas,i);
    return canvas.toDataURL('image/jpeg',.9);
  });
    posts.forEach((post,i)=>{
      const link=document.createElement('a');
      link.href='#journal/'+post.id;
      link.innerHTML='<img alt=""><small></small><h3></h3><p></p>';
      link.children[0].src=covers[i];
      link.children[1].textContent='0'+(i+1)+'   /   '+post.tag;
      link.children[2].textContent=post.title;
      link.children[3].textContent=post.paragraphs[0];
      el('entries').append(link);
    });
  function closeReader(){
    reader.close();
    history.replaceState(null,'',location.hash.split('/')[0]);
  }
  el('dismiss').onclick=closeReader;
  reader.oncancel=e=>{e.preventDefault();closeReader()};
  reader.onclick=e=>{if(e.target===reader && !reader.matches(':hover'))closeReader()};
  el('copyPost').onclick=async()=>{
    if(location.protocol==='file:'){el('copyPost').textContent='请通过网站分享';return}
    if(await copyText(location.href.split(/[?#]/)[0]+location.hash))el('copyPost').textContent='链接已复制';
    else prompt('请复制文章链接',location.href);
  };
  el('copyMail').onclick=async()=>{
    const mail='Robert1025@qq.com';
    if(await copyText(mail))el('copyMail').textContent='邮箱已复制';
    else prompt('请复制邮箱地址',mail);
  };
  const tools=el('tools');
  for(const event of ['click','focusin'])document.addEventListener(event,e=>{
    if(!tools.contains(e.target))tools.open=false;
  });
  function route(name,hash){
    const idx=posts.findIndex(p=>p.id===hash.split('/')[1]);
    if(idx<0||name!=='journal'){reader.close();return}
    const post=posts[idx];
    el('tag').textContent=post.tag;
    el('postTitle').textContent=post.title;
    el('prose').replaceChildren(...post.paragraphs.map(text=>{
      const p=document.createElement('p');p.textContent=text;return p;
    }));
    el('copyPost').textContent='复制链接';
    el('nextPost').href='#'+name+'/'+posts[(idx+1)%posts.length].id;
    if(!reader.open)reader.showModal();
    reader.scrollTop=0;
  }
  return {route,scenes,chords};
})();
