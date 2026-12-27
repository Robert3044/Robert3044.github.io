/* ================================================================
   EFFECTS
   ================================================================ */
let currentEffectCleanup = null;

function loadEffect(name) {
  try {
    document.getElementById('effect-selector').style.display = 'none';
    document.getElementById('effect-container').style.display = 'block';
    const area = document.getElementById('effect-area');
    area.innerHTML = '';
    if (currentEffectCleanup) { try { currentEffectCleanup(); } catch(e) {} currentEffectCleanup = null; }
    
    if (name === 'sakura') {
      area.innerHTML = '<iframe title="樱花飘落" src="sakura.html" tabindex="-1" style="display:block;width:100%;height:65vh;border:0;border-radius:18px;pointer-events:none"></iframe>';
    }
    else if (name === 'fireworks') initFireworks(area);
    else if (name === 'dragon') initDragonFireworks(area);
    else if (name === '3d') init3DViewer(area);
    else if (name === 'fluid') initFluid(area);
  } catch(e) {
    console.error('Effect load error:', e);
    backToEffectList();
  }
}

function backToEffectList() {
  if (currentEffectCleanup) { try { currentEffectCleanup(); } catch(e) {} currentEffectCleanup = null; }
  var sel = document.getElementById('effect-selector');
  var con = document.getElementById('effect-container');
  var area = document.getElementById('effect-area');
  if (sel) sel.style.display = '';
  if (con) con.style.display = 'none';
  if (area) area.innerHTML = '';
}

/* ---------- FIREWORKS ---------- */
function initFireworks(area) {
  area.innerHTML = `
    <div class="effect-canvas-wrap">
      <canvas id="fw-canvas" width="900" height="500" style="background:#000;border:1px solid #ffffff08"></canvas>
      <div class="effect-controls">
        <button class="btn btn-outline" onclick="fwBurst()">发射</button>
        <button class="btn btn-outline" id="fw-auto-btn" onclick="fwToggleAuto()">自动发射: 关</button>
      </div>
      <p class="game-info">点击画布发射烟花</p>
    </div>`;
  
  const canvas = document.getElementById('fw-canvas');
  const ctx = canvas.getContext('2d');
  let particles = [], autoMode = false, autoTimer;
  
  class Particle {
    constructor(x, y, color) {
      this.x = x; this.y = y;
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 5 + 2;
      this.vx = Math.cos(angle) * speed;
      this.vy = Math.sin(angle) * speed;
      this.life = 1; this.decay = Math.random() * 0.02 + 0.01;
      this.color = color; this.size = Math.random() * 2 + 1;
    }
    update() {
      this.x += this.vx; this.y += this.vy;
      this.vy += 0.04; this.vx *= 0.99; this.life -= this.decay;
    }
    draw() {
      ctx.beginPath(); ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fillStyle = this.color.replace('1)', `${this.life})`);
      ctx.fill();
    }
  }
  
  function burst(x, y) {
    const hue = Math.random() * 360;
    for (let i = 0; i < 80; i++) {
      const color = `hsla(${hue + Math.random()*40 - 20},100%,${50+Math.random()*30}%,1)`;
      particles.push(new Particle(x, y, color));
    }
  }
  
  canvas.addEventListener('click', e => {
    const rect = canvas.getBoundingClientRect();
    burst((e.clientX - rect.left) * canvas.width / rect.width, (e.clientY - rect.top) * canvas.height / rect.height);
  });
  
  window.fwBurst = () => burst(200 + Math.random()*500, 100 + Math.random()*200);
  window.fwToggleAuto = () => {
    autoMode = !autoMode;
    document.getElementById('fw-auto-btn').textContent = `自动发射: ${autoMode ? '开' : '关'}`;
  };
  
  let animId;
  function animate() {
    ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(0, 0, 900, 500);
    if (autoMode && Math.random() < 0.05) burst(100+Math.random()*700, 80+Math.random()*200);
    particles.forEach(p => { p.update(); p.draw(); });
    particles = particles.filter(p => p.life > 0);
    animId = requestAnimationFrame(animate);
  }
  burst(450, 200);
  animate();
  currentEffectCleanup = () => cancelAnimationFrame(animId);
}

/* ---------- DRAGON FIREWORKS ---------- */
function initDragonFireworks(area) {
  area.innerHTML = `
    <div class="effect-canvas-wrap">
      <canvas id="dragon-canvas" width="900" height="500" style="background:linear-gradient(180deg,#0a0015,#1a0030);border:1px solid #ffffff08"></canvas>
      <div style="text-align:center;margin-top:12px">
        <span style="font-size:2rem">🐉</span>
        <span style="font-size:1.2rem;font-weight:700;background:linear-gradient(90deg,#ff4444,#ffaa00);-webkit-background-clip:text;-webkit-text-fill-color:transparent"> 龙年大吉 </span>
      </div>
      <div class="effect-controls">
        <button class="btn btn-danger" onclick="dragonFinale()">终极烟花</button>
      </div>
      <p class="game-info">点击画布任意位置放烟花</p>
    </div>`;
  
  const canvas = document.getElementById('dragon-canvas');
  const ctx = canvas.getContext('2d');
  let rockets = [], particles = [];
  
  class Rocket {
    constructor(x, targetY) {
      this.x = x; this.y = 500; this.targetY = targetY;
      this.vy = -(6 + Math.random()*3); this.trail = [];
      this.color = `hsl(${Math.random()*60 + 350},100%,60%)`;
    }
    update() {
      this.trail.push({x: this.x, y: this.y, life: 20});
      this.y += this.vy; this.vy += 0.05;
      if (this.y <= this.targetY || this.vy >= 0) { this.explode(); return true; }
      return false;
    }
    draw() {
      this.trail.forEach(t => {
        ctx.beginPath(); ctx.arc(t.x, t.y, 2, 0, Math.PI*2);
        ctx.fillStyle = `rgba(255,200,100,${t.life/20})`; ctx.fill();
        t.life--;
      });
      this.trail = this.trail.filter(t => t.life > 0);
      ctx.beginPath(); ctx.arc(this.x, this.y, 3, 0, Math.PI*2);
      ctx.fillStyle = this.color; ctx.fill();
    }
    explode() {
      const count = 60 + Math.random() * 60;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 4 + 1;
        const hue = Math.random() > 0.5 ? Math.random()*30+350 : Math.random()*40+20;
        particles.push({
          x: this.x, y: this.y,
          vx: Math.cos(angle)*speed, vy: Math.sin(angle)*speed,
          life: 1, decay: Math.random()*0.015+0.008,
          color: `hsla(${hue},100%,${50+Math.random()*30}%,1)`,
          size: Math.random()*2.5+0.5
        });
      }
    }
  }
  
  canvas.addEventListener('click', e => {
    const rect = canvas.getBoundingClientRect();
    rockets.push(new Rocket((e.clientX - rect.left) * canvas.width / rect.width, (e.clientY - rect.top) * canvas.height / rect.height));
  });
  
  window.dragonFinale = () => {
    for (let i = 0; i < 15; i++) {
      setTimeout(() => rockets.push(new Rocket(100+Math.random()*700, 60+Math.random()*200)), i * 150);
    }
  };
  
  let autoCount = 0;
  let animId;
  function animate() {
    ctx.fillStyle = 'rgba(10,0,21,0.2)'; ctx.fillRect(0,0,900,500);
    autoCount++;
    if (autoCount % 80 === 0) rockets.push(new Rocket(100+Math.random()*700, 80+Math.random()*200));
    
    rockets = rockets.filter(r => { r.draw(); return !r.update(); });
    particles.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.vy += 0.03; p.vx *= 0.99; p.life -= p.decay;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI*2);
      ctx.fillStyle = p.color.replace('1)', `${p.life})`); ctx.fill();
    });
    particles = particles.filter(p => p.life > 0);
    animId = requestAnimationFrame(animate);
  }
  animate();
  currentEffectCleanup = () => cancelAnimationFrame(animId);
}

/* ---------- 3D VIEWER (WebGL Ray Marching) ---------- */
function init3DViewer(area) {
  area.innerHTML = `
    <div class="effect-canvas-wrap">
      <div class="viewer-3d">
        <canvas id="3d-canvas" width="800" height="500"></canvas>
      </div>
      <div class="effect-controls" style="margin-top:12px">
        <button class="btn btn-outline" onclick="viewer3dPreset(0)">球体</button>
        <button class="btn btn-outline" onclick="viewer3dPreset(1)">曼德尔球</button>
        <button class="btn btn-outline" onclick="viewer3dPreset(2)">海葵</button>
      </div>
      <p class="game-info">拖拽旋转 · 滚轮缩放 · 右键平移</p>
    </div>`;
  
  const canvas = document.getElementById('3d-canvas');
  const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
  if (!gl) { area.innerHTML = '<p style="text-align:center;color:var(--text2)">您的浏览器不支持WebGL</p>'; return; }
  
  const vsSource = `attribute vec2 pos;void main(){gl_Position=vec4(pos,0,1);}`;
  
  const fsPresets = [
    // Sphere
    `precision mediump float;
    uniform vec2 res;uniform float time;uniform vec3 cam;
    float sdf(vec3 p){return length(p)-1.2;}
    void main(){
      vec2 uv=(gl_FragCoord.xy-res/2.)/min(res.x,res.y);
      vec3 ro=cam,rd=normalize(vec3(uv,-1.5));
      float t=0.;bool hit=false;
      for(int i=0;i<80;i++){
        vec3 p=ro+rd*t;float d=sdf(p);
        if(d<0.001){hit=true;break;}if(t>20.)break;t+=d;
      }
      if(hit){
        vec3 p=ro+rd*t;vec3 n=normalize(vec3(sdf(p+vec3(.001,0,0))-sdf(p-vec3(.001,0,0)),sdf(p+vec3(0,.001,0))-sdf(p-vec3(0,.001,0)),sdf(p+vec3(0,0,.001))-sdf(p-vec3(0,0,.001))));
        float diff=max(dot(n,normalize(vec3(1,1,-1))),0.);
        float spec=pow(max(dot(reflect(-normalize(vec3(1,1,-1)),n),-rd),0.),32.);
        vec3 col=vec3(1.,.48,.54)*diff+vec3(1)*spec*.5+vec3(.1,.02,.05);
        gl_FragColor=vec4(col,1);
      } else {gl_FragColor=vec4(.04,.03,.06,1);}
    }`,
    // Mandelbulb
    `precision mediump float;
    uniform vec2 res;uniform float time;uniform vec3 cam;
    float mandelbulb(vec3 p){
      vec3 z=p;float dr=1.,r=0.;
      for(int i=0;i<8;i++){
        r=length(z);if(r>2.)break;
        float theta=acos(z.z/r),phi=atan(z.y,z.x);
        dr=pow(r,7.)*8.*dr+1.;
        float zr=pow(r,8.);theta*=8.;phi*=8.;
        z=zr*vec3(sin(theta)*cos(phi),sin(theta)*sin(phi),cos(theta))+p;
      }
      return .5*log(r)*r/dr;
    }
    void main(){
      vec2 uv=(gl_FragCoord.xy-res/2.)/min(res.x,res.y);
      vec3 ro=cam,rd=normalize(vec3(uv,-1.5));
      float t=0.;bool hit=false;
      for(int i=0;i<100;i++){
        vec3 p=ro+rd*t;float d=mandelbulb(p);
        if(d<0.001){hit=true;break;}if(t>20.)break;t+=d;
      }
      if(hit){
        vec3 p=ro+rd*t;
        float ao=1.-float(t)/8.;
        vec3 col=mix(vec3(.7,.3,.86),vec3(1.,.48,.54),ao)*ao;
        gl_FragColor=vec4(col,1);
      } else {gl_FragColor=vec4(.04,.02,.06,1);}
    }`,
    // Anemone
    `precision mediump float;
    uniform vec2 res;uniform float time;uniform vec3 cam;
    float sdf(vec3 p){
      float d=length(p)-1.5;
      d=min(d,length(p.xz)-.3+sin(p.y*4.+time)*.15);
      d=min(d,length(p.yz)-.3+sin(p.x*3.+time*.7)*.15);
      d=min(d,length(p.xy)-.3+cos(p.z*5.+time*1.3)*.15);
      return d;
    }
    void main(){
      vec2 uv=(gl_FragCoord.xy-res/2.)/min(res.x,res.y);
      vec3 ro=cam,rd=normalize(vec3(uv,-1.5));
      float t=0.;bool hit=false;
      for(int i=0;i<80;i++){
        vec3 p=ro+rd*t;float d=sdf(p);
        if(d<0.002){hit=true;break;}if(t>20.)break;t+=d;
      }
      if(hit){
        vec3 p=ro+rd*t;vec3 n=normalize(vec3(sdf(p+vec3(.002,0,0))-sdf(p-vec3(.002,0,0)),sdf(p+vec3(0,.002,0))-sdf(p-vec3(0,.002,0)),sdf(p+vec3(0,0,.002))-sdf(p-vec3(0,0,.002))));
        float diff=max(dot(n,normalize(vec3(1,1,-1))),0.);
        vec3 col=vec3(.37,.92,.83)*diff+vec3(.05,.02,.08);
        gl_FragColor=vec4(col,1);
      } else {gl_FragColor=vec4(.03,.04,.05,1);}
    }`
  ];
  
  let currentPreset = 0;
  let camDist = 3.5, camRotX = 0, camRotY = 0, panX = 0, panY = 0;
  let program, timeUniform, camUniform, resUniform, animId;
  
  function createProgram(fsSource) {
    const vs = gl.createShader(gl.VERTEX_SHADER);
    gl.shaderSource(vs, vsSource); gl.compileShader(vs);
    const fs = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(fs, fsSource); gl.compileShader(fs);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error('Shader link error:', gl.getProgramInfoLog(prog));
      return null;
    }
    return prog;
  }
  
  function setupGL() {
    if (program) gl.deleteProgram(program);
    program = createProgram(fsPresets[currentPreset]);
    if (!program) return;
    gl.useProgram(program);
    
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
    const pos = gl.getAttribLocation(program, 'pos');
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
    
    timeUniform = gl.getUniformLocation(program, 'time');
    camUniform = gl.getUniformLocation(program, 'cam');
    resUniform = gl.getUniformLocation(program, 'res');
    gl.uniform2f(resUniform, canvas.width, canvas.height);
  }
  
  function getCam() {
    const cx = camDist * Math.sin(camRotY) * Math.cos(camRotX) + panX;
    const cy = camDist * Math.sin(camRotX) + panY;
    const cz = camDist * Math.cos(camRotY) * Math.cos(camRotX);
    return [cx, cy, cz];
  }
  
  // Mouse controls
  let dragging = false, rightDrag = false, lastM = {x:0,y:0};
  canvas.addEventListener('mousedown', e => {
    if (e.button === 2) rightDrag = true; else dragging = true;
    lastM = {x: e.clientX, y: e.clientY}; e.preventDefault();
  });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  window.addEventListener('mouseup', () => { dragging = false; rightDrag = false; });
  canvas.addEventListener('mousemove', e => {
    const dx = e.clientX - lastM.x, dy = e.clientY - lastM.y;
    if (dragging) { camRotY += dx * 0.01; camRotX += dy * 0.01; camRotX = Math.max(-1.5, Math.min(1.5, camRotX)); }
    if (rightDrag) { panX -= dx * 0.005; panY += dy * 0.005; }
    lastM = {x: e.clientX, y: e.clientY};
  });
  canvas.addEventListener('wheel', e => { camDist += e.deltaY * 0.005; camDist = Math.max(1.5, Math.min(10, camDist)); e.preventDefault(); }, {passive: false});
  
  window.viewer3dPreset = function(i) { currentPreset = i; setupGL(); };
  
  const startTime = Date.now();
  function render() {
    if (!program) { animId = requestAnimationFrame(render); return; }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1f(timeUniform, (Date.now() - startTime) / 1000);
    const cam = getCam();
    gl.uniform3f(camUniform, cam[0], cam[1], cam[2]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    animId = requestAnimationFrame(render);
  }
  
  setupGL();
  render();
  currentEffectCleanup = () => { cancelAnimationFrame(animId); };
}

/* ---------- FLUID SIMULATION ---------- */
function initFluid(area) {
  area.innerHTML = `
    <div class="effect-canvas-wrap">
      <canvas id="fluid-canvas" width="800" height="500" style="border:1px solid #ffffff08"></canvas>
      <p class="game-info" style="margin-top:12px">在画布上拖动鼠标/手指来搅动流体</p>
    </div>`;
  
  const canvas = document.getElementById('fluid-canvas');
  const gl = canvas.getContext('webgl', {alpha: false, premultipliedAlpha: false});
  if (!gl) { area.innerHTML = '<p style="text-align:center;color:var(--text2)">您的浏览器不支持WebGL</p>'; return; }
  
  const ext = gl.getExtension('OES_texture_half_float');
  const ext2 = gl.getExtension('OES_texture_half_float_linear');
  let halfFloatType = ext ? ext.HALF_FLOAT_OES : gl.UNSIGNED_BYTE;
  
  const W = 256, H = 160;
  
  function createFBO(w, h) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, halfFloatType, null);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return {tex, fbo, w, h};
  }
  
  function createDoubleFBO(w, h) {
    return { read: createFBO(w,h), write: createFBO(w,h), swap() { [this.read, this.write] = [this.write, this.read]; } };
  }
  
  function compileShader(type, source) {
    const s = gl.createShader(type);
    gl.shaderSource(s, source); gl.compileShader(s);
    return s;
  }
  
  function createProgram(vs, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, compileShader(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compileShader(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    return p;
  }
  
  const quadBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
  
  function drawQuad(prog) {
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    const pos = gl.getAttribLocation(prog, 'aPosition');
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  
  const baseVS = `attribute vec2 aPosition;varying vec2 vUv;void main(){vUv=aPosition*.5+.5;gl_Position=vec4(aPosition,0,1);}`;
  
  const splatProg = createProgram(baseVS, `
    precision mediump float;varying vec2 vUv;
    uniform sampler2D uTarget;uniform vec2 point;uniform float radius;uniform vec3 color;uniform float aspectRatio;
    void main(){
      vec2 p=vUv-point;p.x*=aspectRatio;
      vec3 splat=exp(-dot(p,p)/radius)*color;
      vec3 base=texture2D(uTarget,vUv).xyz;
      gl_FragColor=vec4(base+splat,1);
    }`);
  
  const advectProg = createProgram(baseVS, `
    precision mediump float;varying vec2 vUv;
    uniform sampler2D uVelocity;uniform sampler2D uSource;uniform vec2 texelSize;uniform float dt;uniform float dissipation;
    void main(){
      vec2 coord=vUv-dt*texture2D(uVelocity,vUv).xy*texelSize;
      vec4 result=dissipation*texture2D(uSource,coord);
      gl_FragColor=result;
    }`);
  
  const displayProg = createProgram(baseVS, `
    precision mediump float;varying vec2 vUv;
    uniform sampler2D uTexture;
    void main(){
      vec3 c=texture2D(uTexture,vUv).rgb;
      gl_FragColor=vec4(c,1);
    }`);
  
  const velocity = createDoubleFBO(W, H);
  const dye = createDoubleFBO(W, H);
  
  let lastMouse = null, mouseDown = false;
  const aspectRatio = canvas.width / canvas.height;
  
  function getUV(e) {
    const rect = canvas.getBoundingClientRect();
    const t = e.touches ? e.touches[0] : e;
    return [(t.clientX - rect.left) / rect.width, 1 - (t.clientY - rect.top) / rect.height];
  }
  
  canvas.addEventListener('mousedown', e => { mouseDown = true; lastMouse = getUV(e); });
  canvas.addEventListener('mouseup', () => { mouseDown = false; lastMouse = null; });
  canvas.addEventListener('mousemove', e => {
    if (!mouseDown) return;
    const uv = getUV(e);
    if (lastMouse) {
      const dx = uv[0] - lastMouse[0], dy = uv[1] - lastMouse[1];
      gl.useProgram(splatProg);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, velocity.read.tex);
      gl.uniform1i(gl.getUniformLocation(splatProg, 'uTarget'), 0);
      gl.uniform2f(gl.getUniformLocation(splatProg, 'point'), uv[0], uv[1]);
      gl.uniform1f(gl.getUniformLocation(splatProg, 'radius'), 0.0005);
      gl.uniform3f(gl.getUniformLocation(splatProg, 'color'), dx * 10, dy * 10, 0);
      gl.uniform1f(gl.getUniformLocation(splatProg, 'aspectRatio'), aspectRatio);
      drawQuad(splatProg);
      gl.bindFramebuffer(gl.FRAMEBUFFER, velocity.write.fbo);
      gl.viewport(0, 0, W, H);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      velocity.swap();
      
      const hue = Math.random() * 360;
      const r = Math.sin(hue * 0.0174) * 0.5 + 0.5;
      const g = Math.sin((hue + 120) * 0.0174) * 0.5 + 0.5;
      const b = Math.sin((hue + 240) * 0.0174) * 0.5 + 0.5;
      gl.useProgram(splatProg);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, dye.read.tex);
      gl.uniform1i(gl.getUniformLocation(splatProg, 'uTarget'), 0);
      gl.uniform3f(gl.getUniformLocation(splatProg, 'color'), r * 0.8, g * 0.8, b * 0.8);
      drawQuad(splatProg);
      gl.bindFramebuffer(gl.FRAMEBUFFER, dye.write.fbo);
      gl.viewport(0, 0, W, H);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      dye.swap();
    }
    lastMouse = uv;
  });
  
  canvas.addEventListener('touchstart', e => { e.preventDefault(); mouseDown = true; lastMouse = getUV(e); });
  canvas.addEventListener('touchend', () => { mouseDown = false; lastMouse = null; });
  canvas.addEventListener('touchmove', e => {
    e.preventDefault();
    const uv = getUV(e);
    if (lastMouse) {
      const dx = uv[0] - lastMouse[0], dy = uv[1] - lastMouse[1];
      gl.useProgram(splatProg);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, velocity.read.tex);
      gl.uniform1i(gl.getUniformLocation(splatProg, 'uTarget'), 0);
      gl.uniform2f(gl.getUniformLocation(splatProg, 'point'), uv[0], uv[1]);
      gl.uniform1f(gl.getUniformLocation(splatProg, 'radius'), 0.0005);
      gl.uniform3f(gl.getUniformLocation(splatProg, 'color'), dx * 10, dy * 10, 0);
      gl.uniform1f(gl.getUniformLocation(splatProg, 'aspectRatio'), aspectRatio);
      drawQuad(splatProg);
      gl.bindFramebuffer(gl.FRAMEBUFFER, velocity.write.fbo); gl.viewport(0,0,W,H);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); velocity.swap();
      
      const hue = Math.random() * 360;
      const r = Math.sin(hue*0.0174)*0.5+0.5, g = Math.sin((hue+120)*0.0174)*0.5+0.5, b = Math.sin((hue+240)*0.0174)*0.5+0.5;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, dye.read.tex);
      gl.uniform1i(gl.getUniformLocation(splatProg, 'uTarget'), 0);
      gl.uniform3f(gl.getUniformLocation(splatProg, 'color'), r*0.8, g*0.8, b*0.8);
      drawQuad(splatProg);
      gl.bindFramebuffer(gl.FRAMEBUFFER, dye.write.fbo); gl.viewport(0,0,W,H);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); dye.swap();
    }
    lastMouse = uv;
  });
  
  let animId;
  function simulate() {
    gl.useProgram(advectProg);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, velocity.read.tex);
    gl.uniform1i(gl.getUniformLocation(advectProg, 'uVelocity'), 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, velocity.read.tex);
    gl.uniform1i(gl.getUniformLocation(advectProg, 'uSource'), 1);
    gl.uniform2f(gl.getUniformLocation(advectProg, 'texelSize'), 1/W, 1/H);
    gl.uniform1f(gl.getUniformLocation(advectProg, 'dt'), 0.016);
    gl.uniform1f(gl.getUniformLocation(advectProg, 'dissipation'), 0.99);
    gl.bindFramebuffer(gl.FRAMEBUFFER, velocity.write.fbo); gl.viewport(0,0,W,H);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); velocity.swap();
    
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, dye.read.tex);
    gl.uniform1i(gl.getUniformLocation(advectProg, 'uSource'), 1);
    gl.uniform1f(gl.getUniformLocation(advectProg, 'dissipation'), 0.985);
    gl.bindFramebuffer(gl.FRAMEBUFFER, dye.write.fbo); gl.viewport(0,0,W,H);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); dye.swap();
    
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(displayProg);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, dye.read.tex);
    gl.uniform1i(gl.getUniformLocation(displayProg, 'uTexture'), 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    
    animId = requestAnimationFrame(simulate);
  }
  
  // Initial splash
  setTimeout(() => {
    gl.useProgram(splatProg);
    for (let i = 0; i < 5; i++) {
      const x = 0.2 + Math.random() * 0.6, y = 0.2 + Math.random() * 0.6;
      const hue = Math.random() * 360;
      const r = Math.sin(hue*0.0174)*0.5+0.5, g = Math.sin((hue+120)*0.0174)*0.5+0.5, b = Math.sin((hue+240)*0.0174)*0.5+0.5;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, dye.read.tex);
      gl.uniform1i(gl.getUniformLocation(splatProg, 'uTarget'), 0);
      gl.uniform2f(gl.getUniformLocation(splatProg, 'point'), x, y);
      gl.uniform1f(gl.getUniformLocation(splatProg, 'radius'), 0.003);
      gl.uniform3f(gl.getUniformLocation(splatProg, 'color'), r*0.6, g*0.6, b*0.6);
      gl.uniform1f(gl.getUniformLocation(splatProg, 'aspectRatio'), aspectRatio);
      drawQuad(splatProg);
      gl.bindFramebuffer(gl.FRAMEBUFFER, dye.write.fbo); gl.viewport(0,0,W,H);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); dye.swap();
    }
  }, 100);
  
  simulate();
  currentEffectCleanup = () => cancelAnimationFrame(animId);
}

