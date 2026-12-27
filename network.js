'use strict';
(()=>{

document.getElementById('year').textContent=new Date().getFullYear();
function seedRandom(seed){return ()=>{seed=Math.imul(1664525,seed)+1013904223|0;return (seed>>>0)/4294967296}}
function heroCanvas(render,pixel){
  const canvas=document.querySelector('.hero canvas'),ctx=canvas.getContext('2d');
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const ratio=pixel?(w>730?.43:.72):Math.min(2,window.devicePixelRatio||1);
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    if(!pixel)ctx.scale(ratio,ratio);
    render(ctx,pixel?canvas.width:w,pixel?canvas.height:h,w<=730)
  }
  new ResizeObserver(resize).observe(canvas);
  resize()
}

const $=id=>document.getElementById(id),run=$('run'),geo=$('geo'),mask=$('mask');
function globe(c,w,h,mobile){
  const random=seedRandom(330),circle=Math.PI*2;
  const x0=w*(mobile?.782:.741),y0=h*(mobile?.77:.55),r=Math.min(h*(mobile?.195:.35),w*(mobile?.204:.181));
  const glow=c.createRadialGradient(x0,y0,0,x0,y0,r*1.95);
  glow.addColorStop(0,'#30496d');glow.addColorStop(.55,'#14253d');glow.addColorStop(1,'#090c12');
  c.fillStyle=glow;c.fillRect(0,0,w,h);
  for(let i=0;i<w*.7;i++){
    const x=random()*w,y=random()*h;
    c.fillStyle='rgba(205,228,255,'+(.1+random()*.59)+')';
    const size=random()*1.6;c.fillRect(x,y,size,size)
  }
  c.save();c.translate(x0,y0);c.rotate(-.21);c.scale(r,r);
  function dot(x,y,size,color){c.fillStyle=color;c.beginPath();c.arc(x,y,size,0,circle);c.fill()}
  function path(color,weight,draw){c.beginPath();draw();c.strokeStyle=color;c.lineWidth=weight/r;c.stroke()}
  for(const radius of [1.08,1.19,1.34]){
    c.setLineDash([.014,.028]);path('#acccfc50',1,()=>c.arc(0,0,radius,0,circle))
  }
  c.setLineDash([]);
  const g=c.createRadialGradient(-.57,-.61,0,0,0,1);
  g.addColorStop(0,'#42648c');g.addColorStop(.4,'#1b3b60');g.addColorStop(.94,'#0c172b');g.addColorStop(1,'#3a597c');
  dot(0,0,1,g);
  const rad=Math.PI/180;
  function project(lon,lat){
    const a=(lon-85)*rad,b=lat*rad;
    const y=-Math.sin(b),z=Math.cos(a)*Math.cos(b);
    return [Math.sin(a)*Math.cos(b),.932*y+.362*z,.932*z-.362*y]
  }
  const continents=[
    [[-12,36],[8,36],[30,31],[42,12],[51,11],[43,-3],[40,-17],[33,-25],[20,-35],[10,-24],[-5,4],[-18,15]],
    [[-10,36],[-6,44],[0,50],[12,56],[19,70],[40,67],[72,72],[102,78],[135,71],[167,68],[180,60],[162,50],[137,56],[142,44],[130,39],[128,33],[120,40],[123,30],[110,20],[106,8],[102,12],[104,0],[97,12],[91,22],[87,21],[78,6],[72,20],[66,25],[58,26],[56,19],[49,13],[37,22],[34,33],[27,41],[13,44],[11,37]],
    [[113,-23],[128,-14],[135,-12],[139,-18],[144,-11],[154,-28],[146,-39],[139,-35],[131,-31],[115,-35]],
    [[96,5],[111,0],[116,6],[120,-4],[133,-4],[140,-1],[153,-9],[135,-8],[121,-9],[104,-6]],
    [[130,31],[140,40],[142,46],[145,45],[141,35],[135,32]],
    [[119,18],[125,15],[126,6],[122,7]],[[47,-12],[50,-16],[46,-26],[43,-24]]
  ];
  function inside(x,y,p){
    let ok=false;
    for(let i=0,j=p.length-1;i<p.length;j=i++){
      const a=p[i],b=p[j];
      if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])ok=!ok
    }return ok
  }
  function curve(points){
    let on=false;
    for(const [x,y,z] of points){if(z>0){if(on)c.lineTo(x,y);else c.moveTo(x,y)}on=z>0}
  }
  path('#bbdbff38',.72,()=>{
    for(let lat=-75;lat<=75;lat+=15)curve(Array.from({length:181},(_,j)=>project(j*2,lat)));
    for(let lon=0;lon<360;lon+=15)curve(Array.from({length:91},(_,j)=>project(lon,j*2-90)))
  });
  for(let a=-50;a<=77;a+=2.1)for(let b=-15;b<=183;b+=2.1/Math.cos(a*rad)){
    if(!continents.some(p=>inside(b,a,p)))continue;
    const [x,y,z]=project(b,a);if(z>.025)dot(x,y,.007,'rgba(182,217,255,'+(.39+random()*.55)+')')
  }
  path('#bddcffb3',1.3,()=>c.arc(0,0,1,0,circle));
  const [x,y]=project(115,31);
  for(const [lon,lat,bend] of [[3,51,-.82],[77,18,-.33],[104,1,.14],[151,-34,-.13],[35,-18,.65],[140,42,-.37]]){
    const [a,b]=project(lon,lat);
    path('#ecf6ffb0',1,()=>{c.moveTo(x,y);c.quadraticCurveTo((x+a)/2+.1,(y+b)/2+bend,a,b)});
    dot(a,b,.04,'#b6d9ff40');dot(a,b,.016,'#fff9ef')
  }
  c.shadowColor='#b6d9ff';c.shadowBlur=12;dot(x,y,.036,'#fff9ef');path('#fff9ef',1,()=>c.arc(x,y,.073,0,circle));
  c.restore()
}
heroCanvas(globe,false);
const configs=[{name:'国内节点',source:'IPIP',url:'https://myip.ipip.net/'}, {name:'国际出口',source:'Cloudflare',url:'https://speed.cloudflare.com/cdn-cgi/trace'}];
const rows=[['place','归属地'],['org','运营商 / 机构'],['asn','ASN'],['type','网络属性'],['risk','风险标记']];
const panels=configs.map((cfg,i)=>{
  const panel=document.createElement('article');
  panel.className='route';
  panel.innerHTML='<div class="row"><h3><span>0'+(i+1)+'</span>'+cfg.name+'</h3><span class="grade" data-state="idle">待检测</span></div>'+
  '<div class="identity row"><span class="ip empty">—</span><input hidden readonly aria-label="手动复制 IP"><button class="icon" aria-label="复制'+cfg.name+' IP" title="复制 IP" disabled><svg viewBox="0 0 24 24"><rect x="8" y="8" width="13" height="13" rx="3"/><path d="M5 16H3V3h13v2"/></svg></button></div>'+
  '<dl>'+rows.map(([key,label])=>'<div><dt>'+label+'</dt><dd class="'+key+'">—</dd></div>').join('')+'</dl>'+
  '<div class="stats"><span>响应中位数<b class="latency">—</b></span><span>波动<b class="jitter">—</b></span><span>成功请求<b class="success">—</b></span></div>'+
  '<canvas class="samples" width="640" height="95" aria-hidden="true"></canvas><p class="source"></p>';
  document.querySelector('.routes').append(panel);
  const find=sel=>panel.querySelector(sel);
  const item={find,cfg,values:[],sources:[],addr:'',label:cfg.source,changed:false};
  find('button').onclick=()=>copy(item);
  graph(item);source(item);return item
});
let hidden=false,busy=false,cache=new Map();
function display(p){
  const node=p.find('.ip'),addr=p.addr;
  node.className='ip'+(!addr?' empty':addr.includes(':')?' long':'');
  node.textContent=addr?(hidden?'••••••••':addr):busy?'检测中…':'—';
  p.find('button').disabled=!addr||hidden;
  const box=p.find('input');box.value='';box.hidden=true;node.hidden=false
}
async function copy(p){
  if(!p.addr||hidden)return;
  let success=false;
  try{await navigator.clipboard.writeText(p.addr);success=true}catch{
    const box=p.find('input');box.value=p.addr;box.hidden=false;p.find('.ip').hidden=true;
    box.focus();box.select();try{success=document.execCommand('copy')}catch{}
    if(success)display(p)
  }
  if(success){p.find('.source').textContent='已复制 IP';setTimeout(()=>source(p),1500)}
  else p.find('.source').textContent='请长按或使用快捷键复制地址'
}
mask.onclick=()=>{
  hidden=!hidden;mask.setAttribute('aria-pressed',String(hidden));
  mask.querySelector('span').textContent=hidden?'显示 IP':'隐藏 IP';panels.forEach(display)
};
geo.onchange=()=>{$('privacy').firstChild.textContent=geo.checked?'开始后会访问 IPIP 和国际节点，并将两端公网 IP 提交给第三方查询。':'仅访问 IPIP 和国际测点，不额外提交地址查询归属。'};
geo.onchange();
$('privacy').querySelector('a').onclick=()=>{$('sources').open=true};
function source(p){
  p.find('.source').textContent='测点 · '+p.label+(p.addr?(p.addr.includes(':')?' · IPv6':' · IPv4'):'')+(p.sources.length?'　查询 · '+p.sources.join(' / '):'')+(p.changed?'　检测期间地址有变化':'')
}
function graph(p){
  const c=p.find('canvas').getContext('2d'),data=p.values,top=Math.max(100,...data)*1.16;
  c.clearRect(0,0,640,95);c.lineWidth=1;
  for(const y of [10,47,85]){
    c.beginPath();c.moveTo(10,y);c.lineTo(630,y);c.strokeStyle='#adcfff26';c.stroke()
  }
  let prev;
  data.forEach((v,j)=>{
    const x=10+j*155,y=85-(v||0)*78/top;
    if(prev&&v!=null){
      c.lineWidth=2;c.strokeStyle='#b6d9ff';c.beginPath();c.moveTo(...prev);c.lineTo(x,y);c.stroke();
      c.lineTo(x,87);c.lineTo(prev[0],87);c.closePath();c.fillStyle='#98c8ff18';c.fill()
    }
    c.fillStyle=v==null?'#ffa573':'#fff9ef';c.beginPath();c.arc(x,y,5,0,2*Math.PI);c.fill();
    prev=v==null?null:[x,y]
  })
}
function stats(p,done=false){
  const a=p.values.filter(v=>v!=null).sort((a,b)=>a-b),n=a.length;
  const med=n?(a[(n-1)>>1]+a[n>>1])/2:0;
  const diffs=[];p.values.forEach((v,i)=>{if(i&&v!=null&&p.values[i-1]!=null)diffs.push(Math.abs(v-p.values[i-1]))});
  const jitter=diffs.reduce((a,b)=>a+b,0)/(diffs.length||1);
  p.find('.latency').textContent=n?Math.round(med)+' ms':'—';
  p.find('.jitter').textContent=diffs.length?Math.round(jitter)+' ms':'—';
  p.find('.success').textContent=n+' / '+p.values.length;
  let grade='采样中';
  if(done){
    grade=!n?'无法连接':n<3?'样本不足':med>=400||jitter>=120||n/p.values.length<.8?'波动较大':n===p.values.length&&med<180&&jitter<60?'流畅':'一般'
  }
  p.find('.grade').textContent=grade;
  p.find('.grade').dataset.state=done&&['无法连接','样本不足','波动较大'].includes(grade)?'bad':'ok';graph(p)
}
function canonical(raw){
  const s=String(raw||'').trim();
  if(!s||s.length>45||!/^[a-fA-F0-9:.]+$/.test(s))return '';
  if(s.includes(':')){try{return new URL('http://['+s+']/').hostname.slice(1,-1)}catch{return ''}}
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(s)&&s.split('.').every(n=>+n<256)?s:''
}
function isPublic(ip){
  if(ip.includes(':'))return !/^(::|f[cd]|fe[89ab]|ff|2001:db8:)/i.test(ip);
  const [a,b]=ip.split('.').map(Number);
  return a>0&&a!==10&&a!==127&&a<224&&!(a===169&&b===254||a===192&&b===168||a===172&&b>=16&&b<=31||a===100&&b>=64&&b<=127)
}
async function request(url,timeout=3800){
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),timeout);
  try{
    const r=await fetch(url,{signal:ctrl.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
    if(!r.ok)throw Error('http');
    return await r.text()
  }finally{clearTimeout(timer)}
}
async function lookup(ip){
  const data={sources:[]};
  async function load(url){
    const info=JSON.parse(await request(url,3200));
    if(canonical(info.ip)!==ip||info.success===false||info.error)throw Error('metadata');
    return info
  }
  async function places(){
    try{
      const a=await load('https://ipwho.is/'+ip+'?lang=zh-CN');
      data.place=[...new Set([a.country,a.region,a.city].filter(Boolean))].join(' · ');
      data.org=a.connection?.isp||a.connection?.org;
      data.asn=a.connection?.asn?'AS'+a.connection.asn:'';
      data.sources.push('IPWhois')
    }catch{}
  }
  async function traits(){
    try{
      const a=await load('https://api.ipapi.is/?q='+ip);
      const labels=[['is_datacenter','数据中心'],['is_mobile','移动网络'],['is_satellite','卫星'],['is_anycast','任播']];
      const risk=[['is_vpn','VPN'],['is_proxy','代理'],['is_tor','Tor'],['is_abuser','滥用记录']];
      const list=xs=>xs.filter(([k])=>a[k]===true).map(([,name])=>name).join(' · ');
      data.type=list(labels)||({isp:'运营商网络',hosting:'托管网络',business:'企业网络',education:'教育网络',government:'政府网络'})[a.asn?.type];
      data.risk=list(risk)||(risk.every(([k])=>a[k]===false)?'来源未标记':'');
      data.backup={place:[a.location?.country,a.location?.city].filter(Boolean).join(' · '),org:a.asn?.org,asn:a.asn?.asn?'AS'+a.asn.asn:''};
      data.sources.push('ipapi.is')
    }catch{}
  }
  try{
    const a=await load('https://api.ipquery.io/'+ip);
    if(!a.location||!a.isp||!a.risk)throw Error('partial');
    const r=a.risk,loc=a.location,isp=a.isp;
    let name=loc.country;
    if(/^[A-Z]{2}$/.test(loc.country_code)&&Intl.DisplayNames){
      name=new Intl.DisplayNames(['zh-CN'],{type:'region'}).of(loc.country_code)||name
    }
    data.place=[...new Set([name,loc.state,loc.city].filter(Boolean))].join(' · ');
    data.asn=isp.asn;data.org=isp.isp||isp.org;
    data.type=[r.is_datacenter===true?'数据中心':'',r.is_mobile===true?'移动网络':''].filter(Boolean).join(' · ')||'未知';
    const flags=['vpn','proxy','tor'].filter(k=>r['is_'+k]===true).map(k=>({vpn:'VPN',proxy:'代理',tor:'Tor'})[k]);
    if(!flags.length&&['is_vpn','is_proxy','is_tor'].every(k=>r[k]===false))flags.push('未标记代理');
    if(Number.isFinite(r.risk_score))flags.push('风险分 '+r.risk_score);
    data.risk=flags.join(' · ');
    data.sources.push('IPQuery');return data
  }catch{}
  await Promise.all([places(),traits()]);
  for(const k of ['place','org','asn'])if(!data[k])data[k]=data.backup?.[k];
  return data
}
async function describe(p){
  const ip=p.addr;
  if(!ip||!geo.checked||!isPublic(ip)){
    for(const [key] of rows)p.find('.'+key).textContent=!ip?'—':!geo.checked?'未查询':'非公网地址';
    return
  }
  if(!cache.has(ip))cache.set(ip,lookup(ip));
  const info=await cache.get(ip);p.sources=info.sources;
  for(const [key] of rows)p.find('.'+key).textContent=info[key]||'未知';
  source(p)
}
function readAddress(url,body){
  const host=new URL(url).hostname;
  if(host==='myip.ipip.net')return body.match(/\bIP\s*[:：]\s*([\da-f:.]+)/i)?.[1];
  if(host==='speed.cloudflare.com')return body.match(/^ip=(.+)$/m)?.[1];
  return JSON.parse(body).ip;
}
async function sample(p){
  let url=p.cfg.url,miss=0;
  p.addr='';p.values=[];p.label=p.cfg.source;p.changed=false;p.sources=[];
  display(p);source(p);graph(p);stats(p);
  for(const [key] of rows)p.find('.'+key).textContent='—';
  for(let i=0;i<5;i++){
    const t=performance.now();
    try{
      const body=await request(url+(url.includes('?')?'&':'?')+'t='+Date.now(),3000);
      const delay=performance.now()-t;
      const ip=canonical(readAddress(url,body));
      if(!ip)throw Error('empty');
      if(p.addr&&ip!==p.addr)p.changed=true;
      if(!p.addr||ip!==p.addr){p.addr=ip;display(p)}
      p.values.push(delay);miss=0
    }catch{
      if(i===0&&url.includes('cloudflare.com')){
        url='https://api.ipify.org?format=json';p.label='ipify（备用）';source(p);i--;continue
      }
      p.values.push(null);miss++
    }
    stats(p);if(miss>=2)break;
    if(i!==4)await new Promise(r=>setTimeout(r,170))
  }
  stats(p,true);source(p);
  if(!p.addr)p.find('.ip').textContent='未取得 IP';
  else if(geo.checked)p.find('.place').textContent='查询中…';
}
run.onclick=async()=>{
  if(busy)return;
  cache.clear();busy=run.disabled=geo.disabled=true;
  run.querySelector('span').textContent='检测中…';
  $('summary').textContent='正在对比线路';$('when').textContent='采样中';
  $('context').textContent='正在获取本次访问的地址和响应耗时。';
  try{
    await Promise.allSettled(panels.map(sample));
    if(geo.checked)$('when').textContent='查询归属中';
    await Promise.allSettled(panels.map(describe));
    const [a,b]=panels.map(p=>p.addr);
    const changed=panels.some(p=>p.changed);
    const same=a&&b&&a===b,dual=a.includes(':')!==b.includes(':');
    $('summary').textContent=!a||!b?'暂时无法对比':changed?'检测期间地址有变化':same?'两端 IP 相同':dual?'两端协议不同':'两端 IP 不同';
    $('context').textContent=!a||!b?'有测点没有返回地址，请稍后重试。已完成的结果仍可查看。':changed?'本次访问出现多个地址，显示最后一次成功样本，建议网络稳定后再测。':same?'两个测点看到了同一公网地址，无法据此排除全局代理。':dual?'两端分别使用 IPv4 和 IPv6，不能据此判断分流。':'两个测点看到的公网地址不同。分流策略或网络调度都可能造成差异。';
    if(geo.checked&&panels.some(p=>p.addr&&p.find('.risk').textContent==='未知'))$('context').textContent+=' 部分属性未取得，未知不代表安全或高风险。'
  }finally{
    $('when').textContent=new Date().toLocaleTimeString('zh-CN',{hour12:false})+' · 已结束';
    busy=run.disabled=geo.disabled=false;run.querySelector('span').textContent='重新检测';cache.clear()
  }
};
})();
