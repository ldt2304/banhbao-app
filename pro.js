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
$('pwForm').onsubmit=async e=>{e.preventDefault();const salt=crypto.getRandomValues(new Uint8Array(16)),remembered=await session('get');
 key=await derive($('np').value,salt);vault.salt=b64(salt);await save();if(remembered)await session('put',key);$('np').value='';say('🔑 Đã đổi mật khẩu')};
const night=on=>document.body.classList.toggle('night',on);
$('theme').onclick=()=>{const on=!document.body.classList.contains('night');night(on);try{localStorage.setItem('banhbao.night',on?'1':'')}catch(e){}};
try{night(!!localStorage.getItem('banhbao.night'))}catch(e){}
$('csv').onclick=()=>{const q=s=>'"'+String(s).replace(/^[=+\-@\t\r]/,"'$&").replace(/"/g,'""')+'"';
 download('banhbao-so-do.csv','text/csv','\ufeff'+['Ngày;Chiều cao (cm);Cân nặng (kg);Ghi chú',...live().map(r=>[vn(r.date),fmt(r.h),fmt(r.w),q(r.note||'')].join(';'))].join('\r\n'))};
$('print').onclick=()=>window.Android?Android.print():window.print();
// tự đăng nhập
(async()=>{if(!vault)return;const k=await session('get');if(!k)return;
 try{state=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(vault.iv)},k,un64(vault.data))));key=k;enter()}catch(e){await session('delete')}})();
