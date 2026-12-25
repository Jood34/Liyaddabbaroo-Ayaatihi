
const SUPABASE_URL = "https://mdriflfeaqchcgaccqvw.supabase.co/rest/v1/";
const SUPABASE_KEY = "sb_publishable_kIOY9cSmAbzATvJUbM4Oag_BWuy-i1Y";

const TASKS=["إتمام القراءة","الاستماع للتلاوة","قراءة التفسير","دراسة غريب القرآن"];
const page=document.body.dataset.page;
const nav=document.getElementById("nav"),app=document.getElementById("app");
const ready=SUPABASE_URL.startsWith("https://");
const db=ready?supabase.createClient(SUPABASE_URL,SUPABASE_KEY):null;
const route=()=>({"#today":"today","#zad":"zad"})[location.hash]||"home";
let me=null,view=route(),day=1,recovering=false;
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const link=(u,t)=>/^https?:\/\//.test(u||"")?`<p><a href="${esc(u)}" target="_blank" rel="noopener">${t}</a></p>`:"";
const days=Array.from({length:25},(_,i)=>i+1);
const grid=done=>`<div class="grid">${days.map(d=>`<button data-day="${d}" aria-current="${d===day}">${d}${done?.filter(x=>x.day===d).length===4?" ✓":""}</button>`).join("")}</div>`;
const bar=(label,n)=>`<p class="row"><span>${esc(label)}</span><b>${n}%</b></p><progress max="100" value="${n}"></progress>`;
const say=t=>{const m=document.getElementById("msg");if(m)m.textContent=t;else alert(t)};
async function q(req){const{data,error}=await req;if(error){say("تعذر تنفيذ العملية: "+error.message);throw error}return data}
const mine=()=>q(db.from("progress").select("day,task").eq("user_id",me.id));
const lesson=async()=>await q(db.from("lessons").select("*").eq("day",day).maybeSingle());

const views={
home:async()=>"",
today:async()=>{const done=await mine(),l=await lesson(),mineToday=done.filter(x=>x.day===day);
return `<section>${grid(done)}</section><section><h2>مقرر اليوم ${day}</h2>`+(l?`<p><b>${esc(l.wird)}</b></p><p>${esc(l.reading)}</p>${link(l.audio,"الاستماع للتلاوة")}${link(l.tafsir,"التفسير")}<p style="white-space:pre-line">${esc(l.gharib)}</p>${TASKS.map((t,i)=>`<label class="task"><input type="checkbox" data-task="${i}" ${mineToday.some(x=>x.task===i)?"checked":""}>${t}</label>`).join("")}${bar("إنجاز اليوم",mineToday.length*25)}`:"<p>لم يُنشر هذا المقرر بعد.</p>")+`</section>`},
journey:async()=>{const done=await mine(),n=days.map(d=>done.filter(x=>x.day===d).length),full=n.filter(c=>c===4).length;
return `<section><h2>رحلتي</h2>${bar("نسبة البرنامج",done.length)}<p>أيام مكتملة: ${full}، متبقية: ${25-full}<br>المهام المنجزة: ${done.length} من 100</p></section><section>${days.filter(d=>n[d-1]).map(d=>bar("اليوم "+d,n[d-1]*25)).join("")||"لم تسجلي إنجازًا بعد."}</section>`},
sup:async()=>{let r=db.from("profiles").select("id,name").order("name");if(me.role==="supervisor")r=r.eq("supervisor_id",me.id);
const people=await q(r),t=await q(db.from("totals").select("*"));
return `<section><h2>لوحة الإشراف</h2>${people.map(p=>bar(p.name,t.find(x=>x.user_id===p.id)?.n||0)).join("")||"لا توجد مشاركات مسندة بعد."}</section>`},
admin:async()=>{const l=await lesson()||{},people=await q(db.from("profiles").select("*").order("name"));
const opt=(v,t,cur)=>`<option value="${v}" ${v===cur?"selected":""}>${esc(t)}</option>`;
return `<section><h2>المقررات</h2>${grid()}<form data-kind="lesson">${[["wird","الورد: السورة والآيات"],["reading","تفاصيل القراءة"],["audio","رابط التلاوة"],["tafsir","رابط التفسير"]].map(([k,p])=>`<input name="${k}" placeholder="${p}" value="${esc(l[k])}">`).join("")}<textarea name="gharib" rows="4" placeholder="غريب القرآن">${esc(l.gharib)}</textarea><label>تاريخ الظهور<input type="date" name="opens_on" value="${l.opens_on||""}"></label><label class="task"><input type="checkbox" name="published" ${l.published?"checked":""}>منشور</label><button class="main">حفظ اليوم ${day}</button><p id="msg"></p></form></section><section><h2>المستخدمون</h2>${people.map(p=>`<form data-kind="user" data-id="${p.id}"><b>${esc(p.name)}</b> <small>${esc(p.email)}</small><select name="role">${opt("participant","مشاركة",p.role)}${opt("supervisor","مشرفة",p.role)}${opt("admin","مدير",p.role)}</select><select name="supervisor_id">${opt("","بدون مشرفة",p.supervisor_id||"")}${people.filter(s=>s.role!=="participant"&&s.id!==p.id).map(s=>opt(s.id,s.name,p.supervisor_id)).join("")}</select><label class="task"><input type="checkbox" name="active" ${p.active?"checked":""}>حساب مفعّل</label><button>حفظ</button></form><hr>`).join("")}</section>`}
};

async function board(title){
let r=db.from("profiles").select("id,name,role").eq("active",true).order("name");if(view==="sup")r=r.eq("supervisor_id",me.id);
const people=await q(r),all=await q(db.from("totals").select("*")),today=await q(db.from("progress").select("user_id,task").eq("day",day));
const of=p=>today.filter(x=>x.user_id===p.id),total=p=>all.find(x=>x.user_id===p.id)?.n||0;
const avg=people.length?Math.round(people.reduce((s,p)=>s+total(p),0)/people.length):0;
const stat=(n,t)=>`<div><b>${n}</b><small>${t}</small></div>`;
return `<section><h2>${title}</h2><div class="stats">${stat(people.length,"المسجلون")}${view==="admin"?stat(people.filter(p=>p.role==="supervisor").length,"المشرفون"):""}${stat(avg+"%","متوسط الإنجاز")}${stat(people.filter(p=>of(p).length===4).length,"أكملن اليوم "+day)}${stat(people.filter(p=>!of(p).length).length,"لم يبدأن")}</div>${view==="sup"?grid():""}<input data-search placeholder="بحث بالاسم">${people.map(p=>`<div data-name="${esc(p.name)}">${bar(p.name,total(p))}<small>${TASKS.map((t,i)=>(of(p).some(x=>x.task===i)?"✓ ":"✗ ")+t).join("، ")}</small></div>`).join("")||"<p>لا يوجد مشاركون بعد.</p>"}</section>`}
const oldAdmin=views.admin;
views.sup=()=>board("لوحة المشرف");
views.admin=async()=>{const list=await q(db.from("resources").select("*").order("category"));
return await board("لوحة المدير")+await oldAdmin()+`<section><h2>إضافة إلى زاد الرحلة</h2><form data-kind="res"><input name="title" placeholder="العنوان" required><input name="category" placeholder="التصنيف"><input name="url" type="url" placeholder="رابط الملف أو المصدر" required><button class="main">إضافة</button><p id="msg"></p></form>${list.map(x=>`<p class="row"><span>${esc(x.title)}</span><button data-del="${x.id}">حذف</button></p>`).join("")}</section>`};
views.zad=async()=>{if(!me)return `<section><h2>زاد الرحلة</h2><p>سجّلي الدخول للاطلاع على الملفات.</p></section>`;
const list=await q(db.from("resources").select("*").eq("visible",true).order("category"));
return `<section><h2>زاد الرحلة</h2>${list.map(x=>`<div><small>${esc(x.category)}</small>${link(x.url,esc(x.title))}</div>`).join("")||"<p>لا توجد ملفات بعد.</p>"}</section>`};
views.account=async()=>`<section><h2>حسابي</h2><form data-kind="me"><input name="name" value="${esc(me.name)}" required><input value="${esc(me.email)}" disabled><input name="pass" type="password" minlength="8" placeholder="كلمة مرور جديدة (اختياري)"><button class="main">حفظ</button><p id="msg"></p></form></section>`;
async function extra(form,f){
if(form.dataset.kind==="res"){await q(db.from("resources").insert(f));await render();return true}
if(form.dataset.kind==="me"){await q(db.rpc("set_my_name",{new_name:f.name}));if(f.pass)await q(db.auth.updateUser({password:f.pass}));me.name=f.name;say("حُفظ");return true}
return false}
addEventListener("hashchange",()=>{view=route();render()});
document.addEventListener("input",e=>{if(e.target.matches("[data-search]"))document.querySelectorAll("[data-name]").forEach(x=>x.hidden=!x.dataset.name.includes(e.target.value))});
document.addEventListener("click",async e=>{const id=e.target.dataset.del;if(id){await q(db.from("resources").delete().eq("id",id));render()}});

async function render(){
if(page!=="index")return;
document.body.classList.toggle("in",!!me);
if(!me&&view!=="zad")view="home";
const tabs=me?[["today","ورد اليوم"],["journey","رحلتي"],["account","حسابي"],...(me.role!=="participant"?[["sup","واجهة المشرف"]]:[]),...(me.role==="admin"?[["admin","واجهة المدير"]]:[]),["out","خروج"]]:[];
nav.innerHTML=tabs.map(([v,t])=>`<button data-view="${v}" aria-current="${v===view}">${t}</button>`).join("");
document.body.dataset.view=view;
app.innerHTML=await views[view]();
}

document.addEventListener("click",async e=>{
const b=e.target.closest("button[data-view],button[data-day]");if(!b)return;e.preventDefault();
if(b.dataset.day)day=+b.dataset.day;
else if(b.dataset.view==="out"){await db.auth.signOut();me=null}
else{view=b.dataset.view;history.replaceState(null,"",location.pathname)}
render();
});
document.addEventListener("change",async e=>{
const t=e.target.dataset.task;if(t===undefined)return;
const row={user_id:me.id,day,task:+t};
try{await q(e.target.checked?db.from("progress").upsert(row,{ignoreDuplicates:true}):db.from("progress").delete().match(row))}finally{render()}
});
document.addEventListener("submit",async e=>{
e.preventDefault();if(!db)return say("لم يُربط الموقع بقاعدة البيانات بعد.");
const form=e.target,f=Object.fromEntries(new FormData(form)),a=e.submitter?.value;
if(await extra(form,f))return;
if(form.dataset.kind==="lesson"){await q(db.from("lessons").upsert({...f,day,opens_on:f.opens_on||null,published:!!f.published}));return say("حُفظ المقرر")}
if(form.dataset.kind==="user"){await q(db.from("profiles").update({role:f.role,supervisor_id:f.supervisor_id||null,active:!!f.active}).eq("id",form.dataset.id).select().single());return render()}
if(recovering){await q(db.auth.updateUser({password:f.pass}));location.href="index.html";return}
if(a==="reset"){if(!f.email)return say("اكتبي بريدك أولًا");await q(db.auth.resetPasswordForEmail(f.email,{redirectTo:location.href.split("#")[0]}));return say("أرسلنا رابط الاستعادة إلى بريدك")}
if(a==="signup"){const d=await q(db.auth.signUp({email:f.email,password:f.pass,options:{data:{name:f.name.trim()},emailRedirectTo:new URL("login.html",location.href).href}}));
if(!d.session)return say("تحققي من بريدك لتأكيد الحساب ثم سجّلي الدخول")}
else await q(db.auth.signInWithPassword({email:f.email,password:f.pass}));
location.href="index.html#today";
});

(async()=>{
if(!db){document.body.dataset.view=view;if(page==="index")app.innerHTML="<section>لم يُربط الموقع بقاعدة البيانات بعد.</section>";return}
db.auth.onAuthStateChange(ev=>{if(ev==="PASSWORD_RECOVERY"){recovering=true;const m=document.querySelector("[name=email]");if(m){m.required=false;say("اكتبي كلمة المرور الجديدة ثم اضغطي الزر")}}});
const{data:{session}}=await db.auth.getSession();
if(session){const{data}=await db.from("profiles").select("*").eq("id",session.user.id).single();me=data?.active?data:null}
render();
})();
