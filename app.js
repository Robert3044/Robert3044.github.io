let currentEngine = 'baidu';
const engines = {
  baidu: 'https://www.baidu.com/s?wd=',
  bing: 'https://www.bing.com/search?q=',
  github: 'https://github.com/search?q='
};

function initSearch() {
  document.getElementById('search-input').addEventListener('keydown', e => {
    if (e.key === 'Enter') doSearch();
  });
  document.querySelectorAll('#search-engines button').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#search-engines button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentEngine = btn.dataset.engine;
    });
  });
}

function updateClock() {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  const s = String(now.getSeconds()).padStart(2, '0');
  const el = document.getElementById('search-clock');
  if (el) el.textContent = `${h}:${m}:${s}`;
  const hour = now.getHours();
  let greeting = '夜深了，注意休息';
  if (hour >= 5 && hour < 9) greeting = '清晨好，新的一天开始了';
  else if (hour >= 9 && hour < 12) greeting = '上午好，精力充沛';
  else if (hour >= 12 && hour < 14) greeting = '中午好，记得吃饭';
  else if (hour >= 14 && hour < 18) greeting = '下午好，继续加油';
  else if (hour >= 18 && hour < 22) greeting = '晚上好，放松一下';
  const el2 = document.getElementById('search-greeting');
  if (el2) el2.textContent = greeting;
}

function doSearch() {
  const q = document.getElementById('search-input').value.trim();
  if (q) window.open(engines[currentEngine] + encodeURIComponent(q), '_blank');
}

/* ================================================================
   PORTAL PAGE
   ================================================================ */
function initPortal() {
  fetch('https://v1.hitokoto.cn/?c=a&c=b&c=d&c=i&c=k&encode=json')
    .then(r => r.json())
    .then(d => {
      document.getElementById('hitokoto-text').textContent = d.hitokoto;
      document.getElementById('hitokoto-from').textContent = '—— ' + d.from;
    })
    .catch(() => {
      document.getElementById('hitokoto-text').textContent = '生活就像一盒巧克力，你永远不知道下一颗是什么味道。';
      document.getElementById('hitokoto-from').textContent = '—— 阿甘正传';
    });
}


const get = selector => document.querySelector(selector);
const nav = get('#nav');
const chapters = [...document.querySelectorAll('#page-home > section')];
const header = get('#header');
function menu(open){
  if(!open)get('#tools').open=false;
  nav.classList.toggle('open', open);
  get('#menu').setAttribute('aria-expanded',String(open));
}
get('#menu').onclick=()=>menu(!nav.classList.contains('open'));
document.addEventListener('click',e=>{if(!header.contains(e.target))menu(false)});

function highlight(){
  const home = router.currentPage==='home';
  header.classList.toggle('compact',!home || scrollY>48);
  let section=router.currentPage;
  if(home){
    section=chapters.filter(el=>el.getBoundingClientRect().top<innerHeight*.4).at(-1)?.id || 'home';
    if(scrollY+innerHeight>=document.documentElement.scrollHeight-3)section='contact';
  }
  for(const link of nav.querySelectorAll('a')){
    if(link.hash==='#'+section) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }
}

const router={
  currentPage:null,
  go(name){
    if(location.hash==='#'+name)this.show();
    else location.hash=name;
  },
  show(){
    sky.leave();
    if(location.hash==='#lab') history.replaceState(null,'','#portal');
    if(location.hash==='#network'){location.replace('network.html');return}
    if(/^#posts(?:\/|$)/.test(location.hash))history.replaceState(null,'',location.hash.replace('#posts','#journal'));
    const hash=location.hash.slice(1);
    const name=hash.startsWith('atlas=')?'atlas':hash.split('/')[0];
    studio.route(name,hash);
    const chapter=chapters.find(el=>el.id===name);
    const page=['search','portal','games','effects'].includes(name)?name:'home';
    const previous=this.currentPage;
    if(previous!==page){
      if(previous==='games')backToGameList();
      if(previous==='effects')backToEffectList();
      this.currentPage=page;
      document.querySelectorAll('.page').forEach(el=>el.classList.toggle('active',el.id==='page-'+page));
      if(page==='portal')initPortal();
      if(page==='search')updateClock();
    }
    menu(false);
    if(chapter)chapter.scrollIntoView({behavior:previous===page?'auto':'instant'});
    else window.scrollTo({top:0,behavior:'instant'});
    highlight();
  }
};
window.addEventListener('hashchange',()=>router.show());
window.addEventListener('scroll',highlight,{passive:true});
header.addEventListener('click',e=>{
  const link=e.target.closest('a[href^="#"]');
  if(link){
    menu(false);
    if(link.hash===location.hash){e.preventDefault();router.show()}
  }
});
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||get('#reader').open)return;
  menu(false);
  sky.leave();
  if(router.currentPage==='games')backToGameList();
  if(router.currentPage==='effects')backToEffectList();
});
function theme(value){
  document.documentElement.dataset.theme=value;
  document.body.dataset.theme=value;
  get('#theme-toggle').title=value==='light'?'切换深色':'切换浅色';
  get('meta[name=theme-color]').content=value==='light'?'#eff5ff':'#070a12';
}
try {theme(localStorage.getItem('theme')==='light'?'light':'dark')}catch{theme('dark')}
get('#theme-toggle').onclick=()=>{
  const value=document.body.dataset.theme==='light'?'dark':'light';
  theme(value);
  try{localStorage.setItem('theme',value)}catch{}
  sky.resize();
};
if(!document.fullscreenEnabled)get('#fullscreen').hidden=true;
get('#fullscreen').onclick=async()=>{
  if(document.fullscreenElement)await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
};
document.addEventListener('fullscreenchange',()=>{
  const label=document.fullscreenElement?'退出全屏':'全屏';
  get('#fullscreen').setAttribute('aria-label',label);
  get('#fullscreen').title=label;
});

// Fade in a quiet chord with independent slow swells, only after a click.
let audio,volume;
const voices=[];
const sound=get('#sound');
if(!window.AudioContext)sound.hidden=get('#radio').hidden=true;
let track=0;
function tune(i){
  track=i;
  get('#trackName').textContent=studio.scenes[i];
  voices.forEach((note,n)=>note.frequency.setTargetAtTime(studio.chords[i][n],audio.currentTime,.15));
}
get('#home').addEventListener('scenechange',e=>tune((e.detail+3)%6));
get('#listen').onclick=()=>sound.click();
get('#skip').onclick=()=>{
  tune((track+1)%6);
  if(sound.getAttribute('aria-pressed')==='false')sound.click();
};
sound.onclick=async()=>{
  const on=sound.getAttribute('aria-pressed')==='false';
  if(!audio){
    audio=new AudioContext();
    volume=audio.createGain();
    volume.gain.value=0;
    volume.connect(audio.destination);
    studio.chords[track].forEach((frequency,i)=>{
      const note=audio.createOscillator(),amp=audio.createGain();
      const swell=audio.createOscillator(),depth=audio.createGain();
      voices.push(note);note.frequency.value=frequency;
      swell.frequency.value=.045+i*.013;
      amp.gain.value=.06/(1+i*.48);
      depth.gain.value=amp.gain.value*.84;
      swell.connect(depth).connect(amp.gain);
      note.connect(amp).connect(volume);
      swell.start(); note.start();
    });
  }
  if(on)await audio.resume();
  volume.gain.setTargetAtTime(on?.55:0,audio.currentTime,on?.45:.07);
  sound.setAttribute('aria-pressed',String(on));
  get('#listen use').setAttribute('href',on?'#i-pause':'#i-play');
  get('#listen').setAttribute('aria-label',on?'暂停环境音':'播放环境音');
  get('#sound-state').textContent=on?'环境音 · 开':'环境音 · 关';
  if(!on)setTimeout(()=>{if(sound.getAttribute('aria-pressed')==='false')audio.suspend()},550);
};

const clockFormat=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Shanghai',timeStyle:'medium'});
function tick(){
  get('#zone-clock').textContent=clockFormat.format(new Date());
  if(router.currentPage==='search')updateClock();
}
get('#year').textContent=new Date().getFullYear();
get('#uptime-days').textContent=Math.floor((Date.now()-Date.parse('2022-01-12'))/86400000);
initSearch();
router.show();
tick();
setInterval(tick,1000);


document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button]')) {
    e.preventDefault();
    e.target.click();
  }
});
