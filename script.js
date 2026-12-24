const SUPABASE_URL = "https://mdriflfeaqchcgaccqvw.supabase.co/rest/v1/";
const SUPABASE_KEY = "sb_publishable_kIOY9cSmAbzATvJUbM4Oag_BWuy-i1Y";  

const TASKS=["إتمام القراءة","الاستماع للتلاوة","قراءة التفسير","دراسة غريب القرآن"];
const page=document.body.dataset.page;
const nav=document.getElementById("nav"),app=document.getElementById("app");
const ready=SUPABASE_URL.startsWith("https://");
const db=ready?supabase.createClient(SUPABASE_URL,SUPABASE_KEY):null;
let me=null,view=location.hash==="#today"?"today":"home",day=1,recovering=false;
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
home:async()=>`<section><h2>عن البرنامج</h2><p>رحلة استعداد لرمضان مدتها 25 يومًا، لكل يوم ورد وأربع مهام، وكل مهمة 25% من إنجاز اليوم.</p></section>`+(me?"":`<section><a href="login.html">تسجيل الدخول</a> أو <a href="signup.html">إنشاء حساب</a></section>`),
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

async function render(){
if(page!=="index"){nav.innerHTML='<a href="index.html">الرئيسية</a>';return}
const tabs=me?[["home","الرئيسية"],["today","ورد اليوم"],["journey","رحلتي"],...(me.role!=="participant"?[["sup","الإشراف"]]:[]),...(me.role==="admin"?[["admin","الإدارة"]]:[]),["out","خروج"]]:[];
if(!me)view="home";
nav.innerHTML=tabs.map(([v,t])=>`<button data-view="${v}" aria-current="${v===view}">${t}</button>`).join("");
app.innerHTML=await views[view]();
}

document.addEventListener("click",async e=>{
const b=e.target.closest("button[data-view],button[data-day]");if(!b)return;e.preventDefault();
if(b.dataset.day)day=+b.dataset.day;
else if(b.dataset.view==="out"){await db.auth.signOut();me=null}
else view=b.dataset.view;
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
if(!db){if(page==="index")app.innerHTML="<section>لم يُربط الموقع بقاعدة البيانات بعد. ضعي مفاتيح Supabase في script.js.</section>";return}
db.auth.onAuthStateChange(ev=>{if(ev==="PASSWORD_RECOVERY"){recovering=true;const m=document.querySelector("[name=email]");if(m){m.required=false;say("اكتبي كلمة المرور الجديدة ثم اضغطي الزر")}}});
const{data:{session}}=await db.auth.getSession();
if(session){const{data}=await db.from("profiles").select("*").eq("id",session.user.id).single();me=data?.active?data:null}
render();
})();