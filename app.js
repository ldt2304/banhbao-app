const $=id=>document.getElementById(id), KEY='banhbao.vault', enc=new TextEncoder();
let key, vault=JSON.parse(localStorage.getItem(KEY)||'null'), state;
const blank=()=>({profile:null,records:[],gh:{repo:'',token:''}});
const say=t=>$('msg').textContent=t;
const b64=u=>{let s='';new Uint8Array(u).forEach(c=>s+=String.fromCharCode(c));return btoa(s)};
const un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function derive(pw,salt){const base=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:310000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function save(){const iv=crypto.getRandomValues(new Uint8Array(12));
 vault.iv=b64(iv);vault.data=b64(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify(state))));
 localStorage.setItem(KEY,JSON.stringify(vault))}

// ---------- tuổi và đối chiếu ----------
const day=s=>new Date(s+'T00:00:00');
function months(dob,date){const a=day(dob),b=day(date);let m=(b.getFullYear()-a.getFullYear())*12+b.getMonth()-a.getMonth();
 const at=n=>{const x=new Date(a.getFullYear(),a.getMonth()+n,1);x.setDate(Math.min(a.getDate(),new Date(x.getFullYear(),x.getMonth()+1,0).getDate()));return x};
 if(at(m)>b)m--;return m+(b-at(m))/(at(m+1)-at(m))}
const ageText=m=>{const n=Math.floor(m+1e-6);return n<24?n+' tháng':Math.floor(n/12)+' tuổi'+(n%12?' '+n%12+' th':'')};
// nội suy tuyến tính giữa hai mốc trong bảng
function ref(m,type){if(m<0||m>120)return null;const o=type==='w'?1:4;let i=CHUAN.findIndex(r=>r[0]>=m);if(i<1)i=1;
 const a=CHUAN[i-1],b=CHUAN[i],t=(m-a[0])/(b[0]-a[0]);return [0,1,2].map(k=>a[o+k]+(b[o+k]-a[o+k])*t)}
function judge(v,r,type){if(!r)return['na','Ngoài bảng chuẩn (0–10 tuổi)'];const h=type==='h';
 if(v<r[0])return['low',h?'Thấp hơn chuẩn (dưới -2SD)':'Nhẹ cân hơn chuẩn (dưới -2SD)'];
 if(v>r[2])return['high',h?'Cao vượt chuẩn (trên +2SD)':'Nặng hơn chuẩn (trên +2SD)'];
 return['ok','Trong khoảng chuẩn']}

// ---------- hiển thị ----------
const live=()=>state.records.filter(r=>!r.del).sort((a,b)=>a.date.localeCompare(b.date));
const fmt=n=>n.toFixed(1).replace('.',','), vn=d=>d.split('-').reverse().join('/');
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
function stat(label,v,unit,r,type){const [c,t]=judge(v,r,type);let g='';
 if(r){const [lo,md,hi]=r, sd=v<md?(v-md)/((md-lo)/2):(v-md)/((hi-md)/2), pos=Math.max(2,Math.min(98,50+sd*16.7));
  const diff=v-md;g=`<div class="gauge"><i style="left:${pos}%"></i></div><small>Trung bình ${fmt(md)} (${Math.round(diff*10)>=0?'+':'−'}${fmt(Math.abs(diff))} ${unit})<br>Khoảng chuẩn ${fmt(lo)} – ${fmt(hi)}</small>`}
 return `<div class="card stat">${label}<b>${fmt(v)} <small>${unit}</small></b><span class="tag ${c}">${t}</span>${g}</div>`}
function chart(type,list){const dob=state.profile.dob, pts=list.map(r=>[months(dob,r.date),r[type]]);
 const ages=[...pts.map(p=>p[0]),months(dob,today())];
 let x0=Math.max(0,Math.floor(Math.min(...ages))-6),x1=Math.ceil(Math.max(...ages))+6;
 const xs=[];for(let i=0;i<=40;i++)xs.push(x0+(x1-x0)*i/40);
 const curves=[0,1,2].map(k=>xs.filter(m=>m<=120).map(m=>[m,ref(m,type)[k]]));
 const ys=[...curves.flat(),...pts].map(p=>p[1]);if(!ys.length)return'';
 const y0=Math.min(...ys)*.95,y1=Math.max(...ys)*1.04,X=m=>38+(m-x0)/(x1-x0)*350,Y=v=>200-(v-y0)/(y1-y0)*190;
 const line=(a,c,w)=>`<polyline fill="none" stroke="${c}" stroke-width="${w}" points="${a.map(p=>X(p[0])+','+Y(p[1])).join(' ')}"/>`;
 let s='';for(let i=0;i<=4;i++){const v=y0+(y1-y0)*i/4,m=x0+(x1-x0)*i/4;
  s+=`<line x1="38" x2="388" y1="${Y(v)}" y2="${Y(v)}" stroke="#9cc9ee55"/><text x="2" y="${Y(v)+4}">${Math.round(v)}</text><text x="${X(m)}" y="216" text-anchor="middle">${(m/12).toFixed(1)}t</text>`}
 s+=line(curves[0],'#f0a020',2)+line(curves[1],'#35b86b',2)+line(curves[2],'#f0a020',2)+line(pts,'#1769d1',3);
 s+=pts.map(p=>`<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="5" fill="#1769d1" stroke="#fff" stroke-width="2"/>`).join('');
 return `<svg class="chart" viewBox="0 0 400 222" font-size="10" fill="#47668c" role="img" aria-label="Biểu đồ tăng trưởng">${s}</svg>`}
function render(){const p=state.profile;
 $('profileCard').classList.toggle('hide',!!p);$('main').classList.toggle('hide',!p);
 $('repo').value=state.gh.repo;$('token').value=state.gh.token;if(!p)return;
 $('name').value=p.name;$('dob').value=p.dob;$('d').min=p.dob;$('d').max=today();if(!$('d').value)$('d').value=today();
 $('title').textContent=p.name;$('sub').textContent=`Sinh ngày ${vn(p.dob)} · ${ageText(months(p.dob,today()))}`;
 const list=live(),last=list[list.length-1];
 if(last){const m=months(p.dob,last.date);$('stats').innerHTML=stat('Chiều cao',last.h,'cm',ref(m,'h'),'h')+stat('Cân nặng',last.w,'kg',ref(m,'w'),'w')}
 else{const m=months(p.dob,today()),h=ref(m,'h'),w=ref(m,'w');
  $('stats').innerHTML=`<div class="card">Chưa có số đo. ${h?`Chuẩn ở tuổi hiện tại: cao trung bình <b>${fmt(h[1])} cm</b>, nặng trung bình <b>${fmt(w[1])} kg</b>.`:''}</div>`}
 $('chartH').innerHTML=chart('h',list);$('chartW').innerHTML=chart('w',list);
 $('rows').innerHTML=[...list].reverse().map(r=>{const m=months(p.dob,r.date),cell=t=>`<span class="tag ${judge(r[t],ref(m,t),t)[0]}">${fmt(r[t])}</span>`;
  return `<tr><td>${vn(r.date)}</td><td>${ageText(m)}</td><td>${cell('h')}</td><td>${cell('w')}</td><td>${fmt(r.w/(r.h/100)**2)}</td><td><button class="alt mini" data-del="${esc(r.id)}" aria-label="Xoá">✕</button></td></tr>`}).join('')}

// ---------- GitHub ----------
const isDate=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&!isNaN(day(s));
function merge(x){if(!x||!Array.isArray(x.records))throw Error('Tệp dữ liệu không đúng định dạng');
 const p=x.profile;if(p&&typeof p.name==='string'&&isDate(p.dob)&&(!state.profile||(p.at||0)>state.profile.at))state.profile={name:p.name,dob:p.dob,at:p.at||0,bo:+p.bo||0,me:+p.me||0};
 const map=new Map(state.records.map(r=>[r.id,r]));
 for(const r of x.records){if(!r||!isDate(r.date)||!(r.h>0)||!(r.w>0))continue;const o=map.get(r.id);
  if(!o||(r.at||0)>o.at)map.set(r.id,{id:String(r.id),date:r.date,h:+r.h,w:+r.w,del:!!r.del,note:String(r.note||'').slice(0,200),at:r.at||0})}
 state.records=[...map.values()]}
const backup=()=>JSON.stringify({profile:state.profile,records:state.records},null,2);
let busy=Promise.resolve();
const sync=()=>busy=busy.then(doSync).catch(e=>say('⚠️ Chưa đồng bộ: '+e.message+' (dữ liệu vẫn lưu trên máy)'));
async function doSync(){const {repo,token}=state.gh;if(!repo||!token)return;
 if(!/^[\w.-]+\/[\w.-]+$/.test(repo))throw Error('tên kho phải dạng tài-khoản/tên-kho');
 say('Đang đồng bộ…');
 const api=(path,opt={})=>fetch('https://api.github.com/repos/'+repo+path,{cache:'no-store',...opt,headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json'}});
 const info=await api('');if(!info.ok)throw Error('không mở được kho, kiểm tra tên kho và token');
 if(!(await info.json()).private)throw Error('kho đang CÔNG KHAI, hãy chuyển sang Private');
 for(let i=0;i<3;i++){const r=await api('/contents/data.json');let sha;
  if(r.ok){const j=await r.json();sha=j.sha;merge(JSON.parse(new TextDecoder().decode(un64(j.content.replace(/\s/g,'')))))}
  else if(r.status!==404)throw Error('lỗi đọc '+r.status);
  const w=await api('/contents/data.json',{method:'PUT',body:JSON.stringify({message:'Cập nhật số đo',content:b64(enc.encode(backup())),sha})});
  if(w.ok){await save();render();say('✅ Đã đồng bộ GitHub');return}
  if(w.status!==409&&w.status!==422)throw Error('lỗi ghi '+w.status+', token cần quyền Contents: Read and write')}
 throw Error('dữ liệu đang bị thay đổi, thử lại sau')}

// ---------- sự kiện ----------
function authView(){$('authTitle').textContent=vault?'🔐 Đăng nhập':'🌟 Tạo tài khoản';$('authBtn').textContent=vault?'Đăng nhập':'Tạo tài khoản';
 $('setup').classList.toggle('hide',!!vault);$('reset').classList.toggle('hide',!vault)}
$('authForm').onsubmit=async e=>{e.preventDefault();say('');const u=$('u').value.trim(),pw=$('p').value;
 try{if(vault){if(u!==vault.user)throw 0;key=await derive(pw,un64(vault.salt));
   state=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(vault.iv)},key,un64(vault.data))))}
  else{if(pw!==$('p2').value){say('Hai mật khẩu chưa khớp');return}
   const salt=crypto.getRandomValues(new Uint8Array(16));key=await derive(pw,salt);vault={user:u,salt:b64(salt)};state=blank();await save()}
 }catch(err){say(crypto.subtle?'Sai tên đăng nhập hoặc mật khẩu':'Hãy mở ứng dụng qua https hoặc Chrome/Edge');return}
 if($('remember').checked)await session('put',key);
 $('p').value=$('p2').value='';enter()};
function enter(){$('auth').classList.add('hide');$('app').classList.remove('hide');render();sync()}
$('reset').onclick=()=>{if(confirm('Xoá tài khoản và dữ liệu trên máy này? Dữ liệu chưa đồng bộ hoặc chưa sao lưu sẽ mất.')){localStorage.removeItem(KEY);session('delete').then(()=>location.reload())}};
$('logout').onclick=()=>session('delete').then(()=>location.reload());
$('profileForm').onsubmit=async e=>{e.preventDefault();state.profile={...state.profile,name:$('name').value.trim(),dob:$('dob').value,at:Date.now()};await save();render();sync()};
$('edit').onclick=()=>{$('profileCard').classList.remove('hide');$('profileCard').scrollIntoView()};
$('addForm').onsubmit=async e=>{e.preventDefault();const num=id=>Number($(id).value.trim().replace(',','.')),h=num('h'),w=num('w'),date=$('d').value;
 if(!(h>=40&&h<=200)||!(w>=2&&w<=150)){say('Kiểm tra lại: chiều cao 40–200 cm, cân nặng 2–150 kg');return}
 if(date<state.profile.dob||date>today()){say('Ngày đo phải từ ngày sinh đến hôm nay');return}
 // mỗi ngày một số đo: nhập lại cùng ngày sẽ ghi đè
 const old=state.records.find(r=>r.date===date);const rec={id:date,date,h,w,del:false,note:$('note').value.trim(),at:Date.now()};
 old?Object.assign(old,rec):state.records.push(rec);await save();$('h').value=$('w').value=$('note').value='';say('🎉 Đã lưu số đo');render();sync()};
$('rows').onclick=async e=>{const id=e.target.dataset.del;if(!id||!confirm('Xoá số đo này?'))return;
 Object.assign(state.records.find(r=>r.id===id),{del:true,at:Date.now()});await save();render();sync()};
$('ghForm').onsubmit=async e=>{e.preventDefault();state.gh={repo:$('repo').value.trim(),token:$('token').value.trim()};await save();say('Đã lưu cấu hình');sync()};
$('export').onclick=()=>download('banhbao-saoluu.json','application/json',backup());
$('importBtn').onclick=()=>$('file').click();
$('file').onchange=async e=>{try{merge(JSON.parse(await e.target.files[0].text()));await save();render();say('Đã nhập dữ liệu');sync()}catch(err){say('Không đọc được tệp: '+err.message)}e.target.value=''};
// nghiêng 3D theo chuột
if(matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches)document.addEventListener('mousemove',e=>{
 document.querySelectorAll('.card').forEach(c=>{const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
  c.style.transform=Math.abs(x)<.5&&Math.abs(y)<.5?`rotateY(${x*4}deg) rotateX(${-y*4}deg) translateY(-3px)`:''})});
if(!window.Android&&'serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js');
authView();
