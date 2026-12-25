
const TELEGRAM = "https://t.me/Uns_AlQuran1";
(()=>{
const $=id=>document.getElementById(id),root=document.documentElement;
const load=(k,d)=>{try{return localStorage.getItem(k)||d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const theme=t=>{root.dataset.theme=t;$("ti").setAttribute("d",t==="dark"?"M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19":"M20 15A8 8 0 0 1 9 4a8 8 0 1 0 11 11z")};
const font=f=>{root.style.setProperty("--font",f);$("font").value=f};
const size=s=>{if(!["90","100","120"].includes(s))s="100";root.style.fontSize=s+"%";$("size").value=s};
theme(load("theme",matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light"));
font(load("font2","Zyaea"));size(load("size","100"));
$("theme").onclick=()=>{const t=root.dataset.theme==="dark"?"light":"dark";theme(t);save("theme",t)};
$("font").onchange=e=>{font(e.target.value);save("font2",e.target.value)};
$("size").onchange=e=>{size(e.target.value);save("size",e.target.value)};
$("aa").onclick=()=>$("fontbox").classList.toggle("open");
document.addEventListener("click",e=>{if(!e.target.closest("#aa,#fontbox"))$("fontbox").classList.remove("open")});
$("reload").onclick=()=>location.reload();
$("menu").onclick=e=>{e.stopPropagation();$("side").classList.toggle("open")};
document.addEventListener("click",e=>{if(!$("side").contains(e.target)||e.target.closest("a,[data-view]"))$("side").classList.remove("open")},true);
document.querySelectorAll(".tg").forEach(x=>{if(TELEGRAM)x.href=TELEGRAM;else x.onclick=e=>{e.preventDefault();x.textContent="رابط التيليجرام قريبًا"}});
})();
