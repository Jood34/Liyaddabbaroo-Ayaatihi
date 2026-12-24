import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

/* 1) إعداد الاتصال */
const SUPABASE_URL = "https://mdriflfeaqchcgaccqvw.supabase.co";
const SUPABASE_KEY = "sb_publishable_kIOY9cSmAbzATvJUbM4Oag_BWuy-i1Y";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const TASKS = [
"إتمام القراءة",
"الاستماع للتلاوة",
"قراءة التفسير",
"دراسة غريب القرآن"
];

const page = document.body.dataset.page;
const app = document.getElementById("app");
const nav = document.getElementById("nav");
const msg = document.getElementById("msg");

let user = null;
let profile = null;
let lessons = {};
let progress = {};
let participants = [];
let view = location.hash === "#today" ? "today" : "home";
let day = 1;
let message = "";

const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({
"&": "&",
"<": "<",
">": ">",
'"': """,
"'": "'"
}[char]));

const days = Array.from({ length: 25 }, (_, i) => i + 1);

const tasksForDay = d => progress[d]?.tasks || [false, false, false, false];

const count = d => tasksForDay(d).filter(Boolean).length;

const total = () =>
days.reduce((sum, d) => sum + count(d), 0);

const fullDays = () =>
days.filter(d => count(d) === 4).length;

const isAdmin = () => profile?.role === "admin";
const isSupervisor = () =>
profile?.role === "supervisor" || isAdmin();

function showMessage(text, isError = false) {
message = text;
if (msg) {
msg.textContent = text;
msg.style.color = isError ? "#b42318" : "";
}
}

function lessonLink(url, title) {
if (!url || !/^https?:///i.test(url)) return "";
return <p><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${title}</a></p>;
}

function dayPicker() {
return <div class="grid"> ${days.map(d =>
<button type="button" data-day="${d}"
aria-current="${d === day}">
{d}{count(d) === 4 ? " ✓" : ""}
</button>
).join("")} </div> ;
}

/* 2) تحميل بيانات الحساب */
async function loadProfile() {
const { data: { user: currentUser }, error } =
await supabase.auth.getUser();

if (error) throw error;

user = currentUser;
profile = null;

if (!user) return;

const { data, error: profileError } = await supabase
.from("profiles")
.select("id, name, role")
.eq("id", user.id)
.single();

if (profileError) throw profileError;

profile = data;
}

/* 3) تحميل المقررات والإنجازات /
async function loadData() {
const { data: lessonRows, error: lessonError } =
await supabase.from("lessons").select("");

if (lessonError) throw lessonError;

lessons = {};
(lessonRows || []).forEach(row => {
lessons[row.day] = row;
});

const { data: progressRows, error: progressError } =
await supabase
.from("progress")
.select("day, tasks")
.eq("user_id", user.id);

if (progressError) throw progressError;

progress = {};
(progressRows || []).forEach(row => {
progress[row.day] = row;
});

if (isSupervisor()) {
const { data: profiles, error: usersError } =
await supabase
.from("profiles")
.select("id, name, role");
if (usersError) throw usersError;

const { data: allProgress, error: allProgressError } =
  await supabase
    .from("progress")
    .select("user_id, day, tasks");

if (allProgressError) throw allProgressError;

participants = (profiles || []).map(person => {
  const rows = (allProgress || []).filter(
    row => row.user_id === person.id
  );

  const completed = rows.reduce(
    (sum, row) => sum + (row.tasks || []).filter(Boolean).length,
    0
  );

  return {
    ...person,
    completed,
    percentage: completed
  };
});
}
}

/* 4) واجهات الموقع */
function homeView() {
return <section> <h2>عن البرنامج</h2> <p> رحلة استعداد لرمضان، لكل يوم ورد وأربع مهام، وكل مهمة تمثل 25% من إنجاز اليوم. </p> <p> أنشئي حسابًا، ثم افتحي ورد اليوم وعلّمي ما أنجزتِه. يمكنك العودة وإكماله لاحقًا. </p> </section> ${user ? "" :
<section>
<a href="login.html">تسجيل الدخول</a>
أو
<a href="signup.html">إنشاء حساب</a>
</section>
} ;
}

function todayView() {
const lesson = lessons[day] || {};
const tasks = tasksForDay(day);
const completed = count(day);

return `
<section>
<h2>اختاري اليوم</h2>
${dayPicker()}
</section>
<section>
  <h2>مقرر اليوم ${day}</h2>
  <p><b>${esc(lesson.wird || "لم يُضف الورد بعد")}</b></p>
  <p>${esc(lesson.read || "")}</p>
  ${lessonLink(lesson.audio, "الاستماع للتلاوة")}
  ${lessonLink(lesson.tafsir, "التفسير")}
  <p style="white-space:pre-line">${esc(lesson.gharib || "")}</p>

  <div>
    ${TASKS.map((task, i) => `
      <label class="task">
        <input type="checkbox"
          data-task="${i}"
          ${tasks[i] ? "checked" : ""}>
        ${task}
      </label>
    `).join("")}
  </div>

  <div class="row">
    <b>إنجاز اليوم</b>
    <b>${completed * 25}%</b>
  </div>
  <progress max="4" value="${completed}"></progress>
</section>
`;
}

function journeyView() {
const completed = total();
const full = fullDays();

return `
<section>
<h2>رحلتي</h2>
<p>
نسبة إنجاز البرنامج:
<b>${completed}%</b>
</p>
<progress max="100" value="${completed}"></progress>
<p>
أيام مكتملة: ${full} من 25
الأيام المتبقية: ${25 - full}
المهام المنجزة: ${completed} من 100
الحالة:
${completed === 100
? "مكتمل"
: completed > 0
? "مكتمل جزئيًا"
: "لم يبدأ بعد"}
</p>
</section>
<section>
  <h2>تفاصيل الإنجاز</h2>
  ${days.map(d => `
    <div class="row">
      <span>اليوم ${d}</span>
      <span>${count(d) * 25}%</span>
    </div>
  `).join("")}
</section>
`;
}

function supervisorView() {
return `
<section>
<h2>لوحة الإشراف</h2>
<p>متابعة إنجاز المشاركات</p>
  ${participants.map(person => `
    <div style="margin-bottom:1rem">
      <div class="row">
        <b>${esc(person.name)}</b>
        <span>${person.percentage}%</span>
      </div>
      <progress max="100" value="${person.percentage}"></progress>
      <small>
        ${person.role === "admin" ? "مديرة" :
          person.role === "supervisor" ? "مشرفة" : "مشاركة"}
      </small>
    </div>
  `).join("")}
</section>
`;
}

function adminView() {
const lesson = lessons[day] || {};

return `
<section>
<h2>إعداد المقررات</h2>
${dayPicker()}
</section>
<section>
  <h2>مقرر اليوم ${day}</h2>
  <form id="lesson-form">
    <input name="wird"
      placeholder="الورد: السورة والآيات"
      value="${esc(lesson.wird || "")}">

    <input name="read"
      placeholder="تفاصيل القراءة"
      value="${esc(lesson.read || "")}">

    <input name="audio"
      type="url"
      placeholder="رابط التلاوة"
      value="${esc(lesson.audio || "")}">

    <input name="tafsir"
      type="url"
      placeholder="رابط التفسير"
      value="${esc(lesson.tafsir || "")}">

    <textarea name="gharib"
      rows="4"
      placeholder="غريب القرآن: كل كلمة ومعناها في سطر">${esc(lesson.gharib || "")}</textarea>

    <button class="main" type="submit">
      حفظ المقرر
    </button>
  </form>
</section>
`;
}

/* 5) عرض الصفحة */
async function render() {
if (page !== "index") {
if (nav) {
nav.innerHTML = '<a href="index.html">الرئيسية</a>';
}
return;
}

if (!user) {
view = "home";
nav.innerHTML = "";
app.innerHTML = homeView();
return;
}

const tabs = [
["home", "الرئيسية"],
["today", "ورد اليوم"],
["journey", "رحلتي"]
];

if (isSupervisor()) tabs.push(["sup", "الإشراف"]);
if (isAdmin()) tabs.push(["admin", "الإدارة"]);

tabs.push(["out", "خروج"]);

nav.innerHTML = tabs.map(([value, title]) => <button type="button" data-view="${value}" aria-current="${value === view}"> ${title} </button>).join("");

if (view === "sup" && isSupervisor()) {
app.innerHTML = supervisorView();
} else if (view === "admin" && isAdmin()) {
app.innerHTML = adminView();
} else if (view === "today") {
app.innerHTML = todayView();
} else if (view === "journey") {
app.innerHTML = journeyView();
} else {
view = "home";
app.innerHTML = homeView();
}
}

/* 6) تسجيل الدخول وإنشاء الحساب */
document.addEventListener("submit", async event => {
const form = event.target;

if (form.id === "login-form") {
event.preventDefault();
showMessage("جارٍ تسجيل الدخول...");
const values = Object.fromEntries(new FormData(form));

const { error } = await supabase.auth.signInWithPassword({
  email: values.email.trim().toLowerCase(),
  password: values.pass
});

if (error) {
  showMessage("تعذر تسجيل الدخول: " + error.message, true);
  return;
}

location.href = "index.html#today";
return;
}

if (form.id === "signup-form") {
event.preventDefault();
showMessage("جارٍ إنشاء الحساب...");