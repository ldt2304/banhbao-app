// ---------- ghi nhớ đăng nhập: khoá không xuất được, lưu trong IndexedDB ----------
function session(op,val){return new Promise(done=>{try{const o=indexedDB.open('banhbao',1);
 o.onupgradeneeded=()=>o.result.createObjectStore('s');o.onerror=()=>done();
 o.onsuccess=()=>{const t=o.result.transaction('s',op==='get'?'readonly':'readwrite'),st=t.objectStore('s');
  const r=op==='put'?st.put(val,'key'):st[op]('key');t.oncomplete=()=>{o.result.close();done(r.result)};t.onerror=t.onabort=()=>done()}}catch(e){done()}})}
function download(name,mime,text){if(window.Android){Android.save(name,mime,text);return}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:mime}));a.download=name;a.click()}

document.head.insertAdjacentHTML('beforeend',`<style>
.check{display:flex;gap:8px;align-items:center;font-weight:500}.check input{width:auto}
#nav{position:fixed;left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom));max-width:600px;margin:auto;display:flex;gap:4px;padding:6px;border-radius:26px;background:#ffffffd0;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);box-shadow:0 10px 30px #1d5fa855;z-index:9}
#nav button{flex:1;margin:0;padding:6px 0;font-size:.72rem;background:none;box-shadow:none;color:#47668c}#nav button span{display:block;font-size:1.3rem}
#nav button.on{background:linear-gradient(#63c2ff,#2e86ee);color:#fff;box-shadow:0 4px 0 #1c62bd}
body.in{padding-bottom:110px}
.badges{display:flex;flex-wrap:wrap;gap:8px}.badge{padding:10px;border-radius:18px;background:#fff9;text-align:center;width:96px;font-size:.75rem;box-shadow:0 5px 0 #5aa9e633}.badge span{display:block;font-size:1.8rem}.badge.off{opacity:.4;filter:grayscale(1)}
select{width:100%;font:inherit;padding:11px;border-radius:16px;border:2px solid #bfe0ff;background:#fff;color:#12386b}
body.night{color:#e6f2ff;background:linear-gradient(160deg,#0b1d45,#1b2f66 50%,#31205e) fixed}
.night .card,.night #nav{background:#10234dcc;border-color:#ffffff33}.night h1,.night .stat b{color:#bfe4ff;text-shadow:none}.night small,.night .muted,.night #nav button{color:#b4c8ea}.night #nav button.on{color:#fff}
.night .badge{background:#ffffff1a}.night input,.night select{background:#0c1a3a;color:#e6f2ff;border-color:#3b5b96}
@media print{#nav,.bubble,#addForm,#msg,button{display:none!important}body{background:#fff!important;color:#000!important;padding:0}.card{box-shadow:none;break-inside:avoid;transform:none!important}.tabbed{display:block!important}.noprint{display:none!important}}
</style>`);

// ---------- bố cục theo tab ----------
const extra=(tab,html,id)=>{const s=document.createElement('section');s.className='card tabbed';s.dataset.tab=tab;s.innerHTML=html;if(id)s.id=id;return s};
(()=>{const m=$('main'),cards=[...m.querySelectorAll(':scope>section')];
 [['add'],['chart'],['chart'],['history']].forEach(([t],i)=>{cards[i].dataset.tab=t;cards[i].classList.add('tabbed')});
 $('stats').dataset.tab='home';$('stats').classList.add('tabbed');
 m.insertBefore(extra('home','','remind'),$('stats'));
 m.append(extra('home','<h2>✨ Phân tích</h2><div id="insight"></div>'),
  extra('home','<h2>🏆 Huy hiệu của bé</h2><div class="badges" id="badges"></div>'),
  extra('chart','<label for="range">Khoảng thời gian trên biểu đồ</label><select id="range"><option value="0">Theo số đo</option><option value="12">12 tháng gần nhất</option><option value="24">24 tháng gần nhất</option></select>'),
  extra('history','<h2>📤 Báo cáo</h2><button type="button" id="csv">Xuất Excel (CSV)</button><button type="button" class="alt" id="print">In / Lưu PDF</button>'),
  extra('more',`<h2>🧬 Dự đoán chiều cao trưởng thành</h2><form id="parents"><div class="grid"><div><label for="bo">Bố cao (cm)</label><input id="bo" inputmode="decimal" required></div><div><label for="me">Mẹ cao (cm)</label><input id="me" inputmode="decimal" required></div></div><button>Tính</button></form><div id="adult"></div>`),
  extra('more','<h2>🎨 Giao diện và bảo mật</h2><button type="button" id="theme">Ngày / Đêm</button><form id="pwForm"><label for="np">Mật khẩu mới (từ 8 ký tự)</label><input id="np" type="password" minlength="8" autocomplete="new-password" required><button class="alt">Đổi mật khẩu</button></form>'));
 const sys=$('ghForm').closest('section');sys.dataset.tab='more';sys.classList.add('tabbed');m.after(sys);
 $('app').insertAdjacentHTML('beforeend','<nav id="nav">'+[['home','🏠','Tổng quan'],['add','➕','Nhập'],['chart','📈','Biểu đồ'],['history','🗂️','Lịch sử'],['more','⚙️','Thêm']].map(([t,i,n])=>`<button type="button" data-go="${t}"><span>${i}</span>${n}</button>`).join('')+'</nav>')})();
let tab='home';
function show(t){tab=t;document.querySelectorAll('.tabbed').forEach(e=>e.classList.toggle('hide',e.dataset.tab!==t));
 document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.go===t));scrollTo(0,0)}
$('nav').onclick=e=>{const b=e.target.closest('button');if(b){say('');show(b.dataset.go)}};

// ---------- phân tích ----------
const zscore=(v,[lo,md,hi])=>(v-md)/((v<md?md-lo:hi-md)/2);
function percent(z){const t=1/(1+.2316419*Math.abs(z)),p=.3989423*Math.exp(-z*z/2)*t*(.3193815+t*(-.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return Math.min(99,Math.max(1,Math.round((z>0?1-p:p)*100)))}
const gap=(a,b)=>Math.round((day(b)-day(a))/864e5);
function analyse(){const p=state.profile;if(!p)return;const list=live(),last=list[list.length-1];
 const since=last?gap(last.date,today()):null;
 $('remind').innerHTML=!last?'📏 Hãy nhập số đo đầu tiên ở mục <b>Nhập</b>.':since>=30?`⏰ Đã ${since} ngày chưa đo, đo cho bé nhé!`:`✅ Đo gần nhất ${since} ngày trước. Lần đo tới sau ${30-since} ngày.`;
 let out=[];
 if(last){const m=months(p.dob,last.date);for(const [k,label,verb] of [['h','Chiều cao','cao'],['w','Cân nặng','nặng']]){const r=ref(m,k);if(r)out.push(`${label}: ${verb} hơn khoảng <b>${percent(zscore(last[k],r))}%</b> bé trai cùng tuổi (ước tính)`)}
  const old=[...list].reverse().find(r=>gap(r.date,last.date)>=90);
  if(old){const y=gap(old.date,last.date)/365.25;out.push(`Từ ${vn(old.date)}: cao thêm <b>${fmt(last.h-old.h)} cm</b> (${fmt((last.h-old.h)/y)} cm/năm), cân nặng đổi <b>${fmt(last.w-old.w)} kg</b>`)}
  else out.push('Cần hai số đo cách nhau từ 3 tháng để tính tốc độ lớn.');
  out.push(`BMI hiện tại: <b>${fmt(last.w/(last.h/100)**2)}</b>`)}
 $('insight').innerHTML=out.map(t=>`<p style="margin:8px 0">${t}</p>`).join('')||'Chưa có dữ liệu.';
 const first=list[0],grown=first?last.h-first.h:0;
 $('badges').innerHTML=[['🌱','Lần đo đầu',list.length>=1],['⭐','5 lần đo',list.length>=5],['🏅','12 lần đo',list.length>=12],['🚀','Cao thêm 5 cm',grown>=5],['🦖','Cao thêm 10 cm',grown>=10],['📏','Cao 130 cm',last&&last.h>=130]].map(([i,n,ok])=>`<div class="badge ${ok?'':'off'}"><span>${i}</span>${n}</div>`).join('');
 $('bo').value=p.bo||'';$('me').value=p.me||'';
 $('adult').innerHTML=p.bo&&p.me?`<p>Khoảng <b>${fmt((p.bo+p.me+13)/2-8.5)} – ${fmt((p.bo+p.me+13)/2+8.5)} cm</b></p><small>Ước tính theo chiều cao bố mẹ, chỉ để tham khảo.</small>`:'';
 [...$('rows').rows].forEach((tr,i)=>{const r=[...list].reverse()[i];
  tr.lastElementChild.insertAdjacentHTML('afterbegin',`<button class="alt mini" data-edit="${esc(r.id)}" aria-label="Sửa">✎</button>`);
  if(r.note)tr.firstElementChild.insertAdjacentHTML('beforeend',`<br><small title="${esc(r.note)}">📝 ${esc(r.note.length>24?r.note.slice(0,24)+'…':r.note)}</small>`)})}
// biểu đồ: lọc theo khoảng thời gian
const fullChart=chart;chart=(type,list)=>{const n=+($('range')?.value||0);return fullChart(type,n?list.filter(r=>gap(r.date,today())<=n*30.5):list)};
const baseRender=render;render=()=>{baseRender();analyse()};
const baseEnter=enter;enter=()=>{document.body.classList.add('in');baseEnter();show(state.profile?'home':'more');if(!state.profile)$('main').classList.add('hide')};
$('range').onchange=()=>render();
$('rows').addEventListener('click',e=>{const r=state.records.find(r=>r.id===e.target.dataset.edit);if(!r)return;
 $('d').value=r.date;$('h').value=fmt(r.h);$('w').value=fmt(r.w);$('note').value=r.note||'';show('add')});
$('parents').onsubmit=async e=>{e.preventDefault();const n=id=>Number($(id).value.replace(',','.')),bo=n('bo'),me=n('me');
 if(!(bo>130&&bo<220&&me>130&&me<220)){say('Kiểm tra lại chiều cao bố mẹ (130–220 cm)');return}
 Object.assign(state.profile,{bo,me,at:Date.now()});await save();render();sync()};
const night=on=>document.body.classList.toggle('night',on);
$('theme').onclick=()=>{const on=!document.body.classList.contains('night');night(on);try{localStorage.setItem('banhbao.night',on?'1':'')}catch(e){}};
try{night(!!localStorage.getItem('banhbao.night'))}catch(e){}
$('csv').onclick=()=>{const q=s=>'"'+String(s).replace(/^[=+\-@\t\r]/,"'$&").replace(/"/g,'""')+'"';
 download('banhbao-so-do.csv','text/csv','\ufeff'+['Ngày;Chiều cao (cm);Cân nặng (kg);Ghi chú',...live().map(r=>[vn(r.date),fmt(r.h),fmt(r.w),q(r.note||'')].join(';'))].join('\r\n'))};
$('print').onclick=()=>window.Android?Android.print():window.print();
// ---------- tài khoản và đồng bộ ----------
// Tệp vault.json (đã mã hoá) nằm ở kho công khai; một khoá dữ liệu chung, mỗi người mở bằng mật khẩu riêng.
const SYNC='ldt2304/banhbao-data', MIN=8, TK='banhbao.token';
const tok=()=>localStorage.getItem(TK)||'';
let me=null;
const ROLE={admin:'Quản lý',editor:'Được nhập số đo',viewer:'Chỉ xem'};
const rand=n=>crypto.getRandomValues(new Uint8Array(n));
const dataKey=raw=>crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
async function makeUser(name,role,pw,raw){const salt=rand(16),iv=rand(12),k=await derive(pw,salt);
 return{name,role,at:Date.now(),weak:pw.length<MIN,salt:b64(salt),iv:b64(iv),wrap:b64(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,raw))}}
async function openKey(u,pw){return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(u.iv)},await derive(pw,un64(u.salt)),un64(u.wrap)))}
const open_=async(v,k)=>JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(v.iv)},k,un64(v.data))));
const active=()=>vault.users.filter(u=>!u.del);
function mergeUsers(list){const map=new Map(vault.users.map(u=>[u.name,u]));
 for(const u of list){const o=map.get(u.name);if(!o||u.at>o.at)map.set(u.name,u)}vault.users=[...map.values()]}

async function gh(path,opt={},token=tok()){let r;
 try{r=await fetch('https://api.github.com/repos/'+SYNC+path,{cache:'no-store',...opt,headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+token}})}catch(e){throw Error('chưa có mạng')}
 if(r.status===401)throw Error('token sai hoặc đã hết hạn');return r}
async function file(name){const r=await gh('/contents/'+name);if(r.status===404)return{};if(!r.ok)throw Error('không đọc được kho ('+r.status+')');
 const j=await r.json();return{sha:j.sha,json:JSON.parse(new TextDecoder().decode(un64(j.content.replace(/\s/g,''))))}}
async function pull(){const {json:v,sha}=await file('vault.json');
 if(v&&(v.v!==2||!Array.isArray(v.users)))throw Error('tệp trên kho không đúng định dạng');return{v,sha}}
async function connect(token){if(!/^[A-Za-z0-9_]+$/.test(token))throw Error('token có ký tự lạ, hãy sao chép lại');const r=await gh('',{},token);if(!r.ok)throw Error('token không mở được kho '+SYNC);localStorage.setItem(TK,token)}
// dạng chuẩn để chỉ ghi lên GitHub khi thật sự có thay đổi
const canon=(d,users)=>JSON.stringify([d.profile&&[d.profile.name,d.profile.dob,d.profile.bo||0,d.profile.me||0],
 d.records.map(r=>[r.id,r.h,r.w,!!r.del,r.note||'',r.at||0]).sort(),users.map(u=>[u.name,u.at||0]).sort()]);
const chip=t=>{$('chip').textContent=t};
const stamp=()=>new Date().toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'});

async function doSync(){if(!me)return;if(!tok()){chip('☁️ Chưa kết nối đồng bộ');return}
 chip('☁️ Đang đồng bộ…');
 for(let i=0;i<3;i++){const before=canon(state,vault.users),{v,sha}=await pull();let remoteState='';
  if(v){if(v.id!==vault.id){switchAccount();return}
   const remote=await open_(v,key);remoteState=canon(remote,v.users);merge(remote);mergeUsers(v.users)}
  else{const old=await file('data.json');if(old.json)merge(old.json)} // số đo do bản cũ lưu
  const mine=active().find(u=>u.name===me.name);
  if(!mine){await session('delete');location.reload();return}
  me=mine;const now=canon(state,vault.users);
  if(now!==before){await save();apply()}
  if(me.role!=='viewer'&&now!==remoteState){
   const w=await gh('/contents/vault.json',{method:'PUT',body:JSON.stringify({message:'Cập nhật dữ liệu',content:b64(enc.encode(JSON.stringify(vault))),sha})});
   if(w.status===409||w.status===422){await new Promise(r=>setTimeout(r,1500*(i+1)));continue}
   if(!w.ok)throw Error('lỗi ghi '+w.status+', token cần quyền Contents: Read and write')}
  chip('☁️ Đã đồng bộ '+stamp());return}
 throw Error('dữ liệu đang bị thay đổi, thử lại sau')}
let pending=null;
function switchAccount(){pending=state;me=null;vault=null;session('delete');
 document.body.classList.remove('in');$('app').classList.add('hide');$('auth').classList.remove('hide');authView();$('setup').classList.add('hide');
 $('p').value='';say('Máy này đang dùng tài khoản khác với GitHub. Hãy đăng nhập bằng tài khoản đã tạo trên máy chính, số đo trên máy này sẽ được gộp vào.')}
let busy=Promise.resolve();
var sync=()=>busy=busy.then(doSync).catch(e=>chip('⚠️ Chưa đồng bộ: '+e.message));

async function unlock(v,name,pw){const u=v.users.find(x=>x.name===name&&!x.del);if(!u)throw 0;
 const raw=await openKey(u,pw),k=await dataKey(raw);return{u,raw,k,data:await open_(v,k)}}
async function login(name,pw){
 const t=$('lt').value.trim();if(t)await connect(t);
 let remote;if(tok())try{remote=(await pull()).v}catch(e){if(!vault){$('tokenBox').classList.remove('hide');throw e}}
 if(remote){
  if(vault&&vault.id===remote.id)mergeUsers(remote.users);
  else{let r;try{r=await unlock(remote,name,pw)}catch(e){if(!vault)throw 0}
   if(r){const local=vault;vault=remote;key=r.k;state=r.data;
    // máy đã có dữ liệu riêng cùng mật khẩu thì gộp vào
    if(local){try{let old;if(local.users)old=(await unlock(local,name,pw)).data;else old=await open_(local,await derive(pw,un64(local.salt)));merge(old)}
     catch(e){if(!confirm('Máy này có dữ liệu của một tài khoản khác. Thay bằng dữ liệu trên GitHub?'))throw 0}}
    await save();return r.u}}}
 if(!vault){if(!$('p2').value)throw Error('Chưa thấy tài khoản nào. Nếu máy khác đã có, hãy dán token. Nếu tạo mới, hãy nhập lại mật khẩu.');if(pw.length<MIN)throw Error('Mật khẩu mới cần từ '+MIN+' ký tự');
  const raw=rand(32),u=await makeUser(name,'admin',pw,raw);key=await dataKey(raw);vault={v:2,id:b64(rand(12)),users:[u]};state=blank();await save();return u}
 if(!vault.users){if(name!==vault.user)throw 0;const old=await derive(pw,un64(vault.salt));state=await open_(vault,old);
  const raw=rand(32),u=await makeUser(name,'admin',pw,raw);key=await dataKey(raw);vault={v:2,id:b64(rand(12)),users:[u]};await save();return u}
 const r=await unlock(vault,name,pw);key=r.k;state=r.data;return r.u}

$('authForm').onsubmit=async e=>{e.preventDefault();say('Đang đăng nhập…');const name=$('u').value.trim(),pw=$('p').value;
 if(!vault&&$('p2').value&&pw!==$('p2').value){say('Hai mật khẩu chưa khớp');return}
 try{if(pending&&!(await pull()).v)throw Error('Không thấy tài khoản trên GitHub');me=await login(name,pw);if(pending){merge(pending);await save();pending=null}}catch(err){say(err&&err.message&&err.name==='Error'?err.message:'Sai tên đăng nhập hoặc mật khẩu');return}
 if($('remember').checked)await session('put',{k:key,u:me.name});else await session('delete');
 $('p').value=$('p2').value=$('lt').value='';say('');enter();sync()};
function authView(){$('authTitle').textContent='🔐 Đăng nhập';$('authBtn').textContent='Đăng nhập';
 $('tokenBox').classList.toggle('hide',!!tok());$('setup').classList.toggle('hide',!!vault);$('reset').classList.toggle('hide',!vault)}

const m=$('main');
m.append(extra('more',`<h2>👨‍👩‍👦 Tài khoản người nhà</h2><div id="userList"></div>
<form id="userForm"><label for="nu">Tên đăng nhập (trùng tên cũ để đặt lại mật khẩu)</label><input id="nu" autocapitalize="off" autocomplete="off" required>
<label for="npw">Mật khẩu cho người này (từ ${MIN} ký tự)</label><input id="npw" type="password" minlength="${MIN}" autocomplete="new-password" required>
<label for="nr">Quyền</label><select id="nr"><option value="viewer">Chỉ xem</option><option value="editor">Được nhập số đo</option></select>
<label for="apw">Mật khẩu quản lý của bạn</label><input id="apw" type="password" autocomplete="current-password" required><button>Lưu tài khoản</button></form>`,'family'));
$('np').minLength=MIN;
$('pwForm').insertAdjacentHTML('afterbegin','<label for="cp">Mật khẩu hiện tại</label><input id="cp" type="password" autocomplete="current-password" required>');
$('pwForm').closest('section').insertAdjacentHTML('afterbegin','<p id="who" style="margin-bottom:10px;font-weight:700"></p>');
$('ghForm').closest('details').id='sysData';
$('token').placeholder='Để trống nếu đã lưu';
$('ghForm').querySelector('#edit').insertAdjacentHTML('beforebegin','<button type="button" class="alt" id="off">Ngắt kết nối máy này</button>');
document.querySelector('header div').insertAdjacentHTML('beforeend','<div id="chip" class="muted" role="status"></div>');
$('family').before($('ghForm').closest('details').parentElement);
document.head.insertAdjacentHTML('beforeend',`<style>
body:not(.role-admin) :is(#family,#parents,#profileCard,#edit,#importBtn),
body:not(.role-admin) [data-del],body.role-viewer [data-edit],body.role-viewer #nav [data-go=add]{display:none!important}
.user{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #bfe0ff;padding:6px 0}</style>`);
function apply(){if(!me)return;document.body.classList.remove('role-admin','role-editor','role-viewer');document.body.classList.add('role-'+me.role);
 $('who').textContent=`Đang đăng nhập: ${me.name} (${ROLE[me.role]})`;
 $('syncInfo').textContent=`Kho đồng bộ: ${SYNC} · Máy này: ${tok()?'đã kết nối':'chưa kết nối'}. Tự đồng bộ sau khi lưu và mỗi 30 giây.`;
 $('userList').innerHTML=active().map(u=>`<div class="user"><span><b>${esc(u.name)}</b><br><small>${ROLE[u.role]||''}</small></span>${u.role==='admin'?'':`<button type="button" class="alt mini" data-user="${esc(u.name)}">Xoá</button>`}</div>`).join('');
 if(state.profile&&!document.activeElement?.matches('input,select')){const y=scrollY;render();show(tab);scrollTo(0,y)}}
$('userList').onclick=async e=>{const n=e.target.dataset.user;if(me.role!=='admin'||!n||!confirm('Xoá tài khoản '+n+'?'))return;
 vault.users=vault.users.map(u=>u.name===n?{name:n,role:u.role,del:true,at:Date.now()}:u);await save();apply();sync()};
$('userForm').onsubmit=async e=>{e.preventDefault();if(me.role!=='admin')return;const name=$('nu').value.trim();let raw;
 if(!name||active().some(u=>u.name===name&&u.role==='admin')){say('Tên này không dùng được');return}
 try{raw=await openKey(me,$('apw').value)}catch(err){say('Mật khẩu quản lý không đúng');return}
 mergeUsers([await makeUser(name,$('nr').value==='editor'?'editor':'viewer',$('npw').value,raw)]);await save();e.target.reset();apply();say('✅ Đã lưu tài khoản '+name);sync()};
$('pwForm').onsubmit=async e=>{e.preventDefault();let raw;try{raw=await openKey(me,$('cp').value)}catch(err){say('Mật khẩu hiện tại không đúng');return}
 me=await makeUser(me.name,me.role,$('np').value,raw);mergeUsers([me]);await save();e.target.reset();say('🔑 Đã đổi mật khẩu');sync()};
$('ghForm').onsubmit=async e=>{e.preventDefault();const t=$('token').value.trim();
 if(t){try{await connect(t)}catch(err){say(err.message);return}$('token').value='';say('✅ Đã kết nối');apply()}
 if(!tok()){say('Hãy dán token trước');return}sync()};
$('off').onclick=()=>{localStorage.removeItem(TK);apply();chip('☁️ Chưa kết nối đồng bộ')};
const proEnter=enter;enter=()=>{proEnter();apply();if(!state.profile&&me.role!=='admin')say('Chưa có hồ sơ của bé, hãy nhờ tài khoản quản lý tạo trước.')};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&me)sync()});
$('chip').onclick=()=>sync();
addEventListener('online',()=>sync());setInterval(()=>{if(me&&!document.hidden)sync()},30000);
authView();
// tự đăng nhập
(async()=>{if(!vault||!vault.users)return;const s=await session('get');if(!s||!s.k)return;
 try{me=active().find(u=>u.name===s.u);if(!me)throw 0;state=await open_(vault,s.k);key=s.k;enter();sync()}catch(e){me=null;await session('delete')}})();
