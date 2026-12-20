import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm";

const SUPABASE_URL = "https://lfzpyxfpktkpoemsivyj.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_Fp0EjfWghuJWp9S_kbBrIA_czJOMBHZ";
const API_FUNCTION = "alfa-dragon-api";
const EXPECTED_ROOTS = ["taj", "alfa", "growth", "smart"];
const REGISTRY_CACHE_KEY = "alfa-dragon-registry-2026-12-20-r1";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});

const $ = (id) => document.getElementById(id);
const state = { modules: [], workflows: [], session: null, bootstrap: null, requestId: 0, accessProfile: "full", isOrgOwner: false };

function setConnection(label, ok = false) {
  $("connection").lastChild.textContent = " " + label;
  $("connection").querySelector("i").style.background = ok ? "#65b88b" : "#b58b52";
}
function showMessage(message) { $("global-message").textContent = message || ""; }
function safeText(value) { return typeof value === "string" ? value : ""; }

function isDateField(key) {
  const k=String(key).toLowerCase();
  return k==="date" || k.endsWith("_date") || k.endsWith("_at") || k.endsWith("_on") || k.endsWith("_until") || k.endsWith("_deadline") || k==="deadline";
}
function formatPersianDate(value, includeTime=null) {
  if(value===null || value===undefined || value==="") return "—";
  const raw=String(value).trim();
  const hasTime=includeTime===null ? raw.includes("T") && raw.includes(":") : includeTime;
  const dateOnly=raw.length===10 && raw[4]==="-" && raw[7]==="-";
  const date=new Date(dateOnly ? raw+"T12:00:00+03:30" : raw);
  if(Number.isNaN(date.getTime())) return "تاریخ نامعتبر";
  const options={timeZone:"Asia/Tehran",calendar:"persian",numberingSystem:"arabext",year:"numeric",month:"2-digit",day:"2-digit"};
  if(hasTime){options.hour="2-digit";options.minute="2-digit";options.hourCycle="h23";}
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian",options).format(date);
}
function formatFieldForUi(key,value) {
  if(value===null || value===undefined) return "—";
  if(isDateField(key) && (typeof value==="string" || typeof value==="number")) return formatPersianDate(value);
  return typeof value==="object" ? JSON.stringify(formatNestedDateValues(value)) : String(value);
}
function isoToJalaliInput(iso) {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(String(iso||""))) return "";
  const d=new Date(iso+"T12:00:00+03:30");
  if(Number.isNaN(d.getTime())) return "";
  const parts=new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn",{timeZone:"Asia/Tehran",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(d);
  const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));
  return (String(p.year).padStart(4,"0")+"/"+String(p.month).padStart(2,"0")+"/"+String(p.day).padStart(2,"0")).replace(/\d/g,d=>"۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
}
function jalaliInputToIso(value) {
  const normalized=String(value||"").replace(/[۰-۹]/g,d=>"۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).trim();
  const match=normalized.match(/^(\d{4})[\/.-](\d{1,2})[\/.-](\d{1,2})$/);
  if(!match) return "";
  const jy=Number(match[1]), jm=Number(match[2]), jd=Number(match[3]);
  if(jy<1200||jy>1600||jm<1||jm>12||jd<1||jd>(jm<=6?31:jm<=11?30:30)) return "";
  const formatter=new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn",{timeZone:"UTC",year:"numeric",month:"2-digit",day:"2-digit"});
  const center=jy+621;
  for(let offset=-1;offset<=1;offset++){
    const cursor=new Date(Date.UTC(center+offset,0,1));
    const end=new Date(Date.UTC(center+offset+1,0,1));
    while(cursor<end){
      const p=Object.fromEntries(formatter.formatToParts(cursor).map(x=>[x.type,x.value]));
      if(Number(p.year)===jy&&Number(p.month)===jm&&Number(p.day)===jd) return cursor.toISOString().slice(0,10);
      cursor.setUTCDate(cursor.getUTCDate()+1);
    }
  }
  return "";
}
function isoToJalaliDateTimeInput(value) {
  if(!value) return "";
  const d=new Date(value);
  if(Number.isNaN(d.getTime())) return "";
  const parts=new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn",{timeZone:"Asia/Tehran",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(d);
  const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));
  return (String(p.year).padStart(4,"0")+"/"+String(p.month).padStart(2,"0")+"/"+String(p.day).padStart(2,"0")+" "+p.hour+":"+p.minute).replace(/\d/g,d=>"۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
}
function jalaliDateTimeInputToIso(value) {
  const normalized=String(value||"").replace(/[۰-۹]/g,d=>"۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).trim();
  const match=normalized.match(/^(\d{4})[\/.-](\d{1,2})[\/.-](\d{1,2})[ T](\d{1,2}):(\d{2})$/);
  if(!match) throw new Error("تاریخ و ساعت شمسی نامعتبر است؛ قالب: سال/ماه/روز ساعت:دقیقه");
  const isoDate=jalaliInputToIso(match[1]+"/"+match[2]+"/"+match[3]);
  const hour=Number(match[4]),minute=Number(match[5]);
  if(!isoDate||hour>23||minute>59) throw new Error("تاریخ یا ساعت شمسی معتبر نیست.");
  const [year,month,day]=isoDate.split("-").map(Number);
  return new Date(Date.UTC(year,month-1,day,hour-3,minute-30)).toISOString();
}
function createJalaliDateInput(type, initialValue="") {
  const input=make("input","");
  input.type="text";
  input.inputMode="text";
  input.autocomplete="off";
  input.dataset.dateKind=type;
  input.placeholder=type==="datetime-local"?"۱۴۰۵/۰۹/۲۸ ۱۴:۳۰":"۱۴۰۵/۰۹/۲۸";
  input.setAttribute("aria-label",type==="datetime-local"?"تاریخ و ساعت شمسی به وقت تهران":"تاریخ شمسی");
  input.value=type==="datetime-local"?isoToJalaliDateTimeInput(initialValue):isoToJalaliInput(String(initialValue||"").slice(0,10));
  input.addEventListener("input",()=>input.setCustomValidity(""));
  input.addEventListener("change",()=>{
    if(!input.value.trim()){input.setCustomValidity("");return;}
    try{parseJalaliDateInput(input,type);input.setCustomValidity("");}
    catch(error){input.setCustomValidity(error.message);}
  });
  return input;
}
function formatRecordPreview(record,fields) {
  const view={...record};
  for(const [key,meta] of Object.entries(fields||{})){
    if((meta.type==="date"||meta.type==="datetime-local")&&view[key]) view[key]=formatPersianDate(view[key],meta.type==="datetime-local");
  }
  return view;
}
function formatNestedDateValues(value) {
  if(Array.isArray(value)) return value.map(formatNestedDateValues);
  if(value&&typeof value==="object") return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,isDateField(key)&&(typeof item==="string"||typeof item==="number")?formatPersianDate(item):formatNestedDateValues(item)]));
  return value;
}
function parseJalaliDateInput(input,type) {
  const value=String(input.value||"").trim();
  if(!value) return "";
  if(type==="datetime-local") return jalaliDateTimeInputToIso(value);
  const iso=jalaliInputToIso(value);
  if(!iso) throw new Error("تاریخ شمسی معتبر نیست؛ قالب: سال/ماه/روز");
  return iso;
}
function tehranDateTimeAfterDays(days) {
  const p=tehranParts();
  const d=new Date(Date.UTC(Number(p.year),Number(p.month)-1,Number(p.day)+Number(days),Number(p.hour),Number(p.minute)));
  const isoLocal=d.toISOString().slice(0,10)+"T"+String(d.getUTCHours()).padStart(2,"0")+":"+String(d.getUTCMinutes()).padStart(2,"0")+":00+03:30";
  return isoToJalaliDateTimeInput(isoLocal);
}
function make(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = String(text);
  return el;
}

async function api(body) {
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw new Error(sessionError.message);
  const token = sessionData.session?.access_token;
  if (!token) throw new Error("نشست معتبر پیدا نشد؛ دوباره وارد شو.");
  const { data, error } = await supabase.functions.invoke(API_FUNCTION, { body });
  if (error) throw new Error(error.message || "خطا در ارتباط با API");
  if (data?.error) {
    const err = new Error(data.error);
    err.code = data.code || data.error;
    err.details = data;
    throw err;
  }
  return data;
}

function showApp(session) {
  state.session = session;
  state.accessProfile = session.user?.app_metadata?.dashboard_role === "taj_operator" ? "taj_operator" : "full";
  $("login-view").classList.add("hidden");
  $("app-view").classList.remove("hidden");
  $("logout").classList.remove("hidden");
  $("user-label").textContent = session.user?.email || "کاربر تأییدشده";
  setConnection("نشست احراز هویت‌شده", true);
  refreshTajOperatorInviteControl(session).catch(()=>{});
}
function showLogin() {
  state.session = null;
  state.modules = [];
  state.workflows = [];
  state.bootstrap = null;
  $("login-view").classList.remove("hidden");
  $("app-view").classList.add("hidden");
  $("logout").classList.add("hidden");
  $("taj-operator-invite")?.classList.add("hidden");
  state.isOrgOwner = false;
  setConnection("در انتظار ورود");
}


function normalizeCommand(value) {
  return String(value || "")
    .replace(/[يى]/g, "ی").replace(/ك/g, "ک")
    .replace(/[\u200c\u200d\u200e\u200f]/g, "")
    .replace(/[ًٌٍَُِّْـ]/g, "")
    .replace(/[،؛.!؟?]/g, " ")
    .replace(/\s+/g, " ").trim().toLocaleLowerCase("fa");
}
async function runQuickCommand(raw) {
  const command = normalizeCommand(raw);
  const result = $("command-result");
  if (!state.session) { result.textContent = "برای اجرای فرمان ابتدا وارد سامانه شو."; return; }
  if (!command) { result.textContent = "یک فرمان از فهرست تعریف‌شده وارد کن."; return; }
  const aliases = new Map([
    ["داشبورد", "home"], ["خانه", "home"], ["بازگشت به داشبورد", "home"],
    ["تازه سازی", "refresh"], ["تازهسازی", "refresh"], ["بروزرسانی", "refresh"], ["به روز رسانی", "refresh"], ["رفرش", "refresh"],
    ["taj", "taj"], ["تاج", "taj"], ["باز کردن تاج", "taj"],
    ["crm", "crm"], ["باز کردن crm", "crm"], ["بازکردن crm", "crm"], ["تاج crm", "crm"], ["مدیریت مشتریان", "crm"],
    ["تاریخچه بازدید", "history"], ["نمایش تاریخچه بازدید", "history"],
    ["گزارش بازدید جدید", "newvisit"], ["ثبت گزارش بازدید جدید", "newvisit"],
    ["alfa", "alfa"], ["باز کردن alfa", "alfa"], ["آلفا", "alfa"],
    ["growth", "growth"], ["باز کردن growth", "growth"], ["رشد", "growth"],
    ["smart", "smart"], ["باز کردن smart", "smart"], ["تحلیل", "smart"]
  ]);
  const action = aliases.get(command);
  if (state.accessProfile === "taj_operator" && ["alfa","growth","smart"].includes(action)) {
    result.textContent = "این ماژول برای این حساب قفل است؛ فقط پنل TAJ مجاز است.";
    return;
  }
  if (!action) {
    result.textContent = "این فرمان تعریف نشده است. فرمان‌های مجاز: داشبورد، تازه‌سازی، TAJ، CRM، تاریخچه بازدید، گزارش بازدید جدید، ALFA، GROWTH و SMART.";
    return;
  }
  result.textContent = "در حال اجرای فرمان…";
  try {
    if (action === "home") {
      state.requestId++;
      renderRoots();
      result.textContent = "صفحه آغازین ALFA DRAGON باز شد.";
      return;
    }
    if (action === "refresh") {
      await loadDashboard({ forceRefresh: true });
      result.textContent = "ساختار نسخه به‌صورت دستی بازخوانی و در حافظهٔ محلی ذخیره شد.";
      return;
    }
    if (action === "crm" || action === "history" || action === "newvisit") {
      const crm = state.modules.find(m => m.module_key === "taj.crm" && m.is_enabled);
      if (!crm) throw new Error("زیرپنل taj.crm در ساختار زنده پیدا نشد.");
      await openModule(crm);
      if (action === "history") document.querySelector(".crm-history-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
      if (action === "newvisit") document.querySelector(".crm-area-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
      result.textContent = action === "history" ? "تاریخچه بازدید در CRM بارگذاری شد." : action === "newvisit" ? "فرم گزارش بازدید جدید در CRM باز شد." : "فضای CRM باز شد.";
      return;
    }
    const rootKey = action;
    const root = rootModules().find(m => m.module_key === rootKey);
    if (!root) throw new Error("ماژول " + rootKey.toUpperCase() + " در ساختار زنده فعال نیست.");
    renderModules(root);
    result.textContent = "ماژول " + rootKey.toUpperCase() + " باز شد.";
  } catch (error) {
    result.textContent = "اجرای فرمان ناموفق بود: " + error.message;
  }
}
$("quick-command-form").addEventListener("submit", event => {
  event.preventDefault();
  const input = $("quick-command");
  const command = input.value;
  input.value = "";
  runQuickCommand(command);
});

function rootModules() {
  return state.modules
    .filter(m => EXPECTED_ROOTS.includes(m.module_key) && m.is_enabled && !m.parent_key)
    .filter(m => state.accessProfile !== "taj_operator" || m.module_key === "taj")
    .sort((a, b) => a.sort_order - b.sort_order);
}
const MODULE_ART = {
  taj:["linear-gradient(145deg,#5b321e,#c18a51)",'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><circle cx="48" cy="48" r="44" fill="#ffffff" opacity=".12"/><path d="M22 35h43v27a14 14 0 0 1-14 14H36a14 14 0 0 1-14-14z" fill="#f3e7d4"/><path d="M65 42h7a10 10 0 0 1 0 20h-8" fill="none" stroke="#f3e7d4" stroke-width="6"/><path d="M33 25c-5-7 6-8 1-15m17 15c-5-7 6-8 1-15" fill="none" stroke="#fff1d9" stroke-width="4" stroke-linecap="round"/></svg>'],
  alfa:["linear-gradient(145deg,#183d58,#5798b5)",'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><path d="M48 8 87 48 48 88 9 48z" fill="#d8eaf2"/><path d="m48 24 24 24-24 24-24-24z" fill="#3c718e"/><path d="m48 36 12 12-12 12-12-12z" fill="#f4f8fa"/></svg>'],
  growth:["linear-gradient(145deg,#254c3d,#8cb98b)",'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><path d="M76 13C40 13 19 29 18 55c0 16 11 27 26 25 27-3 33-37 32-67Z" fill="#d8edcf"/><path d="M19 80c13-23 27-36 48-54" fill="none" stroke="#396b4c" stroke-width="5" stroke-linecap="round"/><path d="M42 54 32 41m23 0 12-13" stroke="#396b4c" stroke-width="4" stroke-linecap="round"/></svg>'],
  smart:["linear-gradient(145deg,#34245f,#9581d8)",'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><circle cx="48" cy="48" r="31" fill="#e5ddff"/><circle cx="48" cy="48" r="10" fill="#5b4b96"/><g stroke="#e5ddff" stroke-width="5" stroke-linecap="round"><path d="M48 8v14M48 74v14M8 48h14M74 48h14M20 20l10 10m36 36 10 10M76 20 66 30M30 66 20 76"/></g></svg>'],
  crm:["linear-gradient(145deg,#263b55,#7e9fbd)",'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect x="17" y="13" width="62" height="70" rx="12" fill="#edf4fb"/><circle cx="48" cy="36" r="12" fill="#7293b4"/><path d="M28 70c2-13 12-19 20-19s18 6 20 19" fill="#7293b4"/><path d="M25 22h10" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>'],
  history:["linear-gradient(145deg,#34445b,#92a6bd)",'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><circle cx="48" cy="48" r="34" fill="#eaf1f8"/><path d="M48 26v23l16 10" fill="none" stroke="#45617f" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M48 8v8M88 48h-8" stroke="#eaf1f8" stroke-width="5" stroke-linecap="round"/></svg>'],
  newvisit:["linear-gradient(145deg,#31564c,#83b8a0)",'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><path d="M48 10c-17 0-29 13-29 29 0 21 29 49 29 49s29-28 29-49C77 23 65 10 48 10Z" fill="#e5f5ec"/><circle cx="48" cy="39" r="10" fill="#538b72"/></svg>'],
  products:["linear-gradient(145deg,#563b2b,#bd8d5d)",'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><path d="M22 30h52l-5 52H27z" fill="#f3e7d4"/><path d="M34 30c0-20 28-20 28 0" fill="none" stroke="#f3e7d4" stroke-width="6"/><path d="M37 48h22M37 60h22" stroke="#9a6845" stroke-width="5" stroke-linecap="round"/></svg>'],
  sales:["linear-gradient(145deg,#31564c,#83b8a0)",'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><path d="M18 29h60l-6 52H24z" fill="#e5f5ec"/><path d="M33 29c0-18 30-18 30 0" fill="none" stroke="#e5f5ec" stroke-width="6"/><path d="M48 42v28m10-21c-3-7-19-7-20 1-1 9 21 5 20 14-1 8-17 9-21 1" fill="none" stroke="#4b856d" stroke-width="4" stroke-linecap="round"/></svg>'],
  missions:["linear-gradient(145deg,#31564c,#83b8a0)",'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><path d="M48 8c-18 0-30 14-30 31 0 21 30 49 30 49s30-28 30-49C78 22 66 8 48 8Z" fill="#e5f5ec"/><circle cx="48" cy="39" r="11" fill="#538b72"/></svg>'],
  reports:["linear-gradient(145deg,#273e61,#789bd1)",'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><path d="M17 76h64" stroke="#eaf1ff" stroke-width="5" stroke-linecap="round"/><rect x="23" y="49" width="12" height="27" rx="3" fill="#eaf1ff"/><rect x="43" y="34" width="12" height="42" rx="3" fill="#b9c9ed"/><rect x="63" y="17" width="12" height="59" rx="3" fill="#f2f5ff"/></svg>'],
  accounts:["linear-gradient(145deg,#183d58,#5798b5)",'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><path d="M16 82V25l32-14 32 14v57z" fill="#eaf4f8"/><path d="M30 35h9v10h-9zm27 0h9v10h-9zM30 55h9v10h-9zm27 0h9v10h-9z" fill="#4d7f99"/><path d="M42 82V67h12v15" fill="#4d7f99"/></svg>'],
  opportunities:["linear-gradient(145deg,#39435f,#8795c6)",'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect x="15" y="30" width="66" height="48" rx="8" fill="#eef0ff"/><path d="M34 30v-9h28v9M15 49h66" stroke="#7180b6" stroke-width="6" fill="none"/><path d="M41 49v9h14v-9" fill="#7180b6"/></svg>'],
  requirements:["linear-gradient(145deg,#455064,#a2afbf)",'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect x="22" y="12" width="52" height="72" rx="8" fill="#edf2f7"/><path d="M34 32h28M34 46h28M34 60h10m9 0h9" stroke="#6b8199" stroke-width="5" stroke-linecap="round"/><path d="M34 72h28" stroke="#6b8199" stroke-width="5" stroke-linecap="round"/></svg>'],
  evidence:["linear-gradient(145deg,#34445b,#92a6bd)",'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><path d="M19 18h39l19 19v41H19z" fill="#edf3f8"/><path d="M58 18v20h19" fill="#b8cadb"/><path d="m31 58 10 10 23-25" fill="none" stroke="#547b9d" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>'],
  suppliers:["linear-gradient(145deg,#4a4b54,#a0a5ae)",'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><path d="M10 28h48v38H10zM58 40h16l13 15v11H58z" fill="#eef1f5"/><circle cx="29" cy="70" r="9" fill="#687d92"/><circle cx="72" cy="70" r="9" fill="#687d92"/><path d="M66 45h9l8 10H66z" fill="#a8bacb"/></svg>'],
  quotes:["linear-gradient(145deg,#563b2b,#bd8d5d)",'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect x="20" y="12" width="56" height="72" rx="8" fill="#fff1df"/><path d="M32 32h32M32 46h32M32 60h17" stroke="#9a6845" stroke-width="5" stroke-linecap="round"/><circle cx="64" cy="68" r="8" fill="#bd8d5d"/></svg>'],
  proposals:["linear-gradient(145deg,#31564c,#83b8a0)",'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><path d="M15 47 37 29l13 10-19 20zM81 47 59 29 46 39l19 20z" fill="#e5f5ec"/><path d="m29 58 14 12a8 8 0 0 0 11 0l15-14" fill="none" stroke="#e5f5ec" stroke-width="7" stroke-linecap="round"/><path d="m38 46 20 18" stroke="#4b856d" stroke-width="5"/></svg>'],
  followups:["linear-gradient(145deg,#34445b,#92a6bd)",'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect x="15" y="21" width="66" height="60" rx="9" fill="#edf3f8"/><path d="M15 38h66M31 13v17m34-17v17" stroke="#edf3f8" stroke-width="6" stroke-linecap="round"/><path d="m32 58 10 10 22-23" fill="none" stroke="#547b9d" stroke-width="6" stroke-linecap="round"/></svg>'],
  analytics:["linear-gradient(145deg,#273e61,#789bd1)",'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><path d="M17 76h64" stroke="#eaf1ff" stroke-width="5" stroke-linecap="round"/><path d="m23 63 17-17 13 9 22-28" fill="none" stroke="#eaf1ff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="75" cy="27" r="6" fill="#b9c9ed"/></svg>'],
  health:["linear-gradient(145deg,#28534b,#82bba8)",'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><path d="M48 80S13 60 13 35c0-18 23-27 35-8 12-19 35-10 35 8 0 25-35 45-35 45Z" fill="#e8f7ef"/><path d="M22 48h16l7-13 9 27 7-14h14" fill="none" stroke="#4e8d77" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>'],
  fitness:["linear-gradient(145deg,#4b3b56,#a38ab7)",'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><path d="M12 38h12v20H12zm60 0h12v20H72zM24 43h48v10H24zM7 32h5v32H7zm77 0h5v32h-5z" fill="#f1e8f7"/></svg>'],
  routine:["linear-gradient(145deg,#34445b,#92a6bd)",'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect x="15" y="21" width="66" height="60" rx="9" fill="#edf3f8"/><path d="M15 38h66M31 13v17m34-17v17" stroke="#edf3f8" stroke-width="6" stroke-linecap="round"/><path d="m31 59 10 10 23-24" fill="none" stroke="#547b9d" stroke-width="6" stroke-linecap="round"/></svg>'],
  finance:["linear-gradient(145deg,#365345,#8eb69b)",'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect x="14" y="24" width="68" height="50" rx="9" fill="#e8f5eb"/><path d="M14 37h68" stroke="#5d8a6a" stroke-width="6"/><rect x="55" y="45" width="27" height="18" rx="5" fill="#9cc5a6"/><circle cx="65" cy="54" r="3" fill="#365345"/></svg>'],
  learning:["linear-gradient(145deg,#3b4b69,#8da8ca)",'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><path d="M12 23c16-7 27-4 36 4v53c-9-8-20-11-36-4zm72 0c-16-7-27-4-36 4v53c9-8 20-11 36-4z" fill="#edf4ff"/><path d="M48 27v53" stroke="#7b96b9" stroke-width="4"/></svg>'],
  habits:["linear-gradient(145deg,#254c3d,#8cb98b)",'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><path d="M76 13C40 13 19 29 18 55c0 16 11 27 26 25 27-3 33-37 32-67Z" fill="#d8edcf"/><path d="M19 80c13-23 27-36 48-54" fill="none" stroke="#396b4c" stroke-width="5" stroke-linecap="round"/></svg>'],
  overview:["linear-gradient(145deg,#34245f,#9581d8)",'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><path d="M14 67a34 34 0 0 1 68 0" fill="none" stroke="#eee9ff" stroke-width="10" stroke-linecap="round"/><path d="m48 64 18-22" stroke="#eee9ff" stroke-width="6" stroke-linecap="round"/><circle cx="48" cy="64" r="7" fill="#c6b8f5"/></svg>'],
  cross_analysis:["linear-gradient(145deg,#34245f,#9581d8)",'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><g stroke="#e5ddff" stroke-width="5"><path d="M48 48 21 22m27 26 28-25M48 48 22 76m26-28 28 28"/></g><g fill="#e5ddff"><circle cx="48" cy="48" r="12"/><circle cx="19" cy="19" r="9"/><circle cx="77" cy="20" r="9"/><circle cx="19" cy="77" r="9"/><circle cx="77" cy="77" r="9"/></g></svg>'],
  risks:["linear-gradient(145deg,#5b3434,#b97878)",'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><path d="M48 10 78 22v23c0 19-13 31-30 41C31 76 18 64 18 45V22z" fill="#f7e8e8"/><path d="M48 30v22m0 12v2" stroke="#a65c5c" stroke-width="7" stroke-linecap="round"/></svg>'],
  priorities:["linear-gradient(145deg,#4b3b56,#a38ab7)",'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><circle cx="48" cy="48" r="34" fill="none" stroke="#f1e8f7" stroke-width="8"/><circle cx="48" cy="48" r="21" fill="none" stroke="#f1e8f7" stroke-width="6"/><circle cx="48" cy="48" r="7" fill="#f1e8f7"/></svg>'],
  default:["linear-gradient(145deg,#283344,#8c9aaa)",'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><path d="m48 9 10 26 28 2-22 18 7 28-23-15-23 15 7-28L10 37l28-2z" fill="#e7edf3"/></svg>']
};
const MODULE_PHOTOS = {
  taj:"https://www.eilles.com/website/_default_upload_bucket/text-media/3695/image-thumb__3695__eilles-text-media-image/ChatGPT%20Image%203.%20M%C3%A4rz%202026%2C%2015_10_41.d4322e4e.png",
  alfa:"https://miro.medium.com/v2/resize%3Afit%3A1200/1%2APaPbtHkYCbWUqD6HqrTEfg.png",
  growth:"https://www.engagedheadhunters.com/blog/pe-cfo-featured.webp",
  smart:"https://miro.medium.com/v2/resize%3Afit%3A1024/1%2Av5kxWz9a5zrNqrT0Tt_40g.jpeg",
  crm:"https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=480&h=480&q=78",
  history:"https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=480&h=480&q=78",
  newvisit:"https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=480&h=480&q=78",
  products:"https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&w=480&h=480&q=78",
  sales:"https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=480&h=480&q=78",
  missions:"https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?auto=format&fit=crop&w=480&h=480&q=78",
  reports:"https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=480&h=480&q=78",
  accounts:"https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=480&h=480&q=78",
  opportunities:"https://images.unsplash.com/photo-1520607162513-77705c0f0d4a?auto=format&fit=crop&w=480&h=480&q=78",
  requirements:"https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=480&h=480&q=78",
  evidence:"https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=480&h=480&q=78",
  suppliers:"https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=480&h=480&q=78",
  quotes:"https://images.unsplash.com/photo-1554224154-22dec7ec8818?auto=format&fit=crop&w=480&h=480&q=78",
  proposals:"https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=480&h=480&q=78",
  followups:"https://images.unsplash.com/photo-1506784983877-45594efa4cbe?auto=format&fit=crop&w=480&h=480&q=78",
  analytics:"https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=480&h=480&q=78",
  health:"https://images.unsplash.com/photo-1505751172876-fa1923c5c528?auto=format&fit=crop&w=480&h=480&q=78",
  fitness:"https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=480&h=480&q=78",
  routine:"https://images.unsplash.com/photo-1506784983877-45594efa4cbe?auto=format&fit=crop&w=480&h=480&q=78",
  finance:"https://images.unsplash.com/photo-1579621970563-ebec7560ff3e?auto=format&fit=crop&w=480&h=480&q=78",
  learning:"https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=480&h=480&q=78",
  habits:"https://images.unsplash.com/photo-1499209974431-9dddcece7f88?auto=format&fit=crop&w=480&h=480&q=78",
  overview:"https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=480&h=480&q=78",
  cross_analysis:"https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=480&h=480&q=78",
  risks:"https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=480&h=480&q=78",
  priorities:"https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?auto=format&fit=crop&w=480&h=480&q=78",
  default:"https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=480&h=480&q=78"
};
function moduleArt(module) {
  const key = module.module_key.split(".").pop().toLowerCase();
  const match = Object.keys(MODULE_ART).find(k=>key===k||key.includes(k));
  const art = MODULE_ART[match||"default"];
  const palettes = [
    "linear-gradient(145deg,#292727,#77716a)",
    "linear-gradient(145deg,#40272d,#89505a)",
    "linear-gradient(145deg,#203b32,#527b68)",
    "linear-gradient(145deg,#3b3528,#8b7954)",
    "linear-gradient(145deg,#303238,#666a70)"
  ];
  const score = Array.from(module.module_key).reduce((sum,ch)=>sum+ch.charCodeAt(0),0);
  const workflow = state.workflows.find(item=>item.module_key===module.module_key);
  const photo = (workflow?.workflow?.ui_presentation || workflow?.ui_presentation)?.background_image || MODULE_PHOTOS[key] || MODULE_PHOTOS.default;
  return [palettes[score%palettes.length],art[1],photo];
}
function makeModuleCircle(module, root=false) {
  const [gradient,svg,photo] = moduleArt(module);
  const button = make("button", root ? "module-orbit-circle root-orbit" : "module-orbit-circle child-orbit");
  button.type = "button";
  button.style.setProperty("--orbit-art", gradient);
  const img=make("img","orbit-art-img");
  img.alt="";
  img.dataset.fallback="data:image/svg+xml;charset=UTF-8,"+encodeURIComponent(svg);
  img.classList.add("orbit-photo");
  img.onerror=()=>{img.onerror=null;img.classList.add("orbit-photo-fallback");img.src=img.dataset.fallback;};
  img.loading="lazy";
  img.decoding="async";
  img.src=(photo.startsWith("./assets/")||photo.startsWith("/assets/"))?photo:img.dataset.fallback;
  const key=module.module_key.split(".").pop().toLowerCase();
  const markers={taj:"☕",alfa:"◇",growth:"✦",smart:"⌘",crm:"◎",products:"◈",sales:"↗",missions:"⌖",reports:"▤",accounts:"⌂",opportunities:"◇",requirements:"◌",evidence:"▧",suppliers:"⇄",quotes:"◈",proposals:"✧",followups:"↻",analytics:"⌁",health:"♡",fitness:"✚",routine:"◷",finance:"◉",learning:"⌑",habits:"✦",overview:"◉",cross_analysis:"⟷",risks:"△",priorities:"◎"};
  const marker=markers[key]||"✧";
  const title=make("b","orbit-title");
  title.append(make("span","orbit-title-mark",marker),document.createTextNode(module.title || module.module_key),make("span","orbit-title-mark",marker));
  button.append(img,title,make("small","orbit-code",root ? module.module_key.toUpperCase() : "ورود با لمس"));
  return button;
}
function moduleDashboardCard(module, kind="child") {
  const card=makeModuleCircle(module,kind==="root");
  card.classList.add("dashboard-module-card",kind==="root"?"dashboard-root-card":"dashboard-child-card");
  card.dataset.moduleKey=module.module_key;
  card.setAttribute("aria-label",(module.title||module.module_key)+" را باز کن");
  return card;
}
function renderRoots() {
  showRootChoices();
}
function showRootChoices() {
  const grid=$("root-grid");
  const roots=rootModules();
  const lockedRoots=state.accessProfile==="taj_operator"
    ? ["alfa","growth","smart"].map((key,index)=>({module_key:key,title:({alfa:"ALFA",growth:"GROWTH",smart:"SMART"})[key],is_enabled:true,sort_order:index+2}))
    : [];
  const displayRoots=[...roots,...lockedRoots].sort((a,b)=>a.sort_order-b.sort_order);
  grid.replaceChildren();
  grid.className="root-grid dashboard-card-grid dashboard-root-cards";
  grid.style.removeProperty("min-height");
  $("app-view").classList.add("dashboard-root-view");
  $("module-panel").classList.add("hidden");
  $("module-panel").classList.remove("has-module-backdrop");
  $("module-panel").removeAttribute("data-module-key");
  grid.classList.remove("hidden");
  document.querySelector(".command-dock")?.classList.add("hidden");

  const heading=make("div","dashboard-grid-heading");
  heading.append(make("span","eyebrow","ALFA DRAGON • EXECUTIVE WORKSPACE"),make("h2","","فضاهای کاری"),make("p","muted","یک مسیر واحد برای اجرا، سوابق، مأموریت‌ها و تحلیل."));
  grid.append(heading);

  displayRoots.forEach(root=>{
    const locked=state.accessProfile==="taj_operator"&&root.module_key!=="taj";
    const card=moduleDashboardCard(root,"root");
    if(locked){
      card.disabled=true;
      card.classList.add("dashboard-card-locked");
      card.append(make("span","dashboard-lock-label","🔒 دسترسی محدود"));
    }else{
      card.addEventListener("click",()=>renderModules(root));
    }
    grid.append(card);
  });

  const actions=make("div","dashboard-quick-actions");
  const missions=make("button","dashboard-quick-card","◎");
  missions.type="button";
  missions.append(make("b","","مرکز مأموریت‌ها"),make("small","","برنامه‌ها، پیگیری‌ها و موعدها"));
  missions.addEventListener("click",()=>openMissionHub("missions"));
  const alerts=make("button","dashboard-quick-card","🔔");
  alerts.type="button";
  alerts.append(make("b","","مرکز اعلان‌ها"),make("small","","هشدارها و یادآورها"));
  alerts.addEventListener("click",()=>openMissionHub("alerts"));
  actions.append(missions,alerts);
  grid.append(actions);
}
function renderModules(module) {
  if(state.accessProfile==="taj_operator"&&module.module_key!=="taj"&&!module.module_key.startsWith("taj.")){
    showMessage("دسترسی این ماژول برای حساب فعلی مجاز نیست.");
    return;
  }
  state.requestId++;
  const children=state.modules.filter(item=>item.parent_key===module.module_key&&item.is_enabled).sort((a,b)=>a.sort_order-b.sort_order);
  if(!children.length){openModule(module);return;}

  const grid=$("root-grid");
  grid.replaceChildren();
  grid.className="root-grid dashboard-card-grid dashboard-child-cards";
  grid.style.removeProperty("min-height");
  grid.classList.remove("hidden");
  $("module-panel").classList.add("hidden");
  $("app-view").classList.add("dashboard-root-view");
  document.querySelector(".command-dock")?.classList.add("hidden");

  const heading=make("div","dashboard-grid-heading dashboard-child-heading");
  const back=make("button","ghost dashboard-level-back","← بازگشت به ماژول‌ها");
  back.type="button";
  back.addEventListener("click",showRootChoices);
  heading.append(back,make("span","eyebrow",(module.module_key||"").toUpperCase()),make("h2","",module.title||module.module_key),make("p","muted","زیرماژول موردنظر را انتخاب کن؛ سوابق و عملیات در پنل همان بخش باز می‌شوند."));
  grid.append(heading);

  children.forEach(child=>{
    const card=moduleDashboardCard(child,"child");
    card.addEventListener("click",()=>{
      const nested=state.modules.some(item=>item.parent_key===child.module_key&&item.is_enabled);
      if(nested)renderModules(child);else openModule(child);
    });
    grid.append(card);
  });

  const actions=make("div","dashboard-quick-actions");
  const missions=make("button","dashboard-quick-card","◎");
  missions.type="button";
  missions.append(make("b","","مرکز مأموریت‌ها"),make("small","","پیگیری‌های مرتبط و موعدها"));
  missions.addEventListener("click",()=>openMissionHub("missions"));
  const alerts=make("button","dashboard-quick-card","🔔");
  alerts.type="button";
  alerts.append(make("b","","مرکز اعلان‌ها"),make("small","","هشدارهای عملیاتی"));
  alerts.addEventListener("click",()=>openMissionHub("alerts"));
  actions.append(missions,alerts);
  grid.append(actions);
}
function createOperationalEditor(card,module,tableName,row,allResults){
  const config=OPERATIONAL_FORMS[tableName];if(!config||!row?.id)return;
  card.querySelector(".operational-editor")?.remove();
  const rows=Object.fromEntries(allResults.map(x=>[x.table,x.result.rows||[]]));
  const panel=make("section","operational-workspace operational-editor");
  panel.append(make("h3","","ویرایش رکورد — "+config.title));
  panel.append(make("p","message","تغییرات فقط پس از پیش‌نمایش و تأیید نهایی اعمال می‌شوند؛ حذف غیرفعال است."));
  const form=make("form","operational-form"),fields={};
  config.fields.forEach(spec=>{
    const [key,label,type="text",required=false,opts,display]=spec;
    const wrap=make("label","form-field");wrap.append(make("span","",label));let input;
    if(type==="select"||type==="relation"){
      input=make("select","");input.append(new Option("انتخاب…",""));
      const choices=type==="select"?(opts||[]):(rows[opts]||[]).map(r=>[r.id,r[display]||r.name||r.title||r.id]);
      choices.forEach(([v,l])=>input.append(new Option(l,v)));
    }else if(type==="textarea"||type==="json"){input=make("textarea","");input.rows=type==="json"?4:2;}
    else if(type==="date"||type==="datetime-local"){input=createJalaliDateInput(type,row[key]||"");}
    else{input=make("input","");input.type=type==="array"?"text":type;}
    input.name=key;input.required=!!required;
    const v=row[key];
    if(type==="checkbox")input.checked=!!v;
    else if(v!==null&&v!==undefined&&type!=="date"&&type!=="datetime-local")input.value=type==="array"&&Array.isArray(v)?v.join(", "):type==="json"?JSON.stringify(v):String(v);
    wrap.append(input);form.append(wrap);fields[key]={input,type};
  });
  const msg=make("p","message",""),preview=make("pre","operational-preview hidden","");
  const review=make("button","ghost","پیش‌نمایش تغییرات");review.type="submit";
  const confirm=make("button","primary","تأیید نهایی و ذخیره تغییرات");confirm.type="button";confirm.disabled=true;
  form.append(review,msg,preview,confirm);let pending=null;
  form.addEventListener("submit",e=>{
    e.preventDefault();const record={organization_id:row.organization_id};
    try{for(const [key,meta] of Object.entries(fields)){
      const {input,type}=meta;let v=type==="checkbox"?input.checked:input.value.trim();
      if(v===""){if(input.required){msg.textContent="فیلد الزامی خالی است: "+key;return;}record[key]=null;continue;}
      if(type==="number"){v=Number(v);if(!Number.isFinite(v)||v<0){msg.textContent="عدد نامعتبر: "+key;return;}}
      if(type==="array")v=v.split(",").map(x=>x.trim()).filter(Boolean);
      if(type==="json")v=JSON.parse(v);
      if(type==="date"||type==="datetime-local")v=parseJalaliDateInput(input,type);
      record[key]=v;
    }}catch(err){msg.textContent="مقدار نامعتبر: "+err.message;return;}
    pending=record;preview.textContent=JSON.stringify(formatRecordPreview(record,fields),null,2);preview.classList.remove("hidden");confirm.disabled=false;msg.textContent="پیش‌نمایش آماده است.";
  });
  confirm.addEventListener("click",async()=>{
    if(!pending)return;confirm.disabled=true;review.disabled=true;msg.textContent="در حال ذخیره و بازخوانی…";
    try{
      await api({action:"write",module_key:module.module_key,table:tableName,operation:"update",filters:{id:row.id},record:pending,confirm_final_write:true});
      const check=await api({action:"read",module_key:module.module_key,table:tableName,filters:{id:row.id},limit:1});
      if(!check.rows?.length)throw new Error("بازخوانی رکورد ویرایش‌شده ناموفق بود.");
      msg.textContent="ویرایش و بازخوانی تأیید شد.";await openModule(module);
    }catch(err){msg.textContent="ویرایش انجام نشد: "+err.message;confirm.disabled=false;review.disabled=false;}
  });
  panel.append(form);card.append(panel);panel.scrollIntoView({behavior:"smooth",block:"center"});
}

const PDF_SECTION_TABLES=new Set([
  "cafes","customer_contacts","customer_followups","daily_missions","mission_stops","visit_reports","territories",
  "products","product_price_versions","invoices","invoice_items","daily_operation_reports",
  "alfa_accounts","alfa_opportunities","alfa_requirements","alfa_evidence","alfa_suppliers","alfa_supplier_quotes","alfa_proposals","alfa_contracts","alfa_followups","alfa_pipeline_summary",
  "growth_goals","growth_days","growth_actions","daily_tasks","growth_habits","growth_habit_logs","growth_health_logs","growth_workouts","growth_finance_entries","growth_learning_sessions","growth_learning_missions","growth_learning_mission_steps","growth_learning_mission_progress",
  "operational_missions","mission_requirements","notifications","operation_events","activity_logs",
  "alfa_priority_accounts","alfa_strategy_settings","followup_notifications","growth_goals","growth_habit_logs","growth_habits","growth_health_logs",
  "invoice_items","mission_stops","territory_neighborhoods"
]);
async function generateSectionPdf(module,tableName,organizationId,button,message) {
  button.disabled=true;
  const previous=button.textContent;
  try {
    let documentId=button.dataset.documentId||"";
    if(!documentId) {
      message.textContent="در حال ساخت گزارش از ردیف‌های قابل‌دسترسی با RLS…";
      const moduleKey=String(module.module_key||"").split(".")[0];
      const {data,error}=await supabase.rpc("request_pdf_section_report",{
        p_organization_id:organizationId,
        p_table_name:tableName,
        p_title:"گزارش "+(module.title||moduleKey)+" — "+tableName,
        p_module:String(module.module_key||moduleKey),
        p_confirm:true
      });
      if(error)throw error;
      documentId=data?.document_id;
      if(!documentId)throw new Error("شناسه سند PDF برنگشت.");
      button.dataset.documentId=documentId;
    }
    let doc=null;
    for(let attempt=0;attempt<18;attempt++) {
      const {data,error}=await supabase.from("generated_documents").select("id,status,error_message,file_name").eq("id",documentId).maybeSingle();
      if(error)throw error;
      doc=data;
      if(doc?.status==="ready")break;
      if(doc?.status==="failed")throw new Error(doc.error_message||"تولید PDF ناموفق بود.");
      message.textContent="گزارش در حال تولید است؛ وضعیت: "+(doc?.status||"در صف")+"…";
      await new Promise(resolve=>setTimeout(resolve,1000));
    }
    if(!doc||doc.status!=="ready") {
      message.textContent="گزارش در صف تولید باقی مانده است. با همین دکمه می‌توانی وضعیت را دوباره بررسی کنی.";
      button.textContent="بررسی / دانلود PDF";
      button.disabled=false;
      return;
    }
    const {data:signed,error:signedError}=await supabase.functions.invoke("taj-pdf-worker",{
      body:{action:"signed_url",document_id:documentId}
    });
    if(signedError)throw signedError;
    if(!signed?.signed_url)throw new Error(signed?.error||"لینک امن دانلود دریافت نشد.");
    const link=document.createElement("a");
    link.href=signed.signed_url;link.target="_blank";link.rel="noopener";link.download=doc.file_name||"report.pdf";
    document.body.append(link);link.click();link.remove();
    message.textContent="PDF تولید شد، در فضای خصوصی سازمان ذخیره شد و دانلود آن آغاز شد.";
    button.textContent="ساخت PDF جدید";
    delete button.dataset.documentId;
  } catch(error) {
    message.textContent="ساخت یا دانلود PDF ناموفق بود: "+(error.message||"خطای نامشخص");
    button.textContent=previous;
    delete button.dataset.documentId;
  } finally {
    button.disabled=false;
  }
}
function renderProfileRecordCards(rows, keys, tableName, module=null, allResults=[]) {
  const section=make("section","record-profile-grid");
  section.setAttribute("aria-label","کارت‌های پروفایل "+tableName);
  rows.slice(0,20).forEach((row,index)=>{
    const card=make("article","record-profile-card");
    const avatar=make("div","record-profile-avatar");
    const preferredIdentity=tableName==="cafes"?"name":tableName==="invoices"?"customer_name_snapshot":tableName==="products"?"name":tableName==="product_price_versions"?"price_label":null;
    const identityKey=(preferredIdentity&&keys.includes(preferredIdentity))?preferredIdentity:(keys.find(k=>!["id","organization_id","created_at","updated_at","user_id"].includes(k))||keys[0]);
    const identity=String(row[identityKey]??"رکورد "+(index+1));
    avatar.textContent=identity.trim().slice(0,1)||"•";
    const main=make("div","record-profile-main");
    const head=make("div","record-profile-head");
    head.append(make("b","record-profile-name",identity),make("small","record-profile-index","رکورد "+(index+1)));
    main.append(head);
    const meta=make("div","record-profile-meta");
    const preferredMeta=tableName==="invoices"?["invoice_number","issue_date","status","total","delivery_date"]:tableName==="cafes"?["phone","neighborhood","monthly_consumption_kg","current_supplier"]:tableName==="products"?["group_code","product_type","default_unit","is_active"]:null;
    const metaKeys=preferredMeta?preferredMeta.filter(k=>k!==identityKey&&keys.includes(k)).slice(0,3):keys.filter(k=>k!==identityKey&&!["id","organization_id","created_at","updated_at","user_id"].includes(k)).slice(0,3);
    metaKeys.forEach(k=>{
      const item=make("span","record-profile-chip");
      item.append(make("small","",k),make("b","",formatFieldForUi(k,row[k])));
      meta.append(item);
    });
    main.append(meta);
    const details=make("details","record-profile-details");
    const summary=make("summary","","مشاهده جزئیات و سوابق");
    details.append(summary);
    const body=make("div","record-profile-fields");
    keys.forEach(k=>{
      const field=make("div","record-profile-field");
      field.append(make("small","",k),make("span","",formatFieldForUi(k,row[k])));
      body.append(field);
    });
    details.append(body);
    card.append(avatar,main,details);
    if(tableName==="cafes") {
      const invoiceRows=allResults.find(item=>item.table==="invoices")?.result?.rows||[];
      const relatedInvoices=invoiceRows.filter(invoice=>invoice.cafe_id===row.id || (invoice.customer_name_snapshot&&invoice.customer_name_snapshot===row.name));
      const actions=make("div","record-profile-actions");
      const orders=make("details","record-profile-related");
      const ordersSummary=make("summary","","سفارش‌ها و فاکتورهای این مشتری • "+relatedInvoices.length);
      orders.append(ordersSummary);
      if(relatedInvoices.length) relatedInvoices.slice(0,8).forEach(invoice=>{
        const item=make("article","record-profile-related-row");
        item.append(make("b","","فاکتور "+(invoice.invoice_number??"—")),make("span","",formatPersianDate(invoice.issue_date,false)),make("small","",String(invoice.status||"وضعیت ثبت نشده")+" • "+formatFieldForUi("total",invoice.total)));
        orders.append(item);
      });
      else orders.append(make("small","muted","فاکتوری در منابع بارگذاری‌شده برای این مشتری پیدا نشد."));
      details.append(orders);
      const createOrder=make("button","ghost record-profile-action","ثبت سفارش جدید");
      createOrder.type="button";
      createOrder.addEventListener("click",()=>{
        const sales=state.modules.find(item=>item.module_key==="taj.sales"&&item.is_enabled);
        if(sales) openModule(sales); else showMessage("زیرماژول فروش در ساختار فعال پیدا نشد.");
      });
      actions.append(createOrder);
      card.append(actions);
    }
    if(tableName==="invoices") {
      const invoiceItems=allResults.find(item=>item.table==="invoice_items")?.result?.rows||[];
      const relatedItems=invoiceItems.filter(item=>item.invoice_id===row.id);
      const itemDetails=make("details","record-profile-related");
      itemDetails.append(make("summary","","اقلام فاکتور • "+relatedItems.length));
      if(relatedItems.length) relatedItems.forEach(item=>{
        const line=make("article","record-profile-related-row");
        line.append(make("b","",item.product_name_snapshot||item.product_name||item.product_id||"قلم فاکتور"),make("span","", "تعداد: "+(item.quantity??"—")),make("small","", "قیمت واحد: "+(item.unit_price??"—")+" • جمع: "+(item.line_total??"—")));
        itemDetails.append(line);
      });
      else itemDetails.append(make("small","muted","قلم فاکتوری برای این شناسه در منابع بارگذاری‌شده پیدا نشد."));
      details.append(itemDetails);
      const actions=make("div","record-profile-actions");
      const customer=make("button","ghost record-profile-action","باز کردن CRM مشتری");
      customer.type="button";
      customer.addEventListener("click",()=>{
        const crm=state.modules.find(item=>item.module_key==="taj.crm"&&item.is_enabled);
        if(crm) openModule(crm);
      });
      actions.append(customer);
      card.append(actions);
    }
    section.append(card);
  });
  return section;
}

function renderReadTable(tableName, result, module=null, workflow=null, allResults=[]) {
  const card = make("section", "data-table-card");
  card.dataset.tableName=tableName;
  const head = make("div", "data-table-head");
  head.append(make("h3", "", tableName));
  if (result.error) {
    head.append(make("span", "data-status status-error", "خطای دسترسی/خواندن"));
    card.append(head, make("p", "message", result.error + (result.code ? " • " + result.code : "")));
    return card;
  }
  const rows = Array.isArray(result.rows) ? result.rows : [];
  const accessCheck = (state.bootstrap?.table_checks || []).find(item => item.table === tableName);
  const status = rows.length === 0
    ? accessCheck?.status === "rls_filtered_empty"
      ? make("span", "data-status status-empty", "بدون ردیف قابل‌دسترسی با RLS")
      : accessCheck?.status === "empty"
        ? make("span", "data-status status-empty", "جدول واقعاً خالی")
        : make("span", "data-status status-empty", "بدون ردیف قابل‌نمایش")
    : accessCheck?.status === "rls_filtered"
      ? make("span", "data-status status-ok", "خواندن موفق؛ بخشی از داده‌ها با RLS محدود است")
      : make("span", "data-status status-ok", "خواندن موفق");
  head.append(status);
  const meta = make("p", "data-meta", "تعداد کل: " + (result.total_count ?? rows.length) + " • دریافت‌شده: " + rows.length + " • زمان: " + new Date().toLocaleString("fa-IR",{timeZone:"Asia/Tehran",calendar:"persian",numberingSystem:"arabext"}));
  card.append(head, meta);
  if (!rows.length) {
    card.append(make("p", "empty-state", "در این جدول رکوردی برای نمایش وجود ندارد."));
    return card;
  }
  const keys = [...new Set(rows.flatMap(row => Object.keys(row)))];
  card.append(renderProfileRecordCards(rows, keys, tableName, module, allResults));
  const archive=make("details","record-table-archive");
  archive.append(make("summary","","نمایش جدول کامل و فنی"));
  const wrap = make("div", "table-scroll");
  const table = make("table", "live-table");
  const thead = document.createElement("thead");
  const trh = document.createElement("tr");
  const archiveKeys = keys.slice(0, 8);
  for (const key of archiveKeys) trh.append(make("th", "", key));
  thead.append(trh);
  const tbody = document.createElement("tbody");
  for (const row of rows.slice(0, 20)) {
    const tr = document.createElement("tr");
    for (const key of archiveKeys) {
      let value = formatFieldForUi(key,row[key]);
      if (typeof value === "string" && value.length > 180) value = value.slice(0,177) + "…";
      tr.append(make("td","",value));
    }
    tbody.append(tr);
  }
  table.append(thead, tbody);
  wrap.append(table);
  archive.append(wrap);
  card.append(archive);
  if(module && workflow?.write_policy==="confirm" && workflow.workflow?.operational_contract?.write_tables?.includes(tableName) && tableName!=="visit_reports" && OPERATIONAL_FORMS[tableName]){
    rows.slice(0,20).forEach((row,index)=>{
      const edit=make("button","ghost","ویرایش ردیف "+(index+1));edit.type="button";
      edit.addEventListener("click",()=>createOperationalEditor(card,module,tableName,row,allResults));
      card.append(edit);
    });
  }
  if ((result.total_count ?? rows.length) > rows.length) {
    card.append(make("p", "data-meta", "برای جلوگیری از بارگذاری حجیم، فعلاً ۵۰ رکورد اول خوانده شده‌اند."));
  }
  if(module && rows.length && PDF_SECTION_TABLES.has(tableName)){
    const orgIds=[...new Set(rows.map(row=>row.organization_id).filter(Boolean))];
    if(orgIds.length===1){
      const exportButton=make("button","ghost section-pdf-button","ساخت PDF و ذخیره در حساب");
      exportButton.type="button";
      const exportMessage=make("p","data-meta section-pdf-message","");
      exportButton.addEventListener("click",()=>generateSectionPdf(module,tableName,orgIds[0],exportButton,exportMessage));
      card.append(exportButton,exportMessage);
    }
  }
  return card;
}


function addField(parent, labelText, name, type = "text", required = false, options = null) {
  const wrap = make("label", "crm-field");
  wrap.append(make("span", "", labelText));
  let input;
  if (type === "select") {
    input = document.createElement("select");
    input.append(new Option("انتخاب کن", ""));
    for (const option of (options || [])) input.append(new Option(option.label, option.value));
  } else if (type === "textarea") {
    input = document.createElement("textarea");
    input.rows = 3;
  } else if(type==="date" || type==="datetime-local") {
    input=createJalaliDateInput(type);
  } else {
    input = document.createElement("input");
    input.type = type;
  }
  input.name = name;
  input.required = required;
  wrap.append(input);
  parent.append(wrap);
  return input;
}

function createCrmWorkspace(content, module, results) {
  const tables = Object.fromEntries(results.map(x => [x.table, x.result.rows || []]));
  const cafes = tables.cafes || [];
  const invoices = tables.invoices || [];
  const invoiceItems = tables.invoice_items || [];
  const contacts = tables.customer_contacts || [];
  const allReports = tables.visit_reports || [];
  const finalReports = (allReports.length ? allReports : (tables.taj_crm_visit_reports_default || []))
    .filter(r => r.status === undefined || r.status === "final");
  const historySchemaReady = allReports.length > 0
    && ["cafe_grade_snapshot","territory_name_snapshot","north_boundary_snapshot","south_boundary_snapshot","east_boundary_snapshot","west_boundary_snapshot","no_cooperation_followup_days"].every(key=>Object.prototype.hasOwnProperty.call(allReports[0],key));
  const neighborhoods = tables.taj_neighborhood_catalog || [];
  const territories = tables.territories || [];
  const organizations = tables.organizations || [];
  const orgIds = [...new Set(cafes.map(c => c.organization_id).filter(Boolean))];
  const orgId = orgIds[0] || organizations[0]?.id;
  if (!orgId) {
    content.append(make("section", "workflow-box", "سازمان قابل‌دسترسی در داده‌های احراز هویت‌شده پیدا نشد؛ CRM در حالت فقط‌خواندنی باقی ماند."));
    return;
  }
  const org = organizations.find(x => x.id === orgId);
  const section = make("section", "crm-workspace crm-three-section");
  section.dataset.entryTable="cafes";
  section.append(make("div", "card-kicker", "TAJ CRM • LIVE WORKSPACE"));
  section.append(make("h3", "", "مشتریان و گزارش‌های ویزیت"));
  section.append(make("p", "muted", "گزارش‌های نهایی در ابتدای پنل نمایش داده می‌شوند. پیش‌نویس‌ها در فهرست عادی پنهان‌اند. هیچ اطلاعاتی بدون تأیید نهایی ثبت نمی‌شود."));
  const meta = make("div", "crm-live-meta");
  meta.append(make("span", "", "خواندن زنده: " + new Date().toLocaleString("fa-IR", { timeZone: "Asia/Tehran" })));
  meta.append(make("span", "", "مشتری: " + cafes.length));
  meta.append(make("span", "", "گزارش نهایی: " + finalReports.length));
  section.append(meta);
  if(!historySchemaReady){
    section.append(make("p","message","ساختار ذخیره‌سازی تاریخچه هنوز کامل نشده است. پیش‌نمایش گزارش فعال است، اما ثبت نهایی تا اعمال مهاجرت تأییدشدهٔ دیتابیس غیرفعال می‌ماند تا سطح کافه و محدودهٔ تاریخی از دست نرود."));
  }

  // History navigation: landing -> Persian month -> day/territory -> cafe -> selected visit + longitudinal history.
  const history = make("section","crm-history-panel crm-history-navigation");
  const historyHead = make("div","crm-history-heading");
  historyHead.append(make("h4","","مشاهده سوابق گزارشات"));
  historyHead.append(make("p","muted","سوابق به ترتیب ماه، روز و محدوده مرتب شده‌اند؛ شناسه‌های فنی نمایش داده نمی‌شوند."));
  history.append(historyHead);
  const historyBody = make("div","crm-history-body");
  history.append(historyBody);
  const historyPdfExports=make("div","crm-pdf-exports");
  historyPdfExports.append(make("h5","","خروجی و بایگانی PDF"));
  [["visit_reports","گزارش‌های ویزیت"],["cafes","پرونده مشتریان"],["customer_contacts","مخاطبان مشتریان"],["customer_followups","پیگیری‌های مشتریان"]].forEach(([tableName,label])=>{
    const button=make("button","ghost section-pdf-button","ساخت PDF: "+label);button.type="button";
    const note=make("p","data-meta section-pdf-message","");
    button.addEventListener("click",()=>generateSectionPdf(module,tableName,orgId,button,note));
    historyPdfExports.append(button,note);
  });
  history.append(historyPdfExports);
  const jalali = value => {
    if(!value) return {year:"نامشخص",month:"تاریخ نامشخص",day:"نامشخص",label:"تاریخ نامشخص"};
    const d=new Date(value);
    const parts=new Intl.DateTimeFormat("fa-IR-u-ca-persian",{timeZone:"Asia/Tehran",year:"numeric",month:"long",day:"numeric"}).formatToParts(d);
    const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));
    return {year:p.year||"",month:p.month||"",day:p.day||"",label:new Intl.DateTimeFormat("fa-IR-u-ca-persian",{timeZone:"Asia/Tehran",year:"numeric",month:"long",day:"numeric"}).format(d)};
  };
  const territoryFor = r => { const cafe=cafes.find(c=>c.id===r.cafe_id); return territories.find(t=>t.id===r.territory_id || t.id===cafe?.territory_id) || null; };
  const territoryNameFor = r => r.territory_name_snapshot || territoryFor(r)?.name || r.neighborhood_snapshot || cafes.find(c=>c.id===r.cafe_id)?.neighborhood || "محدوده ثبت‌نشده";
  const boundaryFor = (r,side) => r[side+"_boundary_snapshot"] || territoryFor(r)?.[side+"_boundary"] || null;
  const reportDateKey = r => {
    const d=new Date(r.finalized_at||r.created_at||r.visit_date||0);
    return Number.isNaN(d.getTime()) ? "unknown" : new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Tehran",year:"numeric",month:"2-digit",day:"2-digit"}).format(d);
  };
  const primaryForHistory = id => contacts.find(c=>c.cafe_id===id&&c.is_primary)||contacts.find(c=>c.cafe_id===id);
  const showHistoryHome = () => {
    historyBody.replaceChildren();
    const launch=make("button","history-launch-circle");
    launch.type="button";
    launch.append(make("span","history-launch-icon","◷"),make("b","","مشاهده سوابق گزارشات"),make("small","","ورود به آرشیو ویزیت‌ها"));
    launch.addEventListener("click",showHistoryMonths);
    historyBody.append(launch);
  };
  const showHistoryMonths = () => {
    historyBody.replaceChildren();
    const back=make("button","ghost orbit-back","← بازگشت");
    back.type="button"; back.addEventListener("click",showHistoryHome);
    historyBody.append(back,make("h5","","انتخاب ماه"));
    const groups=new Map();
    for(const r of finalReports){
      const j=jalali(r.finalized_at||r.created_at||r.visit_date), key=j.year+"-"+j.month;
      if(!groups.has(key)) groups.set(key,{year:j.year,month:j.month,reports:[]});
      groups.get(key).reports.push(r);
    }
    const grid=make("div","history-choice-grid");
    [...groups.entries()].sort((a,b)=>Math.max(...b[1].reports.map(r=>new Date(r.finalized_at||r.created_at||0).getTime()))-Math.max(...a[1].reports.map(r=>new Date(r.created_at||0).getTime()))).forEach(([key,g])=>{
      const btn=make("button","history-choice");
      btn.type="button";
      btn.append(make("b","","ماه "+g.month),make("small","",g.year+" • "+g.reports.length+" گزارش"));
      btn.addEventListener("click",()=>showHistoryDays(key,g));
      grid.append(btn);
    });
    if(!groups.size) grid.append(make("p","empty-state","هنوز گزارشی برای نمایش وجود ندارد."));
    historyBody.append(grid);
  };
  const showHistoryDays = (monthKey,group) => {
    historyBody.replaceChildren();
    const back=make("button","ghost orbit-back","← بازگشت به ماه‌ها");
    back.type="button";back.addEventListener("click",showHistoryMonths);
    historyBody.append(back,make("h5","","ماه "+group.month+" "+group.year));
    const days=new Map();
    group.reports.forEach(r=>{
      const dateKey=reportDateKey(r), area=territoryNameFor(r), key=dateKey+"|"+area;
      if(!days.has(key)) days.set(key,{dateKey,area,reports:[]});
      days.get(key).reports.push(r);
    });
    const grid=make("div","history-choice-grid");
    [...days.entries()].sort((a,b)=>b[1].dateKey.localeCompare(a[1].dateKey)||a[1].area.localeCompare(b[1].area,"fa")).forEach(([key,g])=>{
      const date=jalali(g.reports[0].finalized_at||g.reports[0].created_at||g.reports[0].visit_date);
      const btn=make("button","history-choice history-day-choice");
      btn.type="button";
      btn.append(make("b","","روز "+date.day+" "+date.month),make("small","",g.area+" • "+g.reports.length+" کافه"));
      btn.addEventListener("click",()=>showHistoryDay(g.reports,g.dateKey,g.area,monthKey,group));
      grid.append(btn);
    });
    historyBody.append(grid);
  };
  const showHistoryDay = (rows,dateKey,area,monthKey,group) => {
    historyBody.replaceChildren();
    const back=make("button","ghost orbit-back","← بازگشت به روزها");
    back.type="button";back.addEventListener("click",()=>showHistoryDays(monthKey,group));
    historyBody.append(back,make("h5","","گزارش‌های "+jalali(rows[0].finalized_at||rows[0].created_at||rows[0].visit_date).label));
    const bounds=make("div","history-territory");
    bounds.append(make("b","","محدوده: "+area));
    const sides=["north","south","east","west"];
    const labels={north:"شمال",south:"جنوب",east:"شرق",west:"غرب"};
    bounds.append(make("p","",sides.map(side=>labels[side]+": "+(boundaryFor(rows[0],side)||"ثبت نشده")).join("  |  ")));
    if(!rows[0].territory_name_snapshot) bounds.append(make("small","muted","مرزهای تاریخی این گزارش در ساختار فعلی ذخیره نشده‌اند؛ پس از تکمیل مهاجرت CRM، مرزها برای گزارش‌های جدید ثابت می‌مانند."));
    historyBody.append(bounds);
    const list=make("div","history-cafe-list");
    rows.slice().sort((x,y)=>String(x.cafe_name_snapshot||"").localeCompare(String(y.cafe_name_snapshot||""),"fa")).forEach(r=>{
      const cafe=cafes.find(c=>c.id===r.cafe_id);
      const contact=primaryForHistory(r.cafe_id);
      const btn=make("button","history-cafe-choice");
      btn.type="button";
      btn.append(make("b","",r.cafe_name_snapshot||cafe?.name||"کافه بدون نام"),make("small","",contact?.full_name||r.manager_name_snapshot||"مدیر ثبت نشده"));
      btn.addEventListener("click",()=>showHistoryCafe(cafe,r,rows,dateKey,area,monthKey,group));
      list.append(btn);
    });
    historyBody.append(list);
  };
  const showHistoryCafe = async (cafe,selected,dayRows,dateKey,area,monthKey,group) => {
    historyBody.replaceChildren();
    const back=make("button","ghost orbit-back","← بازگشت به فهرست کافه‌ها");
    back.type="button";back.addEventListener("click",()=>showHistoryDay(dayRows,dateKey,area,monthKey,group));
    historyBody.append(back,make("h5","","پروفایل کافه و گزارش ویزیت"));
    if(!cafe){historyBody.append(make("p","empty-state","پروفایل این کافه در داده‌های قابل‌دسترسی پیدا نشد."));return;}
    let profile=cafe, reports=finalReports.filter(r=>r.cafe_id===cafe.id);
    try{
      const detail=await api({action:"crm_profile_history",module_key:"taj.crm",organization_id:orgId,cafe_id:cafe.id});
      profile=detail.cafe||cafe; reports=(detail.reports||reports).filter(r=>r.status==="final");
    }catch(error){historyBody.append(make("p","message","دریافت تاریخچه کامل ممکن نشد؛ گزارش‌های بارگذاری‌شده نمایش داده می‌شوند. "+error.message));}
    const contact=primaryForHistory(cafe.id);
    const profileCard=make("section","history-profile-card");
    profileCard.append(make("h6","",profile.name||cafe.name));
    profileCard.append(make("p","", "مدیر: "+(contact?.full_name||"ثبت نشده")+" • تماس: "+(contact?.phone||profile.phone||"ثبت نشده")));
    profileCard.append(make("p","", "آدرس: "+(profile.address||"ثبت نشده")+" • مصرف ماهانه: "+(profile.monthly_consumption_kg??"—")+" کیلو"));
    profileCard.append(make("p","", "تأمین‌کننده فعلی: "+(profile.current_supplier||"ثبت نشده")));
    const latestGrade=reports.slice().sort((a,b)=>String(b.finalized_at||b.created_at||"").localeCompare(String(a.finalized_at||a.created_at||"")))[0]?.cafe_grade_snapshot;
    profileCard.append(make("p","", "سطح کافه: "+(selected.cafe_grade_snapshot||latestGrade||"در گزارش‌های قبلی ثبت نشده")));
    const customerOrders=invoices.filter(invoice=>invoice.cafe_id===cafe.id || (invoice.customer_name_snapshot&&invoice.customer_name_snapshot===(profile.name||cafe.name)));
    const latestOrder=customerOrders.slice().sort((a,b)=>String(b.issue_date||"").localeCompare(String(a.issue_date||"")))[0];
    if(latestOrder?.issue_date){
      const lastOrderDate=new Date(String(latestOrder.issue_date).slice(0,10)+"T12:00:00+03:30");
      const elapsedDays=Number.isNaN(lastOrderDate.getTime())?"نامشخص":Math.max(0,Math.floor((Date.now()-lastOrderDate.getTime())/86400000));
      profileCard.append(make("p","history-last-order","آخرین سفارش: "+formatPersianDate(latestOrder.issue_date,false)+" • فاصله از آخرین سفارش: "+elapsedDays+" روز • فاکتور "+(latestOrder.invoice_number??"—")));
    }else{
      profileCard.append(make("p","history-last-order","آخرین سفارش ثبت‌شده: ندارد"));
    }
    const ordersPanel=make("details","history-orders-panel");
    ordersPanel.append(make("summary","","سوابق سفارش و فاکتور • "+customerOrders.length));
    if(customerOrders.length){
      customerOrders.slice().sort((a,b)=>String(b.issue_date||"").localeCompare(String(a.issue_date||""))).forEach(invoice=>{
        const order=make("article","history-order-row");
        order.append(make("b","","فاکتور "+(invoice.invoice_number??"—")));
        order.append(make("span","",formatPersianDate(invoice.issue_date,false)+" • "+(invoice.status||"وضعیت ثبت نشده")));
        order.append(make("strong","",String(invoice.total??"—")+" "+(invoice.currency||"")));
        const items=invoiceItems.filter(item=>item.invoice_id===invoice.id);
        const itemList=make("details","history-order-items");
        itemList.append(make("summary","","اقلام فاکتور • "+items.length));
        if(items.length)items.forEach(item=>itemList.append(make("p","",String(item.product_name_snapshot||"محصول")+" • "+(item.quantity??"—")+" "+(item.unit||"")+" • "+(item.line_total??"—"))));
        else itemList.append(make("small","muted","اقلامی در داده‌های قابل‌دسترسی برای این فاکتور پیدا نشد."));
        order.append(itemList);
        ordersPanel.append(order);
      });
    }else ordersPanel.append(make("small","muted","در سوابق قابل‌دسترسی فاکتوری برای این مشتری ثبت نشده است."));
    profileCard.append(ordersPanel);
    const orderAction=make("button","ghost history-order-action","ثبت سفارش جدید");
    orderAction.type="button";
    orderAction.addEventListener("click",()=>{
      const sales=state.modules.find(item=>item.module_key==="taj.sales"&&item.is_enabled);
      if(sales)openModule(sales);else showMessage("زیرماژول فروش در ساختار فعال پیدا نشد.");
    });
    profileCard.append(orderAction);
    historyBody.append(profileCard);
    const reportCard=make("section","history-selected-report");
    reportCard.append(make("h6","","گزارش انتخاب‌شده • "+jalali(selected.created_at||selected.visit_date).label));
    const selectedArea=territoryFor(selected);
    reportCard.append(make("p","", "محدوده: "+(territoryNameFor(selected)||selectedArea?.name||area)));
    reportCard.append(make("p","", "نوع ویزیت: "+(selected.visit_type==="new"?"مشتری جدید":"مشتری قبلی")));
    reportCard.append(make("p","", "مدیر هنگام ثبت: "+(selected.manager_name_snapshot||"ثبت نشده")+" • تماس: "+(selected.phone_snapshot||"ثبت نشده")));
    reportCard.append(make("p","", "آدرس هنگام ثبت: "+(selected.address_snapshot||"ثبت نشده")));
    reportCard.append(make("p","", "نیاز و لاین مصرفی: "+(selected.needs_snapshot||"ثبت نشده")));
    reportCard.append(make("p","", "سطح کافه: "+(selected.cafe_grade_snapshot||"ثبت نشده")));
    const reportBody=make("p","","");
    reportBody.textContent=selected.report_text||"شرح گزارش ثبت نشده است.";
    reportCard.append(reportBody);
    reportCard.append(make("p","muted","وضعیت پیگیری: "+(selected.cooperation_status||"ثبت نشده")+" • "+(selected.cooperation_status_note||"")));
    if(selected.follow_up_at) reportCard.append(make("p","", "پیگیری بعدی: "+jalali(selected.follow_up_at).label));
    const edit=make("button","ghost history-edit-button","ویرایش گزارش");
    edit.type="button";
    const editPanel=make("section","history-edit-panel hidden");
    const editText=addField(editPanel,"شرح گزارش","history_edit_report","textarea");
    editText.value=selected.report_text||"";
    const editStatus=addField(editPanel,"وضعیت پیگیری","history_edit_status","select",true,[
      {value:"active",label:"مشتری فعال"},
      {value:"near_purchase",label:"نزدیک به خرید • پیگیری خیلی جدی"},
      {value:"negotiation",label:"در حال مذاکره • پیگیری نامشخص"},
      {value:"unsuccessful",label:"عدم همکاری"}
    ]);
    editStatus.value=selected.cooperation_status||"negotiation";
    let editGrade=null;
    if("cafe_grade_snapshot" in selected){
      editGrade=addField(editPanel,"سطح کافه","history_edit_grade","select",false,["A+","A","B+","B","C"].map(x=>({value:x,label:x})));
      editGrade.value=selected.cafe_grade_snapshot||"";
    }
    const editNote=addField(editPanel,"یادداشت وضعیت / زمان پیگیری بعدی","history_edit_note","textarea");
    editNote.value=selected.cooperation_status_note||"";
    const previewEdit=make("button","ghost","پیش‌نمایش ویرایش");
    previewEdit.type="button";
    const editPreview=make("pre","history-edit-preview hidden","");
    const confirmEdit=make("button","primary","تأیید نهایی و ذخیره ویرایش");
    confirmEdit.type="button";confirmEdit.disabled=true;
    const editMessage=make("p","message","");
    previewEdit.addEventListener("click",()=>{
      editPreview.textContent="گزارش قبلی:\n"+(selected.report_text||"—")+"\n\nگزارش جدید:\n"+editText.value+"\n\nوضعیت جدید: "+editStatus.value+"\nسطح کافه: "+(editGrade?.value||"بدون تغییر") +"\nیادداشت: "+editNote.value+"\n\nفقط همین گزارش ویرایش می‌شود؛ هیچ رکورد دیگری تغییر نمی‌کند.";
      editPreview.classList.remove("hidden");confirmEdit.disabled=false;
      editMessage.textContent="پیش‌نمایش آماده است. برای ذخیره باید دکمه تأیید نهایی را بزنی.";
    });
    confirmEdit.addEventListener("click",async()=>{
      if(confirmEdit.disabled||!editText.value.trim())return;
      confirmEdit.disabled=true;previewEdit.disabled=true;
      editMessage.textContent="در حال ذخیره با نشست کاربر و سیاست RLS…";
      const {data,error}=await supabase.from("visit_reports").update({
        report_text:editText.value.trim(),
        cooperation_status:editStatus.value,
        cooperation_status_note:editNote.value.trim()||null,
        ...(editGrade ? {cafe_grade_snapshot:editGrade.value||null} : {}),
        updated_at:new Date().toISOString(),
        updated_by:state.session?.user?.id
      }).eq("id",selected.id).eq("organization_id",orgId).select("id").single();
      if(error||!data){
        editMessage.textContent="ذخیره انجام نشد: "+(error?.message||"گزارش قابل‌ویرایش پیدا نشد.");
        confirmEdit.disabled=false;previewEdit.disabled=false;return;
      }
      selected.report_text=editText.value.trim();selected.cooperation_status=editStatus.value;selected.cooperation_status_note=editNote.value.trim()||null;
      if(editGrade) selected.cafe_grade_snapshot=editGrade.value||null;
      reportBody.textContent=selected.report_text;
      editMessage.textContent="ویرایش با موفقیت ذخیره شد.";
      edit.classList.add("hidden");
      editPanel.classList.add("hidden");
      showMessage("ویرایش گزارش با RLS ذخیره شد.");
    });
    edit.addEventListener("click",()=>{editPanel.classList.toggle("hidden");edit.scrollIntoView({behavior:"smooth",block:"center"});});
    editPanel.append(previewEdit,editPreview,confirmEdit,editMessage);
    editPanel.prepend(editText,editStatus,...(editGrade?[editGrade]:[]),editNote);
    reportCard.append(edit,editPanel);
    historyBody.append(reportCard);
    const olderNewer=make("section","history-timeline");
    olderNewer.append(make("h6","","سوابق دیگر همین کافه"));
    const timeline=reports.filter(r=>r.id!==selected.id).sort((a,b)=>String(b.created_at||"").localeCompare(String(a.created_at||"")));
    if(!timeline.length) olderNewer.append(make("p","empty-state","گزارش دیگری برای این کافه ثبت نشده است."));
    timeline.forEach(r=>{
      const item=make("article","history-timeline-item");
      item.append(make("b","",jalali(r.finalized_at||r.created_at||r.visit_date).label),make("small","",territoryNameFor(r)),make("p","",r.report_text||"بدون شرح"));
      olderNewer.append(item);
    });
    historyBody.append(olderNewer);
  };
  showHistoryHome();

  // Section 2 — area name and always-empty user-entered boundaries.
  const areaPanel = make("section", "crm-area-panel");
  areaPanel.append(make("h4", "", "۲. محدوده ویزیت جدید"));
  const today = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { timeZone: "Asia/Tehran", year:"numeric", month:"2-digit", day:"2-digit" }).format(new Date());
  const dateLine = make("div", "crm-live-meta");
  dateLine.append(make("span", "", "تاریخ امروز: " + today));
  dateLine.append(make("span", "", "منطقه زمانی: تهران"));
  areaPanel.append(dateLine);
  const areaName = addField(areaPanel, "نام محدوده / محله", "crm_area_name", "text", true);
  areaName.placeholder = "نام محله را تایپ کن؛ پیشنهادها با هر حرف فیلتر می‌شوند";
  const areaSuggestions = make("div", "crm-suggestions");
  areaPanel.append(areaSuggestions);
  const boundaryGrid = make("div", "crm-boundary-grid");
  const north = addField(boundaryGrid, "مرز شمالی", "north_boundary");
  const south = addField(boundaryGrid, "مرز جنوبی", "south_boundary");
  const east = addField(boundaryGrid, "مرز شرقی", "east_boundary");
  const west = addField(boundaryGrid, "مرز غربی", "west_boundary");
  for (const field of [north,south,east,west]) field.value = "";
  areaPanel.append(boundaryGrid);
  const areaHint = make("small", "muted", "چهار مرز عمداً خالی‌اند و فقط با ورود دستی تو تکمیل می‌شوند؛ انتخاب محله هیچ مرزی را پر نمی‌کند.");
  areaPanel.append(areaHint);
  areaName.addEventListener("input", () => {
    const q = areaName.value.trim().replace(/[يى]/g,"ی").replace(/ك/g,"ک");
    areaSuggestions.replaceChildren();
    if (!q) return;
    const matches = neighborhoods.filter(n => (n.canonical_name || "").includes(q) || (n.normalized_name || "").includes(q))
      .slice(0, 12);
    for (const n of matches) {
      const b = make("button", "crm-suggestion", n.canonical_name + " • منطقه " + (n.municipality_district ?? "نامشخص") + " • " + (n.validation_status || "وضعیت نامشخص"));
      b.type = "button";
      b.addEventListener("click", () => { areaName.value = n.canonical_name; areaSuggestions.replaceChildren(); });
      areaSuggestions.append(b);
    }
    if (!matches.length) areaSuggestions.append(make("small", "muted", "در داده‌های بارگذاری‌شده نتیجه‌ای نیست؛ می‌توانی نام محدوده را دستی وارد کنی."));
  });
  section.append(areaPanel);

  // Section 3 — twenty independent profile + visit-report rows.
  const listPanel = make("section", "crm-rows-panel");
  listPanel.append(make("h4", "", "۳. فهرست ثبت گزارشات — ۲۰ ردیف"));
  listPanel.append(make("p", "muted", "هر ردیف یک پروفایل مشتری و گزارش همان ویزیت دارد. نام مشتری با داده‌های بازیابی‌شده تطبیق داده می‌شود؛ انتخاب مشتری موجود الزامی است تا شناسه اشتباه متصل نشود."));
  const form = document.createElement("form");
  form.className = "crm-form crm-twenty-form";
  const rowStates = [];
  const statusOptions = [
    ["active","در حال همکاری"],["negotiation","در حال مذاکره"],["near_purchase","نزدیک به خرید"],
    ["temporarily_paused","توقف موقت"],["unsuccessful","همکاری ناموفق"]
  ];
  const latestReport = cafeId => allReports.filter(r => r.cafe_id === cafeId && r.status === "final")
    .sort((a,b) => String(b.created_at || "").localeCompare(String(a.created_at || "")))[0];
  const primaryContact = cafeId => contacts.find(c => c.cafe_id === cafeId && c.is_primary) || contacts.find(c => c.cafe_id === cafeId);
  for (let i=0;i<20;i++) {
    const card = make("section", "crm-row-card");
    const rowToggle = make("button", "crm-row-heading", "ردیف " + String(i+1).padStart(2,"0") + "  ▾");
    rowToggle.type = "button";
    rowToggle.setAttribute("aria-expanded", "false");
    const rowBody = make("div", "crm-row-body hidden");
    rowToggle.addEventListener("click", () => {
      const shouldOpen = rowBody.classList.contains("hidden");
      rowStates.forEach(other => {
        other.body.classList.add("hidden");
        other.toggle.setAttribute("aria-expanded", "false");
        other.toggle.textContent = "ردیف " + String(other.index+1).padStart(2,"0") + "  ▾";
      });
      if (shouldOpen) {
        rowBody.classList.remove("hidden");
        rowToggle.setAttribute("aria-expanded", "true");
        rowToggle.textContent = "ردیف " + String(i+1).padStart(2,"0") + "  ▴";
      }
    });
    card.append(rowToggle, rowBody);
    const name = addField(card, "نام کافه", "cafe_name_" + i, "text", false);
    name.placeholder = "نام مشتری را وارد کن";
    const suggestions = make("div", "crm-suggestions");
    card.append(suggestions);
    const profile = make("div", "crm-profile-preview");
    const profileTitle = make("b", "", "پروفایل مشتری");
    const profileMeta = make("p", "muted", "هنوز مشتری انتخاب نشده است.");
    const address = addField(profile, "آدرس", "address_" + i);
    const phone = addField(profile, "شماره موبایل / تماس", "phone_" + i, "tel");
    const consumption = addField(profile, "مصرف ماهانه (کیلوگرم)", "consumption_" + i, "number");
    const supplier = addField(profile, "تأمین‌کننده فعلی", "supplier_" + i);
    const needs = addField(profile, "لاین / نیاز مصرفی", "needs_" + i, "textarea");
    const contactName = addField(profile, "مدیر / مخاطب", "manager_" + i);
    const contactPhone = addField(profile, "شماره مخاطب", "manager_phone_" + i, "tel");
    const keyInsight = make("p", "crm-key-insight", "نکته کلیدی از سوابق: —");
    profile.prepend(profileTitle, profileMeta);
    profile.append(keyInsight);
    rowBody.append(profile);
    const reportBox = make("div", "crm-report-entry");
    reportBox.append(make("b", "", "ثبت گزارش ویزیت"));
    const report = addField(reportBox, "شرح گزارش و نتیجه ویزیت", "report_" + i, "textarea");
    report.rows = 4;
    const cafeGrade = addField(reportBox,"سطح کافه","cafe_grade_"+i,"select",false,["A+","A","B+","B","C"].map(x=>({value:x,label:x})));
    const gradeNotice=make("small","muted","این انتخاب فعلاً در پیش‌نمایش دیده می‌شود؛ برای ذخیره دائمی باید ستون اختصاصی پایگاه داده اضافه شود.");
    cafeGrade.parentElement.append(gradeNotice);
    const cooperation = addField(reportBox, "نوع احراز کافه / وضعیت پیگیری", "cooperation_" + i, "select", false, [
      {value:"active",label:"مشتری فعال"},
      {value:"near_purchase",label:"نزدیک به خرید • پیگیری خیلی جدی"},
      {value:"negotiation",label:"در حال مذاکره • پیگیری نامشخص"},
      {value:"unsuccessful",label:"عدم همکاری"}
    ]);
    const noCooperationDelay = addField(reportBox,"فاصله پیگیری بعدی در صورت عدم همکاری","no_cooperation_delay_"+i,"select",false,[
      {value:"30",label:"۱ ماه • ۳۰ روز"},{value:"90",label:"۳ ماه • ۹۰ روز"},{value:"180",label:"۶ ماه • ۱۸۰ روز"}
    ]);
    noCooperationDelay.classList.add("crm-no-cooperation-delay","hidden");
    noCooperationDelay.disabled = true;
    cooperation.addEventListener("change",()=>{
      const inactive=cooperation.value==="unsuccessful";
      noCooperationDelay.disabled=!inactive;
      noCooperationDelay.classList.toggle("hidden",!inactive);
      if(inactive&&!noCooperationDelay.value) noCooperationDelay.value="30";
      if(inactive&&!followupDate.value){
        followupDate.value=tehranDateTimeAfterDays(Number(noCooperationDelay.value||30));
      }
    });
    noCooperationDelay.addEventListener("change",()=>{
      if(cooperation.value!=="unsuccessful")return;
      followupDate.value=tehranDateTimeAfterDays(Number(noCooperationDelay.value||30));
    });
    const followupDate = addField(reportBox, "تاریخ و ساعت پیگیری", "followup_" + i, "datetime-local");
    const followupDetails = addField(reportBox, "اقدام بعدی / جزئیات پیگیری", "followup_details_" + i, "textarea");
    rowBody.append(reportBox);
    const row = { index:i, card, toggle:rowToggle, body:rowBody, name, suggestions, profile, profileMeta, address, phone, consumption, supplier, needs, contactName, contactPhone, keyInsight, report, cafeGrade, cooperation, noCooperationDelay, followupDate, followupDetails, cafe:null, temporaryId:null, contact:null };
    rowStates.push(row);
    const setNew = () => {
      row.cafe = null; row.contact = null;
      if (!row.temporaryId) row.temporaryId = crypto.randomUUID();
      row.profileMeta.textContent = "مشتری جدید • شناسه موقت پیش‌نویس: " + row.temporaryId + " • شناسه دائمی پس از ثبت نهایی توسط پایگاه داده ساخته می‌شود.";
      for (const f of [address,phone,consumption,supplier,needs,contactName,contactPhone]) { f.value = ""; f.readOnly = false; }
      keyInsight.textContent = "نکته کلیدی از سوابق: سابقه‌ای در پایگاه داده برای این مشتری انتخاب نشده است.";
    };
    name.addEventListener("input", () => {
      row.cafe = null; row.contact = null; row.temporaryId = null;
      const q = name.value.trim().toLocaleLowerCase("fa");
      suggestions.replaceChildren();
      if (!q) { row.profileMeta.textContent = "هنوز مشتری انتخاب نشده است."; return; }
      const matches = cafes.filter(c => (c.name || "").toLocaleLowerCase("fa").includes(q) || (c.cafe_code || "").toLowerCase().includes(q)).slice(0,8);
      for (const c of matches) {
        const b = make("button", "crm-suggestion", c.name + " • " + (c.cafe_code || c.id));
        b.type = "button";
        b.addEventListener("click", () => {
          row.cafe = c;
          row.contact = primaryContact(c.id);
          row.temporaryId = null;
          name.value = c.name || "";
          suggestions.replaceChildren();
          profileMeta.textContent = "شناسه مشتری: " + (c.cafe_code || "کد نمایشی ثبت نشده") + " • UUID: " + c.id;
          address.value = c.address || ""; phone.value = c.phone || "";
          consumption.value = c.monthly_consumption_kg ?? ""; supplier.value = c.current_supplier || "";
          needs.value = c.needs_summary || "";
          contactName.value = row.contact?.full_name || ""; contactPhone.value = row.contact?.phone || "";
          for (const f of [address,phone,consumption,supplier,needs,contactName,contactPhone]) f.readOnly = true;
          const last = latestReport(c.id);
          keyInsight.textContent = "نکته کلیدی از آخرین گزارش نهایی: " + (last?.needs_snapshot || last?.report_text || c.notes || "در سوابق موجود نکته‌ای ثبت نشده است.");
        });
        suggestions.append(b);
      }
      if (matches.length) suggestions.append(make("small", "muted", "برای اتصال شناسه صحیح، یکی از نتایج را انتخاب کن."));
      else { setNew(); suggestions.append(make("small", "muted", "مشتری جدید؛ اطلاعات هویتی خالی است و باید دستی تکمیل شود.")); }
    });
    rowBody.append(make("div", "crm-row-footnote", "پروفایل موجود فقط خواندنی است؛ برای مشتری جدید فیلدهای هویتی را خودت تکمیل کن."));
    form.append(card);
  }
  const previewButton = make("button", "ghost", "پیش‌نمایش گزارش‌های تکمیل‌شده");
  previewButton.type = "submit";
  const formMessage = make("p", "message", "");
  const preview = make("section", "crm-review hidden");
  const previewText = make("pre", "", "");
  const confirm = make("button", "primary", "تأیید نهایی و ثبت گزارش‌ها");
  confirm.type = "button";
  confirm.disabled = true;
  preview.append(make("h4", "", "پیش‌نمایش نهایی"), previewText, confirm);
  form.append(previewButton, formMessage, preview);
  let pendingRows = [];
  form.addEventListener("submit", event => {
    event.preventDefault();
    const area = areaName.value.trim();
    if (!area) { formMessage.textContent = "ابتدا نام محدوده را وارد یا از پیشنهادها انتخاب کن."; areaName.focus(); return; }
    const active = rowStates.filter(r => r.name.value.trim() || r.report.value.trim());
    if (!active.length) { formMessage.textContent = "حداقل یک ردیف شامل نام مشتری و گزارش ویزیت لازم است."; return; }
    const incomplete = active.filter(r => !r.name.value.trim() || !r.report.value.trim() || !r.cooperation.value);
    if (incomplete.length) { formMessage.textContent = "ردیف‌های " + incomplete.map(r=>r.index+1).join("، ") + " ناقص‌اند؛ نام، گزارش و وضعیت همکاری را تکمیل کن."; return; }
    pendingRows = active.map(r => ({
      row:r,
      cafe_id:r.cafe?.id || null,
      cafe:{
        name:r.name.value.trim(), address:r.address.value.trim(), phone:r.phone.value.trim(),
        monthly_consumption_kg:r.consumption.value.trim(), current_supplier:r.supplier.value.trim(),
        needs_summary:r.needs.value.trim(), neighborhood:area, city:"تهران"
      },
      contact:!r.cafe && r.contactName.value.trim() ? {
        full_name:r.contactName.value.trim(), phone:r.contactPhone.value.trim(),
        role_title:"مدیر / مخاطب", contact_role:"manager", is_decision_maker:false
      } : null,
      contact_id:r.cafe ? r.contact?.id || null : null,
      visit:{
        visit_type:r.cafe ? "existing" : "new",
        report_text:r.report.value.trim(),
        cooperation_status:r.cooperation.value,
        cooperation_status_note:r.cooperation.value==="unsuccessful" ? "عدم همکاری؛ پیگیری مجدد پس از "+(r.noCooperationDelay.value||30)+" روز" : null,
        cafe_grade:r.cafeGrade.value||null,
        no_cooperation_followup_days:r.cooperation.value==="unsuccessful" ? Number(r.noCooperationDelay.value||30) : null,
        follow_up_at:r.followupDate.value ? tehranInputToIso(r.followupDate.value) : null
      },
      followup:r.followupDate.value ? {
        due_at:tehranInputToIso(r.followupDate.value),
        title:"پیگیری " + r.name.value.trim(),
        details:r.followupDetails.value.trim()
      } : null
    }));
    const boundaryText = "شمال: " + north.value + " | جنوب: " + south.value + " | شرق: " + east.value + " | غرب: " + west.value;
    previewText.textContent = "سازمان: " + (org?.name || orgId) + "\nمحدوده: " + area + "\n" + boundaryText +
      "\nتاریخ: " + today + "\nتعداد گزارش‌های آماده ثبت: " + pendingRows.length + "\n\n" +
      pendingRows.map((p,i)=>(i+1)+". "+p.cafe.name+" • "+(p.cafe_id ? "مشتری قبلی — "+p.cafe_id : "مشتری جدید — شناسه موقت "+p.row.temporaryId)+"\nسطح کافه: "+(p.visit.cafe_grade||"ثبت‌نشده")+" • وضعیت: "+p.visit.cooperation_status+(p.visit.cooperation_status_note?" • "+p.visit.cooperation_status_note:"")+"\n"+p.visit.report_text).join("\n\n");
    preview.classList.remove("hidden");
    confirm.disabled = !historySchemaReady;
    formMessage.textContent = historySchemaReady
      ? "این پیش‌نمایش فقط در همین فرم است؛ هنوز هیچ رکوردی ثبت نشده است."
      : "پیش‌نمایش آماده است؛ ثبت نهایی تا تکمیل ساختار ذخیره‌سازی و بازخوانی ستون‌های جدید از دیتابیس غیرفعال است.";
  });
  confirm.addEventListener("click", async () => {
    if (!pendingRows.length || confirm.disabled) return;
    confirm.disabled = true; previewButton.disabled = true;
    formMessage.textContent = "ثبت ردیف‌ها به‌ترتیب با نشست کاربر و RLS آغاز شد؛ با اولین خطا متوقف می‌شود.";
    let territoryId = territories.find(t => t.name === areaName.value.trim() && t.organization_id === orgId)?.id || null;
    let saved = 0;
    for (const p of pendingRows) {
      try {
        const payload = {
          action:"crm_commit", module_key:"taj.crm", confirm_final_write:true,
          organization_id:orgId, operation_id:crypto.randomUUID(),
          territory_id:territoryId,
          territory:territoryId ? {} : {
            name:areaName.value.trim(),
            north_boundary:north.value.trim(), south_boundary:south.value.trim(),
            east_boundary:east.value.trim(), west_boundary:west.value.trim()
          },
          cafe_id:p.cafe_id, cafe:p.cafe, contact_id:p.contact_id, contact:p.contact,
          update_profile:false, visit:p.visit, followup:p.followup,
          events:[{stage_key:"confirm",event_type:"crm_visit_committed",result_status:"succeeded",payload:{source:"crm_three_section_workspace",row:p.row.index+1}}]
        };
        const result = await api(payload);
        const ids = result.data || {};
        if (!ids.cafe_id || !ids.visit_report_id) throw new Error("شناسه کافه یا گزارش از API برنگشت.");
        territoryId = ids.territory_id || territoryId;
        const [cafeCheck, reportCheck] = await Promise.all([
          api({action:"read",module_key:"taj.crm",table:"cafes",filters:{id:ids.cafe_id},limit:1}),
          api({action:"read",module_key:"taj.crm",table:"visit_reports",filters:{id:ids.visit_report_id},limit:1})
        ]);
        if (!cafeCheck.rows?.length || !reportCheck.rows?.length) throw new Error("بازخوانی رکورد ثبت‌شده تأیید نشد.");
        saved++;
      } catch (error) {
        formMessage.textContent = "ثبت پس از " + saved + " ردیف متوقف شد. ردیف " + (p.row.index+1) + ": " + error.message + ". برای جلوگیری از ثبت تکراری، دوباره تأیید نکن؛ ابتدا گزارشات را بازخوانی کن.";
        showMessage("CRM: بخشی از ثبت‌ها موفق شد و ادامه به علت خطا متوقف شد؛ وضعیت با بازخوانی بررسی شود.");
        await openModule(module).catch(()=>{});
        return;
      }
    }
    formMessage.textContent = saved + " گزارش با موفقیت ثبت و هر کدام از همان شناسه‌ها دوباره از Supabase خوانده شدند.";
    pendingRows = [];
    await openModule(module);
    showMessage("CRM: ثبت نهایی و بازخوانی همه ردیف‌های تأییدشده موفق بود.");
  });
  section.append(listPanel);
  listPanel.append(form);
  content.append(section);
}


function createProductsWorkspace(content, module, results) {
  const productResult = results.find(item => item.table === "products")?.result;
  const priceResult = results.find(item => item.table === "product_price_versions")?.result;
  const products = Array.isArray(productResult?.rows) ? productResult.rows : [];
  const organizations = results.find(item => item.table === "organizations")?.result?.rows || [];
  const orgIds = [...new Set(organizations.map(row => row.id).filter(Boolean))];
  const section = make("section", "operational-workspace");
  section.dataset.entryTable="products";
  section.append(make("h3", "", "مدیریت محصولات — ثبت محصول جدید"));
  section.append(make("p", "message", "فرم فقط پیش‌نویس محلی می‌سازد. تا پیش‌نمایش و فشردن دکمه تأیید نهایی، هیچ داده‌ای در پایگاه ثبت نمی‌شود."));
  if (orgIds.length !== 1) {
    section.append(make("p", "empty-state", orgIds.length ? "چند سازمان در داده‌های قابل مشاهده وجود دارد؛ برای جلوگیری از ثبت در سازمان اشتباه، انتخاب سازمان باید جداگانه اضافه شود." : "شناسه سازمان از داده‌های قابل مشاهده قابل تعیین نیست؛ ثبت محصول غیرفعال است."));
    content.append(section);
    return;
  }
  const orgId = orgIds[0];
  const form = make("form", "operational-form");
  const fields = {};
  const addField = (key, label, type="text", options=null, required=false) => {
    const wrap = make("label", "form-field");
    wrap.append(make("span", "", label));
    let input;
    if (options) {
      input = make("select", "");
      input.append(new Option("انتخاب…", ""));
      options.forEach(([value,text]) => input.append(new Option(text,value)));
    } else {
      input = make(type === "textarea" ? "textarea" : "input", "");
      if (type !== "textarea") input.type = type;
    }
    input.name = key;
    input.required = required;
    if (type === "number") { input.step = "any"; input.min = "0"; }
    wrap.append(input);
    form.append(wrap);
    fields[key] = input;
  };
  addField("name","نام محصول","text",null,true);
  addField("group_code","گروه محصول",null,[["coffee","قهوه"],["powder","پودر"],["tea","چای"]],true);
  addField("product_type","نوع محصول",null,[["single_origin","تک‌خاستگاه"],["blend","ترکیبی"],["powder","پودر"],["tea","چای"]],true);
  addField("sku","کد محصول");
  addField("species","گونه",null,[["","بدون تعیین"],["arabica","عربیکا"],["robusta","روبوستا"]]);
  addField("origin_name","نام خاستگاه");
  addField("origin_country","کشور مبدأ");
  addField("arabica_percent","درصد عربیکا","number");
  addField("robusta_percent","درصد روبوستا","number");
  addField("grade","درجه",null,[["","بدون تعیین"],["A","A"],["B","B"],["AB","AB"]]);
  addField("default_unit","واحد پیش‌فرض",null,[["kg","کیلوگرم"],["g","گرم"],["unit","عدد"]],true);
  addField("description","توضیحات","textarea");
  const message = make("p","message","");
  const preview = make("pre","operational-preview hidden","");
  const previewButton = make("button","ghost","پیش‌نمایش محصول");
  previewButton.type = "submit";
  const confirmButton = make("button","primary","تأیید نهایی و ثبت محصول");
  confirmButton.type = "button";
  confirmButton.disabled = true;
  form.append(previewButton,message,preview,confirmButton);
  let pending = null;
  form.addEventListener("submit",event=>{
    event.preventDefault();
    const name=fields.name.value.trim(), group=fields.group_code.value, type=fields.product_type.value;
    if (!name || !group || !type) { message.textContent="نام، گروه و نوع محصول الزامی است."; return; }
    if ((group==="coffee" && !["single_origin","blend"].includes(type)) || (group==="powder" && type!=="powder") || (group==="tea" && type!=="tea")) {
      message.textContent="ترکیب گروه و نوع محصول معتبر نیست."; return;
    }
    const a=fields.arabica_percent.value===""?null:Number(fields.arabica_percent.value);
    const r=fields.robusta_percent.value===""?null:Number(fields.robusta_percent.value);
    if ((a===null)!==(r===null) || (a!==null && (a+r!==100 || a<0 || r<0))) {
      message.textContent="برای ترکیب قهوه، هر دو درصد باید وارد شوند و مجموع آن‌ها دقیقاً ۱۰۰ باشد."; return;
    }
    if (type==="blend" && a===null) { message.textContent="برای محصول ترکیبی، درصد عربیکا و روبوستا الزامی است."; return; }
    pending={
      organization_id:orgId,name,group_code:group,product_type:type,
      sku:fields.sku.value.trim()||null,species:fields.species.value||null,
      origin_name:fields.origin_name.value.trim()||null,origin_country:fields.origin_country.value.trim()||null,
      arabica_percent:a,robusta_percent:r,grade:fields.grade.value||null,
      default_unit:fields.default_unit.value,description:fields.description.value.trim()||null,
      is_active:true
    };
    preview.textContent=Object.entries(pending).filter(([k,v])=>v!==null && v!=="").map(([k,v])=>k+": "+v).join("\n");
    preview.classList.remove("hidden");
    confirmButton.disabled=false;
    message.textContent="پیش‌نمایش آماده است. هنوز هیچ تغییری در Supabase انجام نشده است.";
  });
  confirmButton.addEventListener("click",async()=>{
    if(!pending || confirmButton.disabled) return;
    confirmButton.disabled=true; previewButton.disabled=true;
    message.textContent="در حال ثبت با نشست احراز هویت‌شده و RLS…";
    try{
      const saved=await api({action:"write",module_key:module.module_key,table:"products",operation:"insert",record:pending,confirm_final_write:true});
      const id=saved.data?.id;
      if(!id) throw new Error("شناسه محصول از API دریافت نشد.");
      const check=await api({action:"read",module_key:module.module_key,table:"products",filters:{id},limit:1});
      if(!check.rows?.length) throw new Error("بازخوانی محصول ثبت‌شده تأیید نشد.");
      message.textContent="محصول ثبت و با همان شناسه از Supabase بازخوانی شد.";
      showMessage("محصول جدید ثبت و صحت آن بازخوانی شد.");
      await openModule(module);
    }catch(error){
      message.textContent="ثبت انجام نشد یا بازخوانی قابل تأیید نیست: "+error.message;
      confirmButton.disabled=false; previewButton.disabled=false;
    }
  });
  section.append(form);
  content.append(section);

  const priceRows=Array.isArray(priceResult?.rows)?priceResult.rows:[];
  const priceSection=make("section","operational-workspace");
  priceSection.dataset.entryTable="product_price_versions";
  priceSection.append(make("h3","","ثبت یا به‌روزرسانی نسخه قیمت محصول"));
  priceSection.append(make("p","message","هر تغییر قیمت به‌صورت نسخه جدید ثبت می‌شود؛ نسخه جاری قبلی به‌طور اتمیک بسته می‌شود و تاریخچه حذف یا بازنویسی نمی‌شود."));
  if(!products.length){
    priceSection.append(make("p","empty-state","برای ثبت قیمت ابتدا یک محصول ایجاد کن."));
  }else{
    const pf=make("form","operational-form"), pfv={};
    const pfield=(key,label,type="text",opts=null,required=false)=>{
      const w=make("label","form-field");w.append(make("span","",label));let el;
      if(opts){el=make("select","");el.append(new Option("انتخاب…",""));opts.forEach(([v,l])=>el.append(new Option(l,v)));}
      else if(type==="date"||type==="datetime-local"){el=createJalaliDateInput(type,type==="date"?tehranDateValue():new Date().toISOString());}
      else{el=make("input","");el.type=type;}
      el.name=key;el.required=required;if(type==="number"){el.min="0";el.step="any";}
      w.append(el);pf.append(w);pfv[key]=el;
    };
    pfield("product_id","محصول","text",products.map(x=>[x.id,x.name]),true);
    pfield("price_label","عنوان قیمت","text",null,true);
    pfield("unit","واحد","text",[["kg","کیلوگرم"],["g","گرم"],["unit","عدد"],["bag","بسته"]],true);
    pfield("currency","ارز","text",[["TOMAN","تومان"],["IRR","ریال"],["USD","دلار"],["EUR","یورو"]],true);
    pfield("price","قیمت","number",null,true);
    pfield("effective_from","شروع اعتبار","date",null,true);
    pfield("notes","توضیحات","text");
    const pm=make("p","message",""), pp=make("pre","operational-preview hidden","");
    const pr=make("button","ghost","پیش‌نمایش قیمت");pr.type="submit";
    const pc=make("button","primary","تأیید نهایی و ثبت قیمت");pc.type="button";pc.disabled=true;
    pf.append(pr,pm,pp,pc);let pricePending=null;
    pf.addEventListener("submit",e=>{
      e.preventDefault();
      const record={organization_id:orgId,product_id:pfv.product_id.value,price_label:pfv.price_label.value.trim(),unit:pfv.unit.value,currency:pfv.currency.value,price:Number(pfv.price.value),effective_from:parseJalaliDateInput(pfv.effective_from,"date"),is_current:true,notes:pfv.notes.value.trim()||null};
      if(!record.product_id||!record.price_label||!record.unit||!record.currency||!pfv.price.value||!record.effective_from||!Number.isFinite(record.price)||record.price<=0){pm.textContent="همه فیلدهای الزامی را با مقدار معتبر و قیمت مثبت تکمیل کن.";return;}
      const previous=priceRows.filter(x=>x.product_id===record.product_id&&x.price_label===record.price_label&&x.unit===record.unit&&(x.currency||"")===record.currency&&x.is_current);
      pricePending=record;
      const previousText=previous.length?previous.map(x=>"نسخه جاری قبلی: "+x.price+" "+(x.currency||"")+" • شروع اعتبار "+formatPersianDate(x.effective_from,false)).join("\n"):"نسخه جاری قبلی برای این ترکیب پیدا نشد.";
      pp.textContent=previousText+"\n\nنسخه جدید پیشنهادی:\n"+JSON.stringify({...record,effective_from:formatPersianDate(record.effective_from,false)},null,2)+"\n\nبا تأیید نهایی، نسخه قبلی بسته و نسخه جدید فعال می‌شود؛ هر دو در تاریخچه باقی می‌مانند.";
      pp.classList.remove("hidden");pc.disabled=false;pm.textContent="پیش‌نمایش آماده است؛ هنوز هیچ نسخه‌ای ثبت یا بسته نشده است.";
    });
    pc.addEventListener("click",async()=>{
      if(!pricePending)return;pc.disabled=true;pr.disabled=true;pm.textContent="در حال ثبت و بازخوانی قیمت…";
      try{
        const {data:priceId,error:priceError}=await supabase.rpc("alfa_dragon_commit_product_price_version",{
          p_organization_id:orgId,
          p_product_id:pricePending.product_id,
          p_price_label:pricePending.price_label,
          p_unit:pricePending.unit,
          p_currency:pricePending.currency,
          p_price:pricePending.price,
          p_effective_from:pricePending.effective_from,
          p_notes:pricePending.notes,
          p_confirm_final_write:true
        });
        if(priceError)throw priceError;
        const id=typeof priceId==="string"?priceId:priceId?.id;
        if(!id)throw new Error("شناسه نسخه قیمت از عملیات اتمیک برنگشت.");
        const check=await api({action:"read",module_key:module.module_key,table:"product_price_versions",filters:{id},limit:1});
        if(!check.rows?.length||check.rows[0].is_current!==true)throw new Error("بازخوانی نسخه قیمت جاری تأیید نشد.");
        pm.textContent="نسخه جدید ثبت شد، نسخه قبلی بسته شد و رکورد جدید با همان شناسه بازخوانی شد.";await openModule(module);
      }catch(err){pm.textContent="ثبت قیمت ناموفق بود: "+err.message;pc.disabled=false;pr.disabled=false;}
    });
    priceSection.append(pf);
  }
  content.append(priceSection);
}


function tehranParts(value=new Date()){
  const parts=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Tehran",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(value);
  return Object.fromEntries(parts.map(p=>[p.type,p.value]));
}
function tehranDateValue(){const p=tehranParts();return p.year+"-"+p.month+"-"+p.day;}
function tehranDateTimeValue(){const p=tehranParts();return p.year+"-"+p.month+"-"+p.day+"T"+p.hour+":"+p.minute;}
function tehranDateTimeFromIso(value){if(!value)return "";const p=tehranParts(new Date(value));return p.year+"-"+p.month+"-"+p.day+"T"+p.hour+":"+p.minute;}
function tehranInputToIso(value){return jalaliDateTimeInputToIso(value);}

const OPERATIONAL_FORMS = {
  products:{title:"ویرایش مشخصات محصول",fields:[
    ["name","نام محصول","text",true],["group_code","گروه محصول","select",true,[["coffee","قهوه"],["powder","پودر"],["tea","چای"]]],["product_type","نوع محصول","select",true,[["single_origin","تک‌خاستگاه"],["blend","ترکیبی"],["powder","پودر"],["tea","چای"]]],["sku","کد محصول","text"],["species","گونه","select",false,[["arabica","عربیکا"],["robusta","روبوستا"]]],["origin_name","خاستگاه","text"],["origin_country","کشور مبدأ","text"],["arabica_percent","درصد عربیکا","number"],["robusta_percent","درصد روبوستا","number"],["grade","درجه","select",false,[["A","A"],["B","B"],["AB","AB"]]],["default_unit","واحد","select",true,[["kg","کیلوگرم"],["g","گرم"],["unit","عدد"]]],["description","توضیحات","textarea"],["is_active","فعال","checkbox"]
  ]},
  alfa_accounts: {title:"پرونده سازمان",fields:[
    ["account_name","نام سازمان","text",true],["account_type","نوع سازمان","select",true,[["organization","سازمان"],["company","شرکت"],["contractor","پیمانکار"],["individual","شخص"]]],
    ["industry","صنعت","text"],["national_id","شناسه ملی","text"],["website","وب‌سایت","url"],["province","استان","text"],["city","شهر","text"],["address","نشانی","textarea"],["primary_contact_name","نام مخاطب اصلی","text"],["primary_contact_role","سمت مخاطب اصلی","text"],["primary_contact_phone","تلفن مخاطب اصلی","tel"],["primary_contact_email","ایمیل مخاطب اصلی","email"],
    ["contact_status","وضعیت ارتباط","select",true,[["uncontacted","تماس‌نگرفته"],["contacted","تماس‌گرفته"],["qualified","واجد شرایط"],["active","فعال"],["inactive","غیرفعال"]]],
    ["estimated_monthly_consumption_kg","مصرف ماهانه تخمینی (کیلوگرم)","number"],["estimated_monthly_spend","هزینه ماهانه تخمینی","number"],["priority_score","امتیاز اولویت","number"],["source_url","نشانی منبع","url"],["source_notes","یادداشت منبع","textarea"],["next_action_at","زمان اقدام بعدی","datetime-local"],["notes","یادداشت","textarea"]
  ]},
  alfa_opportunities:{title:"فرصت تجاری",fields:[
    ["account_id","سازمان مرتبط","relation",true,"alfa_accounts","account_name"],["title","عنوان فرصت","text",true],["opportunity_type","نوع فرصت","select",true,[["supply_contract","قرارداد تأمین"],["service","خدمات"],["partnership","مشارکت"],["other","سایر"]]],
    ["stage","مرحله","select",true,[["research","تحقیق"],["qualification","ارزیابی"],["proposal","پیشنهاد"],["negotiation","مذاکره"],["won","موفق"],["lost","ناموفق"]]],
    ["estimated_invoice_value","ارزش تخمینی","number"],["currency","واحد پول","select",true,[["TOMAN","تومان"],["IRR","ریال"],["USD","دلار"],["EUR","یورو"]]],["probability_percent","احتمال موفقیت (%)","number",true],
    ["expected_decision_date","تاریخ تصمیم مورد انتظار","date"],["source_url","نشانی منبع","url"],["source_reference","شناسه منبع","text"],["evidence_quality","کیفیت شواهد","select",true,[["unverified","تأییدنشده"],["partial","نسبی"],["verified","تأییدشده"]]],
    ["competitor_or_incumbent","رقیب یا تأمین‌کننده فعلی","text"],["next_step","گام بعدی","textarea"],["next_action_at","زمان اقدام بعدی","datetime-local"],["notes","یادداشت","textarea"]
  ]},
  alfa_followups:{title:"ثبت پیگیری",fields:[
    ["account_id","سازمان","relation",true,"alfa_accounts","account_name"],["opportunity_id","فرصت مرتبط","relation",false,"alfa_opportunities","title"],
    ["contact_name","نام مخاطب","text"],["contact_role","سمت مخاطب","text"],["channel","کانال ارتباط","select",true,[["call","تماس"],["email","ایمیل"],["meeting","جلسه"],["message","پیام"],["other","سایر"]]],
    ["interaction_at","زمان تعامل","datetime-local"],["outcome","نتیجه","textarea"],["objection","مانع یا اعتراض","textarea"],["commitment","تعهد طرف مقابل","textarea"],["next_action","اقدام بعدی","textarea"],["next_action_at","زمان اقدام بعدی","datetime-local"]
  ]},
  alfa_evidence:{title:"ثبت سند و شواهد",fields:[
    ["account_id","سازمان مرتبط","relation",true,"alfa_accounts","account_name"],["opportunity_id","فرصت مرتبط","relation",false,"alfa_opportunities","title"],
    ["evidence_type","نوع مدرک","select",true,[["purchase_record","سابقه خرید"],["public_source","منبع عمومی"],["quotation","استعلام قیمت"],["meeting_note","یادداشت جلسه"],["other","سایر"]]],
    ["title","عنوان مدرک","text",true],["source_url","نشانی منبع","url"],["document_reference","شناسه سند","text"],["evidence_date","تاریخ مدرک","date"],["observed_products","محصولات مشاهده‌شده","textarea"],["observed_supplier","تأمین‌کننده مشاهده‌شده","text"],["observed_quantity","مقدار","number"],["observed_value","ارزش","number"],["currency","واحد پول","text"],["verification_status","وضعیت راستی‌آزمایی","select",true,[["unverified","تأییدنشده"],["partial","نسبی"],["verified","تأییدشده"],["rejected","ردشده"]]],["evidence_summary","خلاصه شواهد","textarea"]
  ]},
  alfa_suppliers:{title:"پرونده تأمین‌کننده",fields:[
    ["supplier_name","نام تأمین‌کننده","text",true],["supplier_type","نوع تأمین‌کننده","select",true,[["manufacturer","تولیدکننده"],["distributor","توزیع‌کننده"],["service_provider","ارائه‌دهنده خدمات"],["other","سایر"]]],
    ["product_categories","دسته‌های محصول (با ویرگول جدا شود)","array",true],["province","استان","text"],["city","شهر","text"],["contact_name","نام مخاطب","text"],["contact_phone","تلفن","tel"],["website","وب‌سایت","url"],["capacity_notes","ظرفیت","textarea"],["verification_status","وضعیت بررسی","select",true,[["unverified","تأییدنشده"],["pending","در انتظار"],["verified","تأییدشده"],["rejected","ردشده"]]],["payment_terms","شرایط پرداخت","textarea"],["delivery_terms","شرایط تحویل","textarea"],["notes","یادداشت","textarea"]
  ]},
  alfa_supplier_quotes:{title:"ثبت استعلام تأمین",fields:[
    ["supplier_id","تأمین‌کننده","relation",true,"alfa_suppliers","supplier_name"],["opportunity_id","فرصت مرتبط","relation",false,"alfa_opportunities","title"],["product_or_service","محصول یا خدمت","text",true],["specification","مشخصات","textarea"],["unit","واحد","text",true],["unit_price","قیمت واحد","number",true],["currency","واحد پول","text"],["minimum_order_quantity","حداقل سفارش","number"],["lead_time_days","زمان تحویل (روز)","number"],["quote_valid_until","اعتبار تا","date"],["shipping_cost","هزینه حمل","number"],["payment_terms","شرایط پرداخت","textarea"],["source_reference","مرجع استعلام","text"],["quote_status","وضعیت","select",true,[["received","دریافت‌شده"],["reviewing","در بررسی"],["accepted","پذیرفته‌شده"],["rejected","ردشده"],["expired","منقضی"]]],["notes","یادداشت","textarea"]
  ]},
  alfa_requirements:{title:"ثبت نیازمندی",fields:[
    ["opportunity_id","فرصت مرتبط","relation",true,"alfa_opportunities","title"],["product_category","دسته محصول","text",true],["product_specification","مشخصات محصول","textarea"],["estimated_monthly_quantity","مقدار ماهانه","number"],["unit","واحد","text",true],["estimated_unit_price","قیمت واحد تخمینی","number"],["target_unit_price","قیمت هدف","number"],["delivery_frequency","تناوب تحویل","text"],["packaging_requirements","بسته‌بندی","textarea"],["quality_or_brand_requirements","کیفیت یا برند","textarea"],["certainty","قطعیت","select",true,[["estimated","تخمینی"],["confirmed","تأییدشده"],["unknown","نامشخص"]]],["notes","یادداشت","textarea"]
  ]},
  alfa_proposals:{title:"پیشنهاد تجاری",fields:[
    ["opportunity_id","فرصت مرتبط","relation",true,"alfa_opportunities","title"],["proposal_code","کد پیشنهاد","text"],["proposal_type","نوع پیشنهاد","select",true,[["commercial","تجاری"],["technical","فنی"],["combined","فنی و تجاری"]]],["total_value","ارزش کل","number"],["currency","واحد پول","text"],["gross_margin_percent","حاشیه سود (%)","number"],["validity_until","اعتبار تا","date"],["delivery_terms","شرایط تحویل","textarea"],["payment_terms","شرایط پرداخت","textarea"],["document_ref","مرجع سند","text"],["status","وضعیت","select",true,[["draft","پیش‌نویس"],["review","در بررسی"],["approved","تأییدشده"],["sent","ارسال‌شده"]]],["notes","یادداشت","textarea"]
  ]},
  growth_finance_entries:{title:"ثبت درآمد یا هزینه",fields:[
    ["entry_date","تاریخ","date",true],["entry_type","نوع تراکنش","select",true,[["income","درآمد"],["expense","هزینه"]]],["category","دسته‌بندی","text",true],["amount","مبلغ","number",true],["currency","واحد پول","select",true,[["TOMAN","تومان"],["IRR","ریال"],["USD","دلار"],["EUR","یورو"]]],["description","شرح","textarea"]
  ]},
  growth_goals:{title:"تعریف هدف",fields:[
    ["title","عنوان هدف","text",true],["area","حوزه هدف","select",true,[["finance","مالی"],["fitness","ورزش"],["health","سلامت"],["learning","یادگیری"],["career","شغلی"],["personal","شخصی"]]],["target_value","مقدار هدف","number"],["current_value","مقدار فعلی","number"],["unit","واحد","text"],["starts_on","تاریخ شروع","date",true],["target_date","تاریخ هدف","date"],["status","وضعیت","select",true,[["active","فعال"],["paused","متوقف"],["completed","تکمیل‌شده"]]],["notes","یادداشت","textarea"]
  ]},
  growth_habits:{title:"تعریف عادت",fields:[
    ["name","نام عادت","text",true],["category","دسته‌بندی","text"],["target_per_week","دفعات در هفته","number",true],["sort_order","ترتیب","number"],["starts_on","شروع","date",true],["ends_on","پایان","date"],["notes","یادداشت","textarea"]
  ]},
  growth_health_logs:{title:"ثبت وضعیت سلامت روزانه",fields:[
    ["log_date","تاریخ","date",true],["energy_score","امتیاز انرژی (۱ تا ۱۰)","number"],["sleep_hours","مدت خواب (ساعت)","number"],["water_ml","آب مصرفی (میلی‌لیتر)","number"],["morning_mobility_done","حرکات صبحگاهی انجام شد","checkbox"],["exercise_done","ورزش انجام شد","checkbox"],["notes","یادداشت","textarea"]
  ]},
  growth_workouts:{title:"ثبت جلسه تمرین",fields:[
    ["workout_date","تاریخ تمرین","date",true],["workout_type","نوع تمرین","text",true],["duration_minutes","مدت (دقیقه)","number"],["intensity","شدت","select",false,[["low","کم"],["moderate","متوسط"],["high","زیاد"]]],["exercises","تمرین‌ها (JSON آرایه‌ای)","json"],["result_text","نتیجه","textarea"],["notes","یادداشت","textarea"]
  ]},
  growth_learning_sessions:{title:"ثبت جلسه یادگیری",fields:[
    ["session_date","تاریخ","date",true],["skill","مهارت","text",true],["topic","موضوع","text"],["duration_minutes","مدت (دقیقه)","number"],["learning_method","روش یادگیری","text"],["outcome","نتیجه","textarea"],["next_step","گام بعدی","textarea"],["notes","یادداشت","textarea"]
  ]},
  growth_days:{title:"ثبت روز برنامه رشد",fields:[
    ["growth_date","تاریخ","date",true],["challenge_day","شماره روز","number"],["title","عنوان روز","text"],["reflection","بازنگری روزانه","textarea"],["daily_progress_percent","درصد پیشرفت","number"],["status","وضعیت","select",true,[["planned","برنامه‌ریزی‌شده"],["in_progress","در حال انجام"],["completed","تکمیل‌شده"]]]
  ]},
  growth_habit_logs:{title:"ثبت انجام عادت",fields:[
    ["habit_id","عادت","relation",true,"growth_habits","name"],["log_date","تاریخ","date",true],["status","وضعیت","select",true,[["done","انجام شد"],["skipped","انجام نشد"],["partial","نیمه‌کاره"]]],["notes","یادداشت","textarea"]
  ]},
  daily_tasks:{title:"افزودن وظیفه روزانه",fields:[
    ["task_date","تاریخ","date",true],["title","عنوان وظیفه","text",true],["description","شرح","textarea"],["category","دسته‌بندی","text"],["sort_order","ترتیب","number"]
  ]},
  alfa_contracts:{title:"ثبت قرارداد",fields:[
    ["opportunity_id","فرصت مرتبط","relation",true,"alfa_opportunities","title"],["contract_code","کد قرارداد","text"],["contract_title","عنوان قرارداد","text",true],["counterparty_reference","شناسه طرف قرارداد","text"],["status","وضعیت","select",true,[["draft","پیش‌نویس"],["review","در بررسی"],["signed","امضاشده"],["active","فعال"],["expired","منقضی"]]],["contract_value","ارزش قرارداد","number"],["currency","واحد پول","text"],["signed_at","تاریخ امضا","date"],["starts_at","شروع","date"],["ends_at","پایان","date"],["renewal_notice_days","مهلت اعلام تمدید (روز)","number"],["delivery_schedule","برنامه تحویل","textarea"],["payment_schedule","برنامه پرداخت","textarea"],["performance_guarantee","ضمانت اجرا","number"],["penalty_terms","شرایط جریمه","textarea"],["document_ref","مرجع سند","text"],["owner_notes","یادداشت","textarea"]
  ]},
  daily_missions:{title:"ایجاد مأموریت روزانه",fields:[
    ["mission_date","تاریخ مأموریت","date",true],["territory_id","محدوده","relation",false,"territories","name"],["territory_name_snapshot","نام محدوده","text"],["north_boundary","مرز شمالی","text"],["south_boundary","مرز جنوبی","text"],["east_boundary","مرز شرقی","text"],["west_boundary","مرز غربی","text"],["route_notes","یادداشت مسیر","textarea"],["status","وضعیت","select",true,[["planned","برنامه‌ریزی‌شده"],["in_progress","در حال اجرا"],["completed","تکمیل‌شده"],["cancelled","لغوشده"]]]
  ]},
  mission_stops:{title:"افزودن توقف به مأموریت",fields:[
    ["mission_id","مأموریت","relation",true,"daily_missions","mission_date"],["stop_number","شماره توقف (۱ تا ۲۰)","number",true],["cafe_id","مشتری","relation",false,"cafes","name"],["stop_type","نوع مشتری","select",true,[["new","جدید"],["existing","قبلی"]]],["status","وضعیت توقف","select",true,[["pending","در انتظار"],["visited","ویزیت شد"],["skipped","رد شد"]]],["notes","یادداشت","textarea"]
  ]},
  customer_followups:{title:"زمان‌بندی پیگیری مشتری",fields:[
    ["cafe_id","مشتری","relation",false,"cafes","name"],["visit_report_id","گزارش ویزیت مرتبط","relation",false,"visit_reports","cafe_name_snapshot"],["due_at","زمان پیگیری","datetime-local",true],["title","عنوان پیگیری","text",true],["details","جزئیات","textarea"],["status","وضعیت","select",true,[["open","باز"],["completed","تکمیل‌شده"],["cancelled","لغوشده"]]]
  ]},
  growth_actions:{title:"افزودن اقدام به روز رشد",fields:[
    ["growth_day_id","روز برنامه","relation",true,"growth_days","growth_date"],["title","عنوان اقدام","text",true],["details","جزئیات","textarea"],["sort_order","ترتیب","number"],["scheduled_at","زمان‌بندی","datetime-local"]
  ]},
  invoices:{title:"ایجاد پیش‌نویس فاکتور",fields:[
    ["invoice_number","شماره فاکتور","number",true],["cafe_id","مشتری","relation",false,"cafes","name"],["customer_name_snapshot","نام مشتری","text",true],["manager_name_snapshot","نام مدیر","text"],["phone_snapshot","تلفن","tel"],["issue_date","تاریخ صدور","date",true],["delivery_date","تاریخ تحویل","date",true],["status","وضعیت","select",true,[["draft","پیش‌نویس"]]],["currency","واحد پول","text"],["discount","تخفیف","number"],["tax","مالیات","number"],["notes","یادداشت","textarea"]
  ]},
  operational_missions:{title:"ثبت مأموریت مرکزی",fields:[
    ["title","عنوان مأموریت","text",true],["description","شرح مأموریت","textarea"],
    ["allocated_minutes","مدت تخصیص‌یافته (دقیقه)","number",true],
    ["required_items","موارد موردنیاز","textarea"],["expected_achievements","خروجی مورد انتظار","textarea"],
    ["status","وضعیت اولیه","select",true,[["planned","برنامه‌ریزی‌شده"],["in_progress","در حال اجرا"]]],
    ["planned_start_at","زمان برنامه‌ریزی‌شده شروع","datetime-local"],["started_at","زمان واقعی شروع","datetime-local"],["deadline_at","مهلت پایان","datetime-local",true]
  ]},
  invoice_items:{title:"افزودن ردیف به فاکتور",fields:[
    ["invoice_id","فاکتور","relation",true,"invoices","invoice_number"],["product_id","محصول","relation",false,"products","name"],["product_name_snapshot","نام محصول","text",true],["quantity","مقدار","number",true],["unit","واحد","text",true],["unit_price","قیمت واحد","number",true],["sort_order","ترتیب","number"]
  ]}
};


function renderAlfaAccountsWorkspace(content,module,workflow,results){
  const tables=Object.fromEntries(results.map(x=>[x.table,x.result.rows||[]]));
  const accounts=tables.alfa_accounts||[];
  const contacts=tables.alfa_account_contacts||tables.alfa_contacts||tables.account_contacts||[];
  const followups=tables.operation_events||[];
  const section=make("section","alfa-accounts-workspace");
  const head=make("div","alfa-accounts-head");
  const copy=make("div","");
  copy.append(make("span","alfa-kicker","ALFA • ACCOUNTS"),make("h3","","مدیریت حساب‌ها و ارتباطات تجاری"),make("p","muted","پرونده‌های زنده از منابع مجاز؛ انتخاب هر حساب، پنجرهٔ شناور جزئیات را باز می‌کند."));
  const count=make("span","alfa-count",new Intl.NumberFormat("fa-IR").format(accounts.length)+" حساب");
  head.append(copy,count);section.append(head);
  const controls=make("div","alfa-account-controls");
  const search=make("input","");search.type="search";search.placeholder="جست‌وجوی نام، صنعت، شهر یا مسئول ارتباط…";search.setAttribute("aria-label","جست‌وجوی حساب‌ها");
  const status=make("select","");status.append(new Option("همه وضعیت‌ها",""));
  [["uncontacted","تماس‌نگرفته"],["contacted","تماس‌گرفته"],["qualified","واجد شرایط"],["active","فعال"],["inactive","غیرفعال"]].forEach(([v,l])=>status.append(new Option(l,v)));
  controls.append(search,status);section.append(controls);
  const grid=make("div","alfa-account-grid");
  const initials=name=>String(name||"؟").trim().split(/\s+/).slice(0,2).map(x=>x[0]||"").join("").toLocaleUpperCase("fa");
  const labelStatus=value=>({uncontacted:"تماس‌نگرفته",contacted:"تماس‌گرفته",qualified:"واجد شرایط",active:"فعال",inactive:"غیرفعال"})[value]||value||"وضعیت نامشخص";
  const safe=(obj,keys)=>{for(const key of keys){if(obj?.[key]!==undefined&&obj[key]!==null&&String(obj[key]).trim())return String(obj[key]);}return "—";};
  const openProfile=(account,trigger)=>{
    let overlay=document.querySelector(".alfa-profile-overlay");
    if(!overlay){overlay=make("div","alfa-profile-overlay");overlay.addEventListener("click",e=>{if(e.target===overlay)closeProfile();});document.body.append(overlay);}
    overlay.replaceChildren();
    const dialog=make("section","alfa-profile-dialog");dialog.setAttribute("role","dialog");dialog.setAttribute("aria-modal","true");dialog.setAttribute("aria-labelledby","alfa-profile-title");dialog.tabIndex=-1;
    const close=make("button","alfa-profile-close","×");close.type="button";close.setAttribute("aria-label","بستن پنجره");close.addEventListener("click",closeProfile);
    const hero=make("div","alfa-profile-hero");
    const avatar=make("div","alfa-profile-avatar",initials(account.account_name));avatar.setAttribute("aria-hidden","true");
    const identity=make("div","alfa-profile-identity");
    const profileTitle=make("h3","",""+safe(account,["account_name"]));profileTitle.id="alfa-profile-title";
    identity.append(make("span","alfa-kicker","ACCOUNT PROFILE"),profileTitle,make("p","",safe(account,["industry","account_type"])));
    hero.append(avatar,identity,close);dialog.append(hero);
    const facts=make("div","alfa-profile-facts");
    [["وضعیت ارتباط",labelStatus(account.contact_status)],["مخاطب اصلی",safe(account,["primary_contact_name"])],["سمت مخاطب",safe(account,["primary_contact_role"])],["تلفن مخاطب",safe(account,["primary_contact_phone"])],["ایمیل مخاطب",safe(account,["primary_contact_email"])],["شهر / استان",[account.city,account.province].filter(Boolean).join("، ")||"—"],["وب‌سایت",safe(account,["website"])],["شناسه ملی",safe(account,["national_id"])],["مصرف ماهانه تخمینی",account.estimated_monthly_consumption_kg!=null?String(account.estimated_monthly_consumption_kg)+" کیلوگرم":"—"],["اقدام بعدی",formatPersianDate(account.next_action_at)],["نشانی",safe(account,["address"])],["یادداشت",safe(account,["notes"]) ]].forEach(([k,v])=>{const item=make("div","alfa-profile-fact");item.append(make("small","",k),make("span","",v));facts.append(item);});
    dialog.append(facts);
    const linked=contacts.filter(c=>c.account_id===account.id);
    const contactBlock=make("section","alfa-profile-section");contactBlock.append(make("h4","","اشخاص و مخاطبان مرتبط"));
    if(linked.length){linked.forEach(c=>{const row=make("div","alfa-related-row");row.append(make("b","",safe(c,["full_name","contact_name","name"])),make("span","",safe(c,["role","job_title","position"])),make("span","",safe(c,["phone","email"])));contactBlock.append(row);});}
    else contactBlock.append(make("p","empty-state","مخاطب مرتبطی در منابع بارگذاری‌شده وجود ندارد."));
    dialog.append(contactBlock);
    const history=make("section","alfa-profile-section");history.append(make("h4","","تاریخچه تعاملات"));
    const related=followups.filter(f=>f.entity_table==="alfa_accounts"&&f.entity_id===account.id).sort((a,b)=>String(b.occurred_at||"").localeCompare(String(a.occurred_at||"")));
    if(related.length){related.forEach((f,i)=>{const details=make("details","alfa-history-item");const summary=make("summary","",formatPersianDate(f.occurred_at)+" • "+safe(f,["event_type","stage_key"]));details.append(summary,make("p","",typeof f.payload==="object"?JSON.stringify(formatNestedDateValues(f.payload)):safe(f,["payload"])),make("p","muted","وضعیت: "+safe(f,["result_status"])));history.append(details);});}
    else history.append(make("p","empty-state","تعامل ثبت‌شده‌ای برای این حساب در منابع بارگذاری‌شده وجود ندارد."));
    dialog.append(history);
    const footer=make("div","alfa-profile-footer");
    footer.append(make("span","", "آخرین اقدام: "+formatPersianDate(account.next_action_at)));
    const edit=make("button","ghost","ویرایش پرونده");edit.type="button";
    edit.addEventListener("click",()=>{
      closeProfile();
      const tableCard=content.querySelector('.data-table-card[data-table-name="alfa_accounts"]');
      const rowIndex=accounts.findIndex(item=>String(item.id)===String(account.id));
      const editButton=tableCard&&rowIndex>=0?[...tableCard.querySelectorAll("button")].find(button=>button.textContent==="ویرایش ردیف "+(rowIndex+1)):null;
      if(editButton)editButton.click();
      else showMessage("ویرایش این حساب در فهرست ۲۰ ردیف قابل‌ویرایش نیست؛ رکورد در فهرست زنده باقی می‌ماند و هیچ ردیف دیگری انتخاب نشد.");
    });
    footer.append(edit);dialog.append(footer);overlay.append(dialog);
    document.body.classList.add("alfa-modal-open");
    const onKey=e=>{if(e.key==="Escape")closeProfile();};
    overlay._keyHandler=onKey;document.addEventListener("keydown",onKey);
    overlay._returnFocus=trigger;dialog.focus();
  };
  function closeProfile(){const overlay=document.querySelector(".alfa-profile-overlay");if(!overlay)return;document.removeEventListener("keydown",overlay._keyHandler);overlay.remove();document.body.classList.remove("alfa-modal-open");overlay._returnFocus?.focus?.();}
  function renderCards(){
    grid.replaceChildren();
    const q=search.value.trim().toLocaleLowerCase("fa");
    const filtered=accounts.filter(a=>{
      const hay=[a.account_name,a.industry,a.city,a.province,a.contact_status,a.primary_contact_name,a.primary_contact_role,a.primary_contact_phone,a.primary_contact_email,a.notes].filter(Boolean).join(" ").toLocaleLowerCase("fa");
      return (!q||hay.includes(q))&&(!status.value||a.contact_status===status.value);
    });
    filtered.forEach(account=>{
      const card=make("button","alfa-account-card");card.type="button";card.dataset.accountId=String(account.id);
      const avatar=make("span","alfa-account-avatar",initials(account.account_name));
      const body=make("span","alfa-account-card-body");
      body.append(make("strong","",safe(account,["account_name"])),make("span","",safe(account,["industry","account_type"])),make("small","",safe(account,["city","province"])));
      const badge=make("span","alfa-account-status",labelStatus(account.contact_status));
      card.append(avatar,body,badge);card.addEventListener("click",()=>openProfile(account,card));grid.append(card);
    });
    if(!filtered.length)grid.append(make("p","empty-state","حسابی با این فیلتر پیدا نشد."));
    count.textContent=new Intl.NumberFormat("fa-IR").format(filtered.length)+" از "+new Intl.NumberFormat("fa-IR").format(accounts.length)+" حساب";
  }
  search.addEventListener("input",renderCards);status.addEventListener("change",renderCards);
  section.append(grid);
  if(!accounts.length)section.append(make("p","empty-state","در داده‌های قابل‌دسترسی، حسابی برای نمایش وجود ندارد. این وضعیت به معنی خطای دسترسی نیست؛ وضعیت هر جدول در بخش منابع مشخص شده است."));
  content.append(section);renderCards();
}

function createOperationalWorkspace(content,module,workflow,results){
  const contract=workflow.workflow?.operational_contract||{};
  const table=contract.entry_table;
  const config=OPERATIONAL_FORMS[table];
  if(!config) return false;
  const rows=Object.fromEntries(results.map(x=>[x.table,x.result.rows||[]]));
  const orgs=rows.organizations||[];
  const section=make("section","operational-workspace");
  section.dataset.entryTable=table;
  section.append(make("h3","",config.title));
  section.append(make("p","message","پیش‌نویس محلی → پیش‌نمایش کامل → تأیید نهایی. هیچ داده‌ای پیش از تأیید ذخیره نمی‌شود."));
  if(table==="alfa_accounts")section.append(make("p","alfa-module-note","اطلاعات مخاطب اصلی در همان پرونده حساب ذخیره می‌شود؛ ثبت همچنان تابع پیش‌نمایش، تأیید نهایی و RLS سازمان است."));
  if(!orgs.length){
    section.append(make("p","empty-state","سازمان فعال از نشست احراز هویت‌شده و RLS قابل دریافت نیست؛ فرم در حالت فقط‌خواندنی باقی ماند."));
    content.append(section); return true;
  }
  const form=make("form","operational-form"), fields={};
  const add=(spec)=>{
    const [key,label,type="text",required=false,opts,display]=spec;
    const wrap=make("label","form-field");wrap.append(make("span","",label));
    let input;
    if(type==="select"||type==="relation"){
      input=make("select","");input.append(new Option("انتخاب…",""));
      let choices=type==="select"?(opts||[]):(rows[opts]||[]).map(r=>[r.id,r[display]||r.name||r.title||r.id]);
      choices.forEach(([v,l])=>input.append(new Option(l,v)));
    }else if(type==="textarea"||type==="json"){input=make("textarea","");input.rows=type==="json"?4:2;}
    else if(type==="date"||type==="datetime-local"){
      const initial=type==="date"?tehranDateValue():new Date().toISOString();
      input=createJalaliDateInput(type,initial);
    }else{input=make("input","");input.type=type==="array"?"text":type;}
    input.name=key;input.required=!!required;
    if(type==="number"){input.step="any";input.min="0";}
    if(type==="checkbox") input.checked=false;
    if(type==="json") input.value="[]";
    wrap.append(input);form.append(wrap);fields[key]={input,type};
  };
  config.fields.forEach(add);
  const orgSelect=make("label","form-field");orgSelect.append(make("span","","سازمان مجاز از نشست کاربر"));
  const orgInput=make("select","");orgInput.append(new Option("انتخاب سازمان مجاز…",""));
  orgs.forEach(o=>orgInput.append(new Option(o.name||o.slug,o.id)));
  if(orgs.length===1) orgInput.value=orgs[0].id;
  if(module.module_key.startsWith("alfa.") && orgs.length===1){
    orgSelect.append(make("span","organization-context-value",orgs[0].name||orgs[0].slug||"سازمان فعال نشست"));
    orgInput.disabled=true;
  }else{
    orgSelect.append(orgInput);
    if(orgs.length>1) orgSelect.append(make("small","muted","فقط سازمان‌هایی که نشست احراز‌شده و RLS مجاز کرده‌اند در این فهرست دیده می‌شوند."));
  }
  form.append(orgSelect);
  const message=make("p","message","");const preview=make("pre","operational-preview hidden","");
  const review=make("button","ghost","پیش‌نمایش");review.type="submit";
  const confirm=make("button","primary","تأیید نهایی و ثبت");confirm.type="button";confirm.disabled=true;
  form.append(review,message,preview,confirm);
  let pending=null;
  form.addEventListener("submit",e=>{
    e.preventDefault();
    const organization_id=orgs.length===1?orgs[0].id:orgInput.value;
    if(!organization_id){message.textContent="هیچ سازمان مجاز انتخاب نشده است؛ ثبت متوقف شد.";return;}
    const record={organization_id};
    try{
      for(const [key,meta] of Object.entries(fields)){
        const {input,type}=meta;let v;
        if(type==="checkbox") v=input.checked;
        else v=input.value.trim();
        if(v==="" ){if(input.required){message.textContent="فیلد الزامی تکمیل نشده: "+key;return;}continue;}
        if(type==="number"){v=Number(v);if(!Number.isFinite(v)||v<0){message.textContent="مقدار عددی نامعتبر است: "+key;return;}}
        if(type==="array") v=v.split(",").map(x=>x.trim()).filter(Boolean);
        if(type==="json"){v=JSON.parse(v);if(!Array.isArray(v)&&typeof v!=="object")throw new Error("ساختار JSON نامعتبر است.");}
        if(type==="date"||type==="datetime-local") v=parseJalaliDateInput(input,type);
        record[key]=v;
      }
    }catch(err){message.textContent="خطا در اعتبارسنجی: "+err.message;return;}
    if(table==="growth_health_logs" && record.energy_score!==undefined && (record.energy_score<1||record.energy_score>10)){message.textContent="امتیاز انرژی باید بین ۱ تا ۱۰ باشد.";return;}
    if(table==="alfa_opportunities" && record.probability_percent!==undefined && record.probability_percent>100){message.textContent="احتمال موفقیت حداکثر ۱۰۰ است.";return;}
    if(table==="mission_stops" && (!Number.isInteger(record.stop_number)||record.stop_number<1||record.stop_number>20)){message.textContent="شماره توقف باید عدد صحیح بین ۱ تا ۲۰ باشد.";return;}
    if(table==="invoice_items" && record.quantity<=0){message.textContent="مقدار ردیف فاکتور باید بیشتر از صفر باشد.";return;}
    if(table==="invoices" && (!Number.isInteger(record.invoice_number)||record.invoice_number<=0)){message.textContent="شماره فاکتور باید عدد صحیح مثبت باشد.";return;}
    if(table==="operational_missions"){
      record.source_module=String(module.module_key||"").split(".")[0];
      record.source_submodule=module.module_key;
      if(!["taj","alfa","growth"].includes(record.source_module)){message.textContent="این ماژول مجاز به ایجاد مأموریت نیست.";return;}
      if(!Number.isInteger(record.allocated_minutes)||record.allocated_minutes<=0){message.textContent="مدت تخصیص‌یافته باید عدد صحیح مثبت باشد.";return;}
      if(!record.deadline_at){message.textContent="مهلت پایان مأموریت الزامی است.";return;}
    }
    if(table==="growth_days" && record.daily_progress_percent!==undefined && record.daily_progress_percent>100){message.textContent="درصد پیشرفت حداکثر ۱۰۰ است.";return;}
    if(table==="alfa_suppliers" && (!Array.isArray(record.product_categories)||!record.product_categories.length)){message.textContent="حداقل یک دسته محصول وارد کن.";return;}
    if(table==="alfa_opportunities" && record.probability_percent!==undefined && record.probability_percent>100){message.textContent="احتمال موفقیت حداکثر ۱۰۰ است.";return;}
    pending=record;
    preview.textContent=JSON.stringify(formatRecordPreview(record,fields),null,2);
    preview.classList.remove("hidden");confirm.disabled=false;
    message.textContent="پیش‌نمایش آماده است؛ هنوز چیزی ذخیره نشده است.";
  });
  confirm.addEventListener("click",async()=>{
    if(!pending)return;
    confirm.disabled=true;review.disabled=true;message.textContent="در حال ثبت و بازخوانی…";
    try{
      const saved=await api({action:"write",module_key:module.module_key,table,operation:"insert",record:pending,confirm_final_write:true});
      const id=saved.data?.id;if(!id)throw new Error("شناسه رکورد برنگشت.");
      const check=await api({action:"read",module_key:module.module_key,table,filters:{id},limit:1});
      if(!check.rows?.length)throw new Error("بازخوانی رکورد ثبت‌شده تأیید نشد.");
      message.textContent="ثبت و بازخوانی رکورد با موفقیت تأیید شد.";
      showMessage("ثبت در "+table+" موفق بود.");
      await openModule(module);
    }catch(err){message.textContent="ثبت یا تأیید بازخوانی ناموفق بود: "+err.message;confirm.disabled=false;review.disabled=false;}
  });
  section.append(form);content.append(section);return true;
}


let learningPreviewTimer=null;
function jalaliLearningDate(value){
  if(!value) return "—";
  const d=new Date(value+"T12:00:00+03:30");
  return Number.isNaN(d.getTime())?"—":new Intl.DateTimeFormat("fa-IR-u-ca-persian",{year:"numeric",month:"long",day:"numeric",timeZone:"Asia/Tehran"}).format(d);
}
function learningStepRow(list){
  const row=make("div","learning-step-editor");
  const title=make("input",""); title.placeholder="عنوان مرحله"; title.maxLength=180; title.required=true;
  const criteria=make("input",""); criteria.placeholder="معیار پذیرش / خروجی قابل بررسی"; criteria.maxLength=1000; criteria.required=true;
  const remove=make("button","learning-step-remove","×"); remove.type="button"; remove.setAttribute("aria-label","حذف مرحله");
  remove.addEventListener("click",()=>{if(list.children.length>1)row.remove();else{title.value="";criteria.value="";}});
  row.append(title,criteria,remove); list.append(row);
}
function renderGrowthLearningWorkspace(content,module,results){
  const section=make("section","learning-command-center");
  const hero=make("div","learning-hero");
  hero.append(make("div","learning-eyebrow","GROWTH / LEARNING SYSTEM"),make("h2","","مرکز فرمان یادگیری و توسعه مهارت"),make("p","","هر مهارت به مأموریت زمان‌دار و مرحله‌به‌مرحله تبدیل می‌شود. پیشرفت فقط با تأیید خروجی واقعی هر مرحله افزایش می‌یابد."));
  section.append(hero);
  const goals=results.find(x=>x.table==="growth_goals")?.result.rows||[];
  const sessions=results.find(x=>x.table==="growth_learning_sessions")?.result.rows||[];
  const missions=results.find(x=>x.table==="growth_learning_mission_progress")?.result.rows||[];
  const steps=results.find(x=>x.table==="growth_learning_mission_steps")?.result.rows||[];
  const orgRows=results.find(x=>x.table==="organizations")?.result.rows||[];
  const stats=make("div","learning-stat-grid");
  const activeCount=missions.filter(x=>x.status==="active").length;
  const acceptedCount=steps.filter(x=>x.status==="accepted").length;
  [[goals.length,"هدف ثبت‌شده","سوابق واقعی"],[sessions.length,"جلسه یادگیری","سوابق واقعی"],[activeCount,"مأموریت فعال",acceptedCount+" مرحله تأییدشده"]].forEach(x=>{
    const c=make("article","learning-stat-card");c.append(make("span","learning-stat-value",String(x[0])),make("b","",x[1]),make("small","",x[2]));stats.append(c);
  });
  section.append(stats);

  const active=make("section","learning-missions-section");
  active.append(make("div","learning-section-head","مأموریت‌های مهارتی و وضعیت اجرا"));
  if(!missions.length){
    const empty=make("div","learning-empty-state");
    empty.append(make("div","learning-empty-moon"),make("h3","","هنوز مأموریت مهارتی ثبت نشده است"),make("p","","در این فهرست فقط مأموریت‌های واقعی پایگاه داده نمایش داده می‌شوند."));
    active.append(empty);
  } else {
    missions.sort((a,b)=>String(a.deadline_on||"").localeCompare(String(b.deadline_on||"")));
    missions.forEach(mission=>{
      const card=make("article","learning-mission-card");
      const head=make("div","learning-mission-card-head");
      const titleBox=make("div","");titleBox.append(make("h3","",mission.title||"مأموریت بدون عنوان"),make("p","learning-muted",(mission.skill||"مهارت نامشخص")+" • "+(mission.status==="completed"?"تکمیل‌شده":mission.status==="paused"?"متوقف":mission.status==="abandoned"?"رهاشده":"در حال اجرا")));
      const progress=Number(mission.progress_percent||0);
      const orb=make("div","learning-orb learning-progress-orb");orb.style.setProperty("--progress",progress+"%");
      orb.append(make("span","learning-orb-value",new Intl.NumberFormat("fa-IR",{maximumFractionDigits:0}).format(progress)+"٪"),make("small","","پیشرفت تأییدشده"));
      head.append(titleBox,orb);card.append(head);
      const meta=make("div","learning-mission-meta");
      meta.append(make("span","","شروع: "+jalaliLearningDate(String(mission.starts_on||"").slice(0,10))),make("span","","پایان: "+jalaliLearningDate(String(mission.deadline_on||"").slice(0,10))),make("span","","مدت: "+mission.duration_days+" روز"));
      card.append(meta);
      const timer=make("div","learning-live-deadline");
      timer.append(make("span","","زمان باقی‌مانده"),make("strong","learning-countdown","—"));
      timer.querySelector("strong").dataset.deadline=mission.deadline_on||"";
      card.append(timer);
      card.append(make("p","learning-mission-result",mission.expected_result||""));
      const missionSteps=steps.filter(x=>x.mission_id===mission.id).sort((a,b)=>a.step_order-b.step_order);
      const stepList=make("div","learning-mission-step-list");
      missionSteps.forEach(step=>{
        const row=make("article","learning-mission-step");
        const statusLabels={pending:"در انتظار شروع",in_progress:"در حال اجرا",submitted:"ارسال‌شده برای بررسی",accepted:"تأییدشده",rejected:"ردشده"};
        const info=make("div","learning-step-info");
        info.append(make("b","","مرحله "+step.step_order+" — "+step.title),make("small","",statusLabels[step.status]||step.status),make("p","",step.acceptance_criteria||""));
        if(step.status==="rejected"&&step.rejection_reason) info.append(make("p","learning-rejection-reason","علت رد: "+step.rejection_reason));
        row.append(info);
        const actions=make("div","learning-step-actions");
        const run=async(action,rejectionReason)=>{
          const promptText=action==="start"?"شروع این مرحله را ثبت کنم؟":action==="submit"?"این مرحله برای بررسی ارسال شود؟":action==="accept"?"خروجی این مرحله تأیید شود؟":"مرحله با علت رد وارد چرخه اصلاح شود؟";
          if(!window.confirm(promptText))return;
          try{
            await api({action:"growth_learning_step_action",module_key:"growth.learning",confirm_final_write:true,step_id:step.id,step_action:action,rejection_reason:rejectionReason||null});
            await openModule(module);
            showMessage("وضعیت مرحله با موفقیت به‌روزرسانی شد.");
          }catch(error){showMessage("ثبت وضعیت مرحله ناموفق بود: "+error.message);}
        };
        if(step.status==="pending"||step.status==="rejected"){
          const b=make("button","learning-step-action","شروع مرحله");b.type="button";b.addEventListener("click",()=>run("start"));actions.append(b);
        } else if(step.status==="in_progress"){
          const b=make("button","learning-step-action","ارسال برای بررسی");b.type="button";b.addEventListener("click",()=>run("submit"));actions.append(b);
        } else if(step.status==="submitted"){
          const accept=make("button","learning-step-action is-approve","تأیید مرحله");accept.type="button";accept.addEventListener("click",()=>run("accept"));actions.append(accept);
          const reason=make("textarea","learning-rejection-input");reason.rows=2;reason.placeholder="در صورت رد، علت دقیق را بنویس…";
          const reject=make("button","learning-step-action is-reject","رد و درخواست اصلاح");reject.type="button";reject.addEventListener("click",()=>{if(reason.value.trim().length<3){showMessage("برای رد مرحله، علت حداقل سه نویسه‌ای لازم است.");reason.focus();return;}run("reject",reason.value.trim());});
          actions.append(reason,reject);
        }
        row.append(actions);stepList.append(row);
      });
      card.append(make("h4","","چک‌لیست اجرا و تأیید"),stepList);
      active.append(card);
    });
  }
  section.append(active);

  const builder=make("section","learning-builder");
  builder.dataset.entryTable="growth_learning_missions";
  builder.append(make("div","learning-section-head","طراحی مأموریت یادگیری جدید"),make("p","learning-muted","پیش‌نمایش محلی است؛ ذخیره فقط با تأیید صریح انجام می‌شود. معیار پذیرش هر مرحله باید قابل مشاهده و سنجش باشد."));
  const form=make("form","learning-mission-form");
  const addField=(label,type,required=false)=>{
    const w=make("label","learning-field");w.append(make("span","",label));
    const i=make("input","");i.type=type;i.required=required;w.append(i);form.append(w);return i;
  };
  const title=addField("موضوع / عنوان مأموریت","text",true);
  const skill=addField("مهارت مورد توسعه","text",true);
  const currentLevel=addField("سطح فعلی یا نقطه شروع","text");
  const orgWrap=make("label","learning-field learning-field-wide");orgWrap.append(make("span","","سازمان / فضای کاری"));
  const orgSelect=make("select","");orgSelect.required=true;
  orgRows.forEach(org=>{const option=make("option","",org.name||org.title||org.id);option.value=org.id;orgSelect.append(option);});
  if(!orgRows.length){const option=make("option","","سازمان قابل‌دسترسی پیدا نشد");option.value="";orgSelect.append(option);}
  orgWrap.append(orgSelect);form.append(orgWrap);
  const expectedWrap=make("label","learning-field learning-field-wide");expectedWrap.append(make("span","","نتیجه مورد انتظار"));
  const expected=make("textarea","");expected.rows=3;expected.required=true;expected.placeholder="نتیجه قابل سنجش و خروجی نهایی مورد انتظار";expectedWrap.append(expected);form.append(expectedWrap);
  const dates=make("div","learning-date-grid");
  const sw=make("label","learning-field");sw.append(make("span","","تاریخ شروع (شمسی)"));const start=make("input","");start.type="text";start.inputMode="numeric";start.placeholder="۱۴۰۵/۰۹/۲۸";start.autocomplete="off";start.required=true;start.value=isoToJalaliInput(tehranDateValue());start.setAttribute("aria-label","تاریخ شروع به تقویم شمسی");sw.append(start);
  let startIso=jalaliInputToIso(start.value);
  start.addEventListener("input",()=>{startIso="";start.setCustomValidity("");});
  start.addEventListener("change",()=>{startIso=jalaliInputToIso(start.value);start.setCustomValidity(startIso?"":"تاریخ شمسی معتبر وارد کن؛ قالب: سال/ماه/روز");});
  const dw=make("label","learning-field");dw.append(make("span","","مدت موردنیاز (روز)"));const duration=make("input","");duration.type="number";duration.min="1";duration.max="3650";duration.required=true;duration.value="14";dw.append(duration);
  const ew=make("div","learning-field learning-end-preview");ew.append(make("span","","تاریخ پایان خودکار"),make("strong","","—"),make("small","","شروع + مدت - یک روز"));
  dates.append(sw,dw,ew);form.append(dates);
  const isoEnd=()=>{const n=Number(duration.value);if(!startIso||!Number.isInteger(n)||n<1)return "";const d=new Date(startIso+"T00:00:00Z");d.setUTCDate(d.getUTCDate()+n-1);return d.toISOString().slice(0,10);};
  const updateEnd=()=>{ew.querySelector("strong").textContent=jalaliLearningDate(isoEnd());};
  start.addEventListener("change",updateEnd);duration.addEventListener("input",updateEnd);updateEnd();
  const stepsBlock=make("div","learning-steps-builder");stepsBlock.append(make("div","learning-steps-head","مراحل اجرا و معیار پذیرش"),make("p","learning-muted","برای هر مرحله، عنوان و معیار پذیرش مشخص کن. پیشرفت فقط بعد از تأیید مرحله محاسبه می‌شود."));
  const stepList=make("div","learning-step-list");learningStepRow(stepList);stepsBlock.append(stepList);
  const add=make("button","learning-add-step","＋ افزودن مرحله");add.type="button";add.addEventListener("click",()=>learningStepRow(stepList));stepsBlock.append(add);form.append(stepsBlock);
  const preview=make("div","learning-draft-preview hidden");
  const message=make("p","learning-form-message","");
  const submit=make("button","learning-preview-button","ساخت پیش‌نمایش");submit.type="submit";form.append(submit,message,preview);
  let draft=null;
  form.addEventListener("submit",event=>{
    event.preventDefault();
    const stepRows=[...stepList.querySelectorAll(".learning-step-editor")];
    const draftSteps=stepRows.map(row=>({title:row.children[0].value.trim(),acceptance_criteria:row.children[1].value.trim()}));
    if(!draftSteps.length||draftSteps.some(x=>x.title.length<2||x.acceptance_criteria.length<3)){message.textContent="عنوان و معیار پذیرش تمام مراحل را کامل کن.";return;}
    if(!orgSelect.value){message.textContent="برای ذخیره مأموریت، سازمان قابل‌دسترسی لازم است.";return;}
    startIso=jalaliInputToIso(start.value);if(!startIso){start.setCustomValidity("تاریخ شمسی معتبر وارد کن؛ قالب: سال/ماه/روز");start.reportValidity();message.textContent="تاریخ شروع را به‌صورت شمسی معتبر وارد کن.";return;}start.setCustomValidity("");
    draft={organization_id:orgSelect.value,title:title.value.trim(),skill:skill.value.trim(),current_level:currentLevel.value.trim(),expected_result:expected.value.trim(),starts_on:startIso,duration_days:Number(duration.value),steps:draftSteps};
    const iso=isoEnd();
    preview.replaceChildren(make("h3","","پیش‌نمایش مأموریت — هنوز ذخیره نشده"));
    const dl=make("dl","learning-preview-grid");
    [["موضوع",draft.title],["مهارت",draft.skill],["سطح شروع",draft.current_level||"ثبت نشده"],["نتیجه مورد انتظار",draft.expected_result],["شروع",jalaliLearningDate(draft.starts_on)],["مدت",draft.duration_days+" روز"],["پایان",jalaliLearningDate(iso)]].forEach(pair=>dl.append(make("dt","",pair[0]),make("dd","",pair[1])));
    const ol=make("ol","learning-preview-steps");
    draftSteps.forEach((x,i)=>{const li=make("li","");li.append(make("b","",x.title),make("p","",x.acceptance_criteria));ol.append(li);});
    const save=make("button","learning-save-button","تأیید نهایی و ذخیره مأموریت");save.type="button";
    save.disabled=!orgRows.length;
    save.addEventListener("click",async()=>{
      if(!window.confirm("مأموریت و "+draft.steps.length+" مرحله آن با همین مشخصات در پایگاه داده ثبت شود؟"))return;
      save.disabled=true;save.textContent="در حال ذخیره امن…";
      try{
        const result=await api({action:"growth_learning_create_mission",module_key:"growth.learning",confirm_final_write:true,...draft});
        message.textContent="مأموریت با موفقیت ثبت شد. شناسه: "+(result.mission_id||"ثبت‌شده");
        await openModule(module);
        showMessage("مأموریت یادگیری ثبت و دوباره از پایگاه داده خوانده شد.");
      }catch(error){message.textContent="ذخیره مأموریت ناموفق بود: "+error.message;save.disabled=false;save.textContent="تأیید نهایی و ذخیره مأموریت";}
    });
    preview.append(dl,make("h4","","مراحل و معیارهای پذیرش"),ol,save);preview.classList.remove("hidden");
    message.textContent="پیش‌نمایش آماده است. تا تأیید نهایی، هیچ داده‌ای ذخیره نمی‌شود.";
  });
  builder.append(form);section.append(builder);

  const history=make("section","learning-history");history.append(make("div","learning-section-head","سوابق جلسات یادگیری"));
  if(!sessions.length)history.append(make("p","learning-muted","جلسه یادگیری قابل‌دسترسی ثبت نشده است."));
  else sessions.slice(0,20).forEach(item=>{
    const row=make("article","learning-history-row");
    row.append(make("b","",item.skill||"مهارت"),make("span","",item.topic||"بدون موضوع"),make("small","",item.session_date?jalaliLearningDate(String(item.session_date).slice(0,10)):"تاریخ نامشخص"),make("p","",item.outcome||"خروجی ثبت نشده"));
    history.append(row);
  });
  section.append(history);content.append(section);

  if(learningPreviewTimer)clearInterval(learningPreviewTimer);
  const updateMissionCountdowns=()=>{
    section.querySelectorAll(".learning-countdown[data-deadline]").forEach(el=>{
      const deadline=el.dataset.deadline;
      const left=new Date(deadline+"T23:59:59+03:30").getTime()-Date.now();
      if(!deadline||!Number.isFinite(left)){el.textContent="—";return;}
      if(left<=0){el.textContent="مهلت پایان‌یافته";return;}
      const days=Math.floor(left/86400000),hours=Math.floor(left%86400000/3600000),mins=Math.floor(left%3600000/60000),secs=Math.floor(left%60000/1000);
      el.textContent=new Intl.NumberFormat("fa-IR").format(days)+" روز "+String(hours).padStart(2,"0")+":"+String(mins).padStart(2,"0")+":"+String(secs).padStart(2,"0");
    });
  };
  updateMissionCountdowns();
  if(missions.length)learningPreviewTimer=setInterval(updateMissionCountdowns,1000);
}
const DOMAIN_WORKSPACE_CONFIG = {
  "taj.crm": {eyebrow:"TAJ / CUSTOMER INTELLIGENCE",title:"میزکار مدیریت مشتری و ویزیت",purpose:"از شناسایی مشتری تا پروفایل، گزارش بازدید، پیگیری و تاریخچه رابطه.",stages:["جست‌وجوی مشتری و تشخیص مشابه","انتخاب مشتری جدید یا قبلی","تکمیل پروفایل و تصمیم‌گیر","ثبت گزارش ویزیت و نیاز مصرف","تعیین گام بعدی و موعد پیگیری","بازبینی و تأیید نهایی"],metrics:[["cafes","پرونده مشتری"],["visit_reports","گزارش ویزیت"],["customer_followups","پیگیری باز"]],entry:"cafes"},
  "taj.products": {eyebrow:"TAJ / PRODUCT INTELLIGENCE",title:"میزکار کاتالوگ و قیمت‌گذاری",purpose:"کنترل مشخصات ترکیب، نوع محصول، آسیاب، بسته‌بندی و نسخه‌های معتبر قیمت.",stages:["جست‌وجو و انتخاب محصول","کنترل ترکیب و مشخصات","بررسی قیمت جاری و اعتبار","ساخت نسخه جدید قیمت","بازبینی سازگاری و پیش‌نمایش","تأیید و بازخوانی"],metrics:[["products","محصول فعال"],["product_price_versions","نسخه قیمت"],["operation_events","رویداد ثبت‌شده"]],entry:"products"},
  "taj.sales": {eyebrow:"TAJ / SALES OPERATIONS",title:"میزکار سفارش و فاکتور",purpose:"تبدیل نیاز مشتری به سفارش دقیق با قیمت معتبر، اقلام و شرایط قابل پیگیری.",stages:["انتخاب مشتری تأییدشده","بررسی اعتبار قیمت و محصول","افزودن اقلام و مقدار","محاسبه جمع و شرایط","پیش‌نمایش فاکتور","تأیید نهایی و بازخوانی"],metrics:[["invoices","فاکتور"],["invoice_items","قلم فاکتور"],["products","محصول مرجع"]],entry:"invoices"},
  "taj.missions": {eyebrow:"TAJ / FIELD EXECUTION",title:"میزکار مأموریت میدانی",purpose:"برنامه‌ریزی تور فروش، ترتیب توقف‌ها، اجرای ویزیت و پیگیری بعد از بازدید.",stages:["تعیین هدف، تاریخ و محدوده مأموریت","انتخاب محدوده جغرافیایی و مرزها","چیدن توقف‌ها با مشتری واقعی","اجرای بازدید و پیش‌نویس گزارش","ثبت نتیجه و پیگیری زمان‌دار","مرور مسیر و تأیید مأموریت"],metrics:[["daily_missions","مأموریت روزانه"],["mission_stops","توقف مسیر"],["visit_reports","گزارش ویزیت"]],entry:"daily_missions"},
  "taj.reports": {eyebrow:"TAJ / PERFORMANCE",title:"میزکار تحلیل عملکرد فروش",purpose:"تحلیل KPI ویزیت، فروش، پیگیری و عملکرد منطقه‌ای بدون تغییر داده‌های منبع.",stages:["انتخاب بازه و فیلتر منطقه","محاسبه شاخص‌ها با مخرج معتبر","مقایسه روند و نرخ تبدیل","بررسی استثناها و داده ناقص","رفتن از KPI به رکورد مبنا","تهیه گزارش قابل استناد"],metrics:[["visit_reports","گزارش ویزیت"],["invoices","فاکتور"],["customer_followups","پیگیری"]],entry:"visit_reports",readOnly:true},
  "alfa.accounts": {eyebrow:"ALFA / ACCOUNT MANAGEMENT",title:"میزکار پرونده سازمان‌ها",purpose:"مدیریت هویت سازمان، ذی‌نفعان، وضعیت رابطه و اقدام بعدی.",stages:["جست‌وجو و تطبیق سازمان","تشخیص پرونده تکراری","تکمیل هویت و اشخاص کلیدی","ارزیابی وضعیت و تناسب همکاری","اتصال شواهد و فرصت‌ها","پیش‌نمایش و تأیید پرونده"],metrics:[["alfa_accounts","پرونده سازمان"],["organizations","سازمان مرجع"],["alfa_opportunities","فرصت مرتبط"]],entry:"alfa_accounts"},
  "alfa.opportunities": {eyebrow:"ALFA / OPPORTUNITY PIPELINE",title:"میزکار قیف فرصت تجاری",purpose:"مدیریت فرصت از کشف تا صلاحیت، ارزش‌گذاری، احتمال و نتیجه.",stages:["ثبت منبع و مسئله فرصت","اتصال به سازمان معتبر","احراز نیاز و قدرت تصمیم‌گیری","تخمین ارزش و احتمال مستند","تعیین مرحله و اقدام بعدی","بازبینی و تأیید"],metrics:[["alfa_opportunities","فرصت"],["alfa_accounts","سازمان مرتبط"],["alfa_followups","اقدام بعدی"]],entry:"alfa_opportunities"},
  "alfa.requirements": {eyebrow:"ALFA / NEEDS ASSESSMENT",title:"میزکار نیازسنجی و برآورد مصرف",purpose:"تبدیل درخواست خام به نیاز فنی و تجاری با مقدار، تناوب و مفروضات روشن.",stages:["ثبت درخواست و منبع نیاز","تعیین مشخصات فنی/تجاری","برآورد مقدار و دوره مصرف","ثبت مفروضات و سطح اطمینان","اتصال تأمین‌کننده و شواهد","بازبینی و تأیید"],metrics:[["alfa_requirements","نیاز ثبت‌شده"],["alfa_opportunities","فرصت مرتبط"],["alfa_evidence","شاهد مرتبط"]],entry:"alfa_requirements"},
  "alfa.evidence": {eyebrow:"ALFA / EVIDENCE CONTROL",title:"میزکار اسناد و شواهد",purpose:"ثبت منبع، طبقه‌بندی، راستی‌آزمایی و اتصال شواهد به سازمان یا فرصت.",stages:["ثبت سند و منبع","تعیین صادرکننده و تاریخ","کنترل تکراری و کامل بودن فراداده","ارزیابی اعتبار و تازگی","اتصال به سازمان/فرصت/نیاز","بازبینی و تأیید"],metrics:[["alfa_evidence","سند و شاهد"],["alfa_accounts","پرونده مرتبط"],["alfa_opportunities","فرصت مرتبط"]],entry:"alfa_evidence"},
  "alfa.suppliers": {eyebrow:"ALFA / SUPPLIER NETWORK",title:"میزکار شبکه تأمین‌کنندگان",purpose:"ساخت بانک تأمین‌کننده و ارزیابی هویت، ظرفیت، دسته کالا و شرایط همکاری.",stages:["ثبت هویت و راه ارتباطی","احراز منبع و اعتبار اطلاعات","ثبت دسته کالا و ظرفیت","ثبت محدوده جغرافیایی و شرایط","ارزیابی عملکرد و ریسک","بازبینی و تأیید"],metrics:[["alfa_suppliers","تأمین‌کننده"],["alfa_supplier_quotes","استعلام قیمت"],["alfa_evidence","مدرک احراز"]],entry:"alfa_suppliers"},
  "alfa.quotes": {eyebrow:"ALFA / PROCUREMENT QUOTES",title:"میزکار استعلام و مقایسه قیمت",purpose:"دریافت و مقایسه پیشنهاد تأمین بر اساس قیمت، اعتبار، زمان و شرایط.",stages:["انتخاب نیاز و مشخصات یکسان","انتخاب تأمین‌کنندگان واجد شرایط","ثبت قیمت و واحد قابل مقایسه","ثبت اعتبار، حمل و شرایط پرداخت","مقایسه هزینه کل و ریسک","ثبت نتیجه و مبنای انتخاب"],metrics:[["alfa_supplier_quotes","پیشنهاد قیمت"],["alfa_suppliers","تأمین‌کننده"],["alfa_opportunities","فرصت مرتبط"]],entry:"alfa_supplier_quotes"},
  "alfa.proposals": {eyebrow:"ALFA / COMMERCIAL PROPOSALS",title:"میزکار پیشنهاد تجاری و قرارداد",purpose:"تدوین پیشنهاد نسخه‌دار با دامنه، قیمت، تعهدات، استثناها و کنترل ریسک.",stages:["انتخاب فرصت واجد صلاحیت","تدوین راهکار و دامنه کار","اتصال قیمت و شواهد مبنا","تعریف تعهدات، زمان و استثناها","کنترل حاشیه و ریسک قراردادی","بازبینی و تأیید نسخه"],metrics:[["alfa_proposals","پیشنهاد"],["alfa_contracts","قرارداد"],["alfa_opportunities","فرصت مبنا"]],entry:"alfa_proposals"},
  "alfa.followups": {eyebrow:"ALFA / RELATIONSHIP FOLLOW-UP",title:"میزکار مذاکره و پیگیری",purpose:"ثبت تعاملات، تصمیم‌ها، تعهدات، موانع و اقدام بعدی موعددار.",stages:["مرتب‌سازی صف پیگیری بر اساس موعد","انتخاب سازمان یا فرصت","ثبت کانال و خلاصه تعامل","ثبت نتیجه و تعهدات طرفین","تعیین مسئول، موعد و اولویت","مرور و تأیید پیگیری"],metrics:[["alfa_followups","پیگیری"],["alfa_opportunities","فرصت باز"],["alfa_accounts","سازمان"]],entry:"alfa_followups"},
  "alfa.analytics": {eyebrow:"ALFA / COMMERCIAL INTELLIGENCE",title:"میزکار تحلیل تجاری",purpose:"تحلیل قیف، نرخ تبدیل، ارزش، ماندگاری مرحله و اولویت حساب‌ها.",stages:["انتخاب بازه و فیلتر","محاسبه قیف و نرخ تبدیل","تحلیل زمان ماندگاری در مرحله","رتبه‌بندی حساب‌ها با شواهد","بررسی استثنا و کیفیت داده","استخراج اقدام بعدی"],metrics:[["alfa_pipeline_summary","شاخص قیف"],["alfa_priority_accounts","حساب اولویت‌دار"],["alfa_opportunities","فرصت مبنا"]],entry:"alfa_pipeline_summary",readOnly:true},
  "growth.health": {eyebrow:"GROWTH / HEALTH & ENERGY",title:"میزکار پایش سلامت و انرژی",purpose:"ثبت روند روزانه انرژی، خواب، آب، تحرک و بازیابی؛ بدون تشخیص پزشکی.",stages:["ثبت وضعیت روزانه و زمینه","ثبت خواب و کیفیت استراحت","ثبت انرژی و نشانه‌های بازیابی","ثبت آب و تحرک","مقایسه روند با خط پایه شخصی","بازبینی و انتخاب اقدام کم‌ریسک"],metrics:[["growth_health_logs","ثبت روزانه"],["growth_goals","هدف مرتبط"],["growth_actions","اقدام بازیابی"]],entry:"growth_health_logs"},
  "growth.fitness": {eyebrow:"GROWTH / FITNESS",title:"میزکار تمرین و آمادگی جسمانی",purpose:"برنامه‌ریزی تمرین، ثبت جلسه، بار تمرین و پیگیری پیشرفت.",stages:["تعیین هدف و سطح شروع","برنامه‌ریزی جلسه و نوع تمرین","ثبت ست، تکرار، زمان یا مسافت","ثبت شدت و ریکاوری","مقایسه روند با جلسات قبلی","تنظیم جلسه بعد"],metrics:[["growth_workouts","جلسه تمرین"],["growth_goals","هدف ورزشی"],["growth_health_logs","روند بازیابی"]],entry:"growth_workouts"},
  "growth.routine": {eyebrow:"GROWTH / DAILY EXECUTION",title:"میزکار برنامه روزانه و نظم",purpose:"تبدیل اولویت‌ها به برنامه زمان‌بندی‌شده، وظایف قابل اجرا و جمع‌بندی روز.",stages:["تعیین سه اولویت اصلی روز","تقسیم کار به وظایف کوچک","زمان‌بندی و کنترل ظرفیت","اجرای وظایف و ثبت مانع","بازبینی پیشرفت و کارهای معوق","جمع‌بندی و برنامه فردا"],metrics:[["growth_days","روز برنامه‌ریزی‌شده"],["daily_tasks","وظیفه"],["growth_actions","اقدام"],["daily_missions","مأموریت روزانه"]],entry:"growth_days"},
  "growth.finance": {eyebrow:"GROWTH / PERSONAL FINANCE",title:"میزکار جریان نقدی و پس‌انداز",purpose:"ثبت درآمد و هزینه، بودجه‌بندی، تعهدات و سنجش تحقق هدف پس‌انداز.",stages:["ثبت تراکنش با تاریخ و دسته","تفکیک درآمد، هزینه و انتقال","مرور جریان نقدی دوره","مقایسه بودجه با عملکرد","محاسبه فاصله تا هدف پس‌انداز","تعیین اقدام اصلاحی"],metrics:[["growth_finance_entries","تراکنش"],["growth_goals","هدف مالی"],["organizations","فضای کاری"]],entry:"growth_finance_entries"},
  "growth.habits": {eyebrow:"GROWTH / HABIT SYSTEM",title:"میزکار ساخت و استمرار عادت",purpose:"تعریف عادت با محرک و حداقل رفتار، ثبت روزانه و تحلیل استمرار.",stages:["تعریف رفتار مشخص و کوچک","تعیین محرک و زمان اجرا","تعیین حداقل نسخه عادت","ثبت انجام یا عدم انجام روزانه","تحلیل زنجیره و موانع","تنظیم محرک یا دشواری"],metrics:[["growth_habits","عادت فعال"],["growth_habit_logs","ثبت روزانه"],["growth_goals","هدف مرتبط"]],entry:"growth_habits"},
  "growth.learning": {eyebrow:"GROWTH / LEARNING MISSIONS",title:"میزکار مأموریت یادگیری",purpose:"ساخت مأموریت مهارتی با معیار پذیرش، زمان‌بندی و تأیید مرحله‌ای.",stages:["تعریف مهارت و نتیجه سنجش‌پذیر","تقسیم به مراحل و معیار پذیرش","تعیین زمان شروع و پایان","اجرای مرحله و ارسال برای بررسی","تأیید یا رد همراه علت","محاسبه پیشرفت واقعی"],metrics:[["growth_learning_missions","مأموریت"],["growth_learning_mission_steps","مرحله"],["growth_learning_sessions","جلسه یادگیری"]],entry:"growth_learning_missions"},
  "smart.overview": {eyebrow:"SMART / EXECUTIVE OVERVIEW",title:"نمای کلان مدیریتی",purpose:"نمایش وضعیت چهار ماژول بر اساس شاخص‌های واقعی و قابل ردیابی؛ بدون نوشتن داده.",stages:["خواندن منابع فعال و معتبر","محاسبه شاخص‌های هر ماژول","تفکیک داده خالی از خطای دسترسی","نمایش روند و انحراف","رفتن به منبع هر شاخص"],metrics:[["daily_missions","مأموریت TAJ"],["alfa_opportunities","فرصت ALFA"],["growth_goals","هدف GROWTH"],["operation_events","رویداد عملیاتی"]],entry:"",readOnly:true},
  "smart.cross_analysis": {eyebrow:"SMART / CROSS-MODULE ANALYSIS",title:"تحلیل ارتباط بین ماژول‌ها",purpose:"تحلیل رابطه شاخص‌ها و اثر متقابل عملکرد TAJ، ALFA و GROWTH با ذکر منبع.",stages:["هم‌ترازسازی بازه‌های زمانی","انتخاب شاخص‌های قابل مقایسه","بررسی هم‌حرکتی و تأخیر زمانی","تفکیک همبستگی از علت","نمایش شواهد و محدودیت‌ها","ارجاع به ماژول مالک"],metrics:[["operation_events","رویداد مشترک"],["daily_missions","فعالیت TAJ"],["alfa_opportunities","فرصت ALFA"],["growth_goals","هدف GROWTH"]],entry:"",readOnly:true},
  "smart.risks": {eyebrow:"SMART / RISK RADAR",title:"رادار ریسک و هشدار عملیاتی",purpose:"کشف موعدهای ازدست‌رفته، توقف قیف و افت روند؛ هر هشدار با منبع و شدت.",stages:["خواندن موعدها و وضعیت‌ها","شناسایی تأخیر و رکود","سنجش شدت و اثر","تطبیق با شواهد منبع","تفکیک قطعی از احتمالی","ارجاع به ماژول مالک"],metrics:[["customer_followups","پیگیری TAJ"],["alfa_followups","پیگیری ALFA"],["followup_notifications","اعلان موعد"],["operation_events","شواهد رویداد"]],entry:"",readOnly:true},
  "smart.priorities": {eyebrow:"SMART / PRIORITY QUEUE",title:"صف اولویت مأموریت‌ها",purpose:"تبدیل اقدام‌های موجود به صف اولویت‌دار با معیار اثر، فوریت، وابستگی و ظرفیت.",stages:["جمع‌آوری اقدام‌های واقعی","حذف موارد تکراری و بسته‌شده","امتیاز اثر و فوریت با معیار شفاف","کنترل وابستگی و ظرفیت","مرتب‌سازی صف اقدام","ارجاع به ماژول اجرا"],metrics:[["customer_followups","اقدام TAJ"],["alfa_followups","اقدام ALFA"],["growth_actions","اقدام GROWTH"],["daily_tasks","وظیفه روزانه"]],entry:"",readOnly:true}
};


function renderAlfaOpportunitiesWorkspace(content,module,workflow,results){
 const t=Object.fromEntries(results.map(x=>[x.table,Array.isArray(x.result.rows)?x.result.rows:[]])),os=t.alfa_opportunities||[],as=t.alfa_accounts||[],ev=t.operation_events||[],am=new Map(as.map(a=>[a.id,a]));
 const stages=[["research","تحقیق"],["qualification","ارزیابی"],["proposal","پیشنهاد"],["negotiation","مذاکره"],["won","موفق"],["lost","ناموفق"]],fmt=n=>new Intl.NumberFormat("fa-IR",{maximumFractionDigits:0}).format(Number(n)||0),money=(n,c)=>n==null?"نامشخص":fmt(n)+" "+({TOMAN:"تومان",IRR:"ریال",USD:"دلار",EUR:"یورو"}[c]||c||"");
 const sec=make("section","alfa-opportunities-workspace"),head=make("div","alfa-opportunities-header"),intro=make("div","");
 intro.append(make("span","alfa-kicker","ALFA • OPPORTUNITY INTELLIGENCE"),make("h3","","مرکز فرماندهی فرصت‌های تجاری"),make("p","muted","ترکیب قیف، ارزش وزنی، پرونده فرصت و صف اقدام؛ مبتنی بر داده‌های واقعی."));
 head.append(intro,make("span","alfa-count",fmt(os.length)+" فرصت"));sec.append(head);
 const weightedRows=os.filter(o=>!["won","lost"].includes(o.stage)&&o.estimated_invoice_value!=null),weightedCurrencies=[...new Set(weightedRows.map(o=>o.currency||"بدون ارز"))],weighted=weightedCurrencies.length>1?"چندارزی":fmt(weightedRows.reduce((n,o)=>n+Number(o.estimated_invoice_value||0)*Number(o.probability_percent||0)/100,0))+(weightedCurrencies[0]&&weightedCurrencies[0]!=="بدون ارز"?" "+weightedCurrencies[0]:""),open=os.filter(o=>!["won","lost"].includes(o.stage)).length,late=os.filter(o=>o.next_action_at&&new Date(o.next_action_at)<new Date()&&!["won","lost"].includes(o.stage)).length;
 const mg=make("div","alfa-opportunity-metrics");[[fmt(os.length),"کل فرصت‌ها"],[fmt(open),"فرصت‌های باز"],[weighted,"ارزش وزنی (بدون تبدیل ارز)"],[fmt(late),"اقدام سررسیدگذشته"]].forEach(([v,l])=>{const c=make("article","alfa-opportunity-metric");c.append(make("strong","",v),make("span","",l));mg.append(c);});sec.append(mg);
 const funnel=make("section","alfa-opportunity-funnel");funnel.append(make("h4","","قیف مرحله‌ای"));const fg=make("div","alfa-opportunity-stage-grid");
 stages.forEach(([k,l])=>{const rr=os.filter(o=>o.stage===k),c=make("div","alfa-opportunity-stage-card"),groups={};rr.forEach(o=>{const cur=o.currency||"بدون ارز";groups[cur]=(groups[cur]||0)+(Number(o.estimated_invoice_value)||0);});const totalText=Object.entries(groups).map(([cur,val])=>fmt(val)+(cur==="بدون ارز"?"":" "+cur)).join(" • ");c.append(make("b","",l),make("strong","",fmt(rr.length)),make("small","","فرصت"),make("small","",rr.length?totalText:"بدون رکورد"));fg.append(c);});funnel.append(fg);sec.append(funnel);
 const queue=make("section","alfa-opportunity-queue");queue.append(make("h4","","صف اقدام‌های فوری"));const urgent=os.filter(o=>o.next_action_at&&!["won","lost"].includes(o.stage)).sort((a,b)=>String(a.next_action_at).localeCompare(String(b.next_action_at))).slice(0,8);
 if(urgent.length)urgent.forEach(o=>{const r=make("article","alfa-opportunity-queue-row");r.append(make("b","",o.title||"فرصت بدون عنوان"),make("span","",am.get(o.account_id)?.account_name||"سازمان نامشخص"),make("small","","موعد: "+formatPersianDate(o.next_action_at)));r.addEventListener("click",()=>showOpportunityProfile(o));queue.append(r);});else queue.append(make("p","empty-state","اقدام زمان‌دار بازی وجود ندارد."));sec.append(queue);
 const list=make("section","alfa-opportunity-list"),lh=make("div","alfa-opportunity-list-head");lh.append(make("h4","","پرونده فرصت‌ها"));const search=make("input","");search.type="search";search.placeholder="جست‌وجوی عنوان یا سازمان…";lh.append(search);list.append(lh);const cards=make("div","alfa-opportunity-card-grid");list.append(cards);sec.append(list);
 function showOpportunityProfile(o){let ov=document.querySelector(".alfa-opportunity-overlay");if(!ov){ov=make("div","alfa-opportunity-overlay");document.body.append(ov);}const prev=document.activeElement,close=()=>{ov.classList.remove("is-open");document.body.classList.remove("dialog-open");document.removeEventListener("keydown",ov._keyHandler);prev?.focus?.();};ov.onclick=e=>{if(e.target===ov)close();};document.removeEventListener("keydown",ov._keyHandler);ov._keyHandler=e=>{if(e.key==="Escape")close();};document.addEventListener("keydown",ov._keyHandler);ov.replaceChildren();const d=make("section","alfa-opportunity-dialog");d.setAttribute("role","dialog");d.setAttribute("aria-modal","true");d.setAttribute("aria-label","جزئیات فرصت");d.tabIndex=-1;const a=am.get(o.account_id),top=make("div","alfa-opportunity-dialog-head"),av=make("div","alfa-profile-avatar",String(a?.account_name||"?").split(/\s+/).slice(0,2).map(x=>x[0]).join("")),id=make("div","");id.append(make("span","alfa-kicker","OPPORTUNITY CASEFILE"),make("h3","",""+(o.title||"فرصت بدون عنوان")),make("p","",""+(a?.account_name||"سازمان نامشخص")));const x=make("button","alfa-profile-close","×");x.type="button";x.addEventListener("click",close);top.append(av,id,x);d.append(top);
 const facts=make("div","alfa-profile-facts");[["سازمان",a?.account_name||"—"],["مرحله",stages.find(z=>z[0]===o.stage)?.[1]||o.stage||"—"],["نوع",o.opportunity_type||"—"],["ارزش",money(o.estimated_invoice_value,o.currency)],["احتمال",o.probability_percent==null?"—":fmt(o.probability_percent)+"٪"],["ارزش وزنی",o.estimated_invoice_value==null?"—":money(Number(o.estimated_invoice_value)*Number(o.probability_percent||0)/100,o.currency)],["تصمیم مورد انتظار",formatPersianDate(o.expected_decision_date,false)],["کیفیت شواهد",o.evidence_quality||"—"],["رقیب/تأمین‌کننده فعلی",o.competitor_or_incumbent||"—"],["گام بعدی",o.next_step||"—"],["موعد اقدام",formatPersianDate(o.next_action_at)],["منبع",o.source_url||o.source_reference||"—"],["یادداشت",o.notes||"—"]].forEach(([k,v])=>{const f=make("div","alfa-profile-fact");f.append(make("small","",k),make("span","",String(v)));facts.append(f);});d.append(facts);
 const hist=make("section","alfa-profile-section");hist.append(make("h4","","رویدادهای ثبت‌شده"));const related=ev.filter(e=>e.entity_table==="alfa_opportunities"&&e.entity_id===o.id).sort((a,b)=>String(b.occurred_at||"").localeCompare(String(a.occurred_at||"")));if(related.length)related.forEach(e=>{const q=make("details","alfa-history-item");q.append(make("summary","",formatPersianDate(e.occurred_at)+" • "+(e.event_type||e.stage_key||"رویداد")),make("p","",typeof e.payload==="object"?JSON.stringify(formatNestedDateValues(e.payload)):String(e.payload||"")));hist.append(q);});else hist.append(make("p","empty-state","رویدادی برای این فرصت در منبع بارگذاری‌شده وجود ندارد."));d.append(hist);ov.append(d);ov.classList.add("is-open");document.body.classList.add("dialog-open");d.focus();}
 function draw(){cards.replaceChildren();const q=search.value.trim().toLocaleLowerCase(),filtered=os.filter(o=>!q||String(o.title||"").toLocaleLowerCase().includes(q)||String(am.get(o.account_id)?.account_name||"").toLocaleLowerCase().includes(q));filtered.forEach(o=>{const a=am.get(o.account_id),c=make("button","alfa-opportunity-card");c.type="button";const top=make("div","alfa-opportunity-card-top");top.append(make("span","alfa-opportunity-stage-pill",stages.find(z=>z[0]===o.stage)?.[1]||o.stage||"—"),make("span","alfa-opportunity-probability",fmt(o.probability_percent)+"٪"));c.append(top,make("b","",""+(o.title||"فرصت بدون عنوان")),make("span","",a?.account_name||"سازمان نامشخص"),make("strong","",money(o.estimated_invoice_value,o.currency)),make("small","","اقدام بعدی: "+(o.next_action_at?formatPersianDate(o.next_action_at):"تعیین نشده")));c.addEventListener("click",()=>open(o));cards.append(c);});if(!filtered.length)cards.append(make("p","empty-state",os.length?"نتیجه‌ای برای جست‌وجو پیدا نشد.":"در منابع مجاز هنوز فرصتی ثبت نشده است."));}
 search.addEventListener("input",draw);if(!os.length)sec.append(make("p","empty-state","قیف فعلاً خالی است؛ داده نمونه یا ساختگی نمایش داده نمی‌شود."));content.append(sec);draw();
}

function renderAlfaAdditionalWorkspace(content,module,results){
  const key=module.module_key;
  const rows=Object.fromEntries(results.map(x=>[x.table,Array.isArray(x.result.rows)?x.result.rows:[]]));
  const section=make("section","alfa-module-workspace");
  const heading=make("div","alfa-module-workspace-head");
  const titles={
    "alfa.requirements":["NEEDS & REQUIREMENTS","ماتریس نیاز فنی و تجاری","مقدار، واحد، تناوب، سطح قطعیت و شکاف اطلاعات بر اساس نیازهای ثبت‌شده."],
    "alfa.evidence":["EVIDENCE CHAIN","زنجیره شواهد و اسناد","اتصال هر مدرک به سازمان و فرصت، همراه با وضعیت راستی‌آزمایی و تاریخچه."],
    "alfa.suppliers":["SUPPLIER INTELLIGENCE","مرکز ارزیابی تأمین‌کننده","ظرفیت، احراز، دسته کالا، شرایط تحویل و سابقه استعلام."],
    "alfa.quotes":["QUOTE COMPARISON","مقایسه پیشنهادهای تأمین","مقایسه فقط میان پیشنهادهای هم‌مبنا از نظر محصول، واحد و ارز."],
    "alfa.proposals":["PROPOSAL BUILDER","میزکار پیشنهاد تجاری","مرور نسخه‌های پیشنهاد، ارزش، اعتبار، شروط و قراردادهای متصل."],
    "alfa.followups":["FOLLOW-UP COMMAND","مرکز فرماندهی پیگیری","صف موعددار تعاملات با تفکیک سررسیدگذشته، امروز و آینده."],
    "alfa.analytics":["COMMERCIAL ANALYTICS","داشبورد تحلیل مدیریتی","شاخص‌های قیف، نرخ تبدیل، ارزش وزنی و روند ثبت فرصت‌ها؛ فقط خواندنی."]
  };
  const meta=titles[key];if(!meta)return false;
  heading.append(make("span","alfa-kicker",meta[0]),make("h3","",meta[1]),make("p","",meta[2]));section.append(heading);
  const cardGrid=make("div","alfa-module-card-grid");
  const addCard=(title,main,sub)=>{
    const card=make("article","alfa-module-card");
    card.append(make("small","",title),make("strong","",String(main)),make("span","",sub||""));
    cardGrid.append(card);
  };
  const fmt=n=>new Intl.NumberFormat("fa-IR",{maximumFractionDigits:2}).format(Number(n)||0);
  const money=(n,c)=>n==null?"—":fmt(n)+" "+({TOMAN:"تومان",IRR:"ریال",USD:"دلار",EUR:"یورو"}[c]||c||"");
  const accountMap=new Map((rows.alfa_accounts||[]).map(x=>[x.id,x]));
  const opportunityMap=new Map((rows.alfa_opportunities||[]).map(x=>[x.id,x]));
  if(key==="alfa.requirements"){
    const items=rows.alfa_requirements||[];
    addCard("نیازهای ثبت‌شده",items.length,"رکورد واقعی");
    addCard("فرصت‌های مرتبط",(rows.alfa_opportunities||[]).length,"از منبع مجاز");
    addCard("نیازهای با اطلاعات ناقص",items.filter(x=>!x.estimated_monthly_quantity||!x.unit||!x.delivery_frequency||!x.certainty).length,"بر اساس فیلدهای خالی");
    section.append(cardGrid);
    const list=make("div","alfa-module-record-list");
    items.forEach(item=>{
      const gaps=[];
      if(item.estimated_monthly_quantity==null)gaps.push("مقدار ماهانه");
      if(!item.unit)gaps.push("واحد");
      if(!item.delivery_frequency)gaps.push("تناوب");
      if(!item.product_specification)gaps.push("مشخصات فنی");
      if(!item.certainty)gaps.push("سطح قطعیت");
      const card=make("article","alfa-module-record");
      card.append(make("b","",item.product_category||"نیاز بدون دسته"),make("span","",opportunityMap.get(item.opportunity_id)?.title||"فرصت نامشخص"));
      card.append(make("p","",[(item.product_specification||"مشخصات ثبت نشده"),(item.estimated_monthly_quantity==null?"مقدار نامشخص":fmt(item.estimated_monthly_quantity)+" "+(item.unit||"")), (item.delivery_frequency||"تناوب نامشخص"),("قطعیت: "+(item.certainty||"نامشخص"))].join(" • ")));
      card.append(make("small",gaps.length?"alfa-gap":"alfa-ok",gaps.length?"شکاف اطلاعات: "+gaps.join("، "):"فیلدهای پایه تکمیل شده‌اند."));
      list.append(card);
    });
    if(!items.length)list.append(make("p","empty-state","هنوز نیاز ثبت‌شده‌ای در منبع مجاز وجود ندارد."));
    section.append(list,make("p","alfa-module-note","فیلد منبع مستقل برای هر مقدار در جدول نیازمندی وجود ندارد؛ مفروضات و شکاف‌ها نمایش داده می‌شوند، اما ادعای تأیید منبع بدون رکورد شواهد مرتبط انجام نمی‌شود."));
  }else if(key==="alfa.evidence"){
    const items=rows.alfa_evidence||[];
    addCard("اسناد و شواهد",items.length,"رکورد واقعی");
    addCard("تأییدشده",items.filter(x=>x.verification_status==="verified").length,"وضعیت راستی‌آزمایی");
    addCard("در انتظار بررسی",items.filter(x=>["unverified","partial"].includes(x.verification_status)).length,"نیازمند بازبینی");
    section.append(cardGrid);
    const list=make("div","alfa-module-record-list");
    items.forEach(item=>{
      const card=make("article","alfa-module-record");
      card.append(make("b","",item.title||"مدرک بدون عنوان"),make("span","",item.evidence_type||"نوع نامشخص"));
      card.append(make("p","",["سازمان: "+(accountMap.get(item.account_id)?.account_name||"نامشخص"),"فرصت: "+(opportunityMap.get(item.opportunity_id)?.title||"نامشخص"),"تاریخ: "+formatPersianDate(item.evidence_date,false),"وضعیت: "+(item.verification_status||"ثبت نشده")].join(" • ")));
      card.append(make("small","",item.source_url||item.document_reference||"منبع/شناسه سند ثبت نشده"));
      if(item.evidence_summary)card.append(make("p","",item.evidence_summary));
      list.append(card);
    });
    if(!items.length)list.append(make("p","empty-state","هنوز سند یا شاهدی در منبع مجاز ثبت نشده است."));
    section.append(list);
    section.append(make("p","alfa-module-note","اتصال مستقیم به نیازمندی در ساختار فعلی ستون مستقل ندارد؛ پیوند نیاز از مسیر فرصت مرتبط نمایش داده می‌شود. برای پیوند مستقیم به نیاز، ابتدا باید تغییر ساختار جداگانه بررسی و تأیید شود."));
  }else if(key==="alfa.suppliers"){
    const items=rows.alfa_suppliers||[],quotes=rows.alfa_supplier_quotes||[];
    addCard("تأمین‌کنندگان",items.length,"پرونده ثبت‌شده");
    addCard("احراز تأییدشده",items.filter(x=>x.verification_status==="verified").length,"از کل تأمین‌کنندگان");
    addCard("استعلام‌های متصل",quotes.length,"تاریخچه قیمت");
    section.append(cardGrid);
    const list=make("div","alfa-module-record-list");
    items.forEach(item=>{
      const related=quotes.filter(q=>q.supplier_id===item.id);
      const card=make("article","alfa-module-record");
      card.append(make("b","",item.supplier_name||"تأمین‌کننده بدون نام"),make("span","",item.verification_status||"احراز نامشخص"));
      card.append(make("p","",[(item.supplier_type||"نوع نامشخص"),(item.city||"شهر نامشخص"),(Array.isArray(item.product_categories)?item.product_categories.join("، "):"دسته ثبت نشده")].join(" • ")));
      card.append(make("small","", "ظرفیت: "+(item.capacity_notes||"ثبت نشده")+" • شرایط تحویل: "+(item.delivery_terms||"ثبت نشده")+" • استعلام مرتبط: "+fmt(related.length)));
      list.append(card);
    });
    if(!items.length)list.append(make("p","empty-state","هنوز تأمین‌کننده‌ای در منبع مجاز ثبت نشده است."));
    section.append(list,make("p","alfa-module-note","ارزیابی کیفیت مستقل و اتصال مستقیم مدرک به شناسه تأمین‌کننده در ساختار فعلی وجود ندارد؛ وضعیت احراز و مدارک قابل‌دسترسی نمایش داده می‌شود. برای امتیاز کیفیت ساختاریافته، تغییر دیتابیس جداگانه لازم است."));
  }else if(key==="alfa.quotes"){
    const items=rows.alfa_supplier_quotes||[],suppliers=new Map((rows.alfa_suppliers||[]).map(x=>[x.id,x]));
    addCard("پیشنهادهای قیمت",items.length,"رکورد واقعی");
    addCard("تأمین‌کنندگان",suppliers.size,"در فهرست مجاز");
    addCard("پیشنهادهای منقضی",items.filter(x=>x.quote_valid_until&&new Date(x.quote_valid_until+"T23:59:59")<new Date()).length,"بر اساس تاریخ اعتبار");
    section.append(cardGrid);
    const groups=new Map();
    items.forEach(item=>{
      const k=[item.product_or_service||"",item.unit||"",item.currency||""].join("|");
      if(!groups.has(k))groups.set(k,[]);groups.get(k).push(item);
    });
    groups.forEach((group,k)=>{
      const [product,unit,currency]=k.split("|");
      const block=make("section","alfa-quote-group");
      block.append(make("h4","",product+" • "+unit+" • "+currency));
      group.sort((a,b)=>Number(a.unit_price||Infinity)-Number(b.unit_price||Infinity));
      const table=make("div","alfa-quote-table");
      const header=make("div","alfa-quote-row is-head");["تأمین‌کننده","قیمت واحد","MOQ","تحویل","اعتبار","حمل","وضعیت"].forEach(v=>header.append(make("span","",v)));table.append(header);
      group.forEach(q=>{
        const row=make("div","alfa-quote-row");
        [suppliers.get(q.supplier_id)?.supplier_name||"تأمین‌کننده نامشخص",money(q.unit_price,q.currency),q.minimum_order_quantity==null?"—":fmt(q.minimum_order_quantity)+" "+unit,q.lead_time_days==null?"—":fmt(q.lead_time_days)+" روز",formatPersianDate(q.quote_valid_until,false),money(q.shipping_cost,q.currency),q.quote_status||"—"].forEach(v=>row.append(make("span","",String(v))));
        table.append(row);
      });
      block.append(table,make("small","alfa-module-note","مقایسه فقط در همین گروه هم‌واحد و هم‌ارز انجام شده؛ نرخ تبدیل ارز یا هزینه حمل سرشکن‌شده فرض نشده است."));
      section.append(block);
    });
    if(!items.length)section.append(make("p","empty-state","استعلام قیمتی برای مقایسه وجود ندارد."));
    section.append(make("p","alfa-module-note","پیوند مستقیم استعلام به شناسه نیازمندی در جدول فعلی وجود ندارد؛ ارتباط از مسیر فرصت تجاری حفظ می‌شود. مقایسه فقط برای محصول، واحد و ارز یکسان انجام می‌شود."));
  }else if(key==="alfa.proposals"){
    const items=rows.alfa_proposals||[],contracts=rows.alfa_contracts||[];
    addCard("پیشنهادها",items.length,"نسخه‌های ثبت‌شده");
    addCard("قراردادها",contracts.length,"رکورد مرتبط");
    addCard("پیشنهادهای ارسال‌شده",items.filter(x=>x.status==="sent").length,"وضعیت ثبت‌شده");
    section.append(cardGrid);
    const list=make("div","alfa-module-record-list");
    items.slice().sort((a,b)=>String(b.created_at||"").localeCompare(String(a.created_at||""))).forEach(item=>{
      const related=contracts.filter(c=>c.opportunity_id===item.opportunity_id);
      const card=make("article","alfa-module-record");
      card.append(make("b","",item.proposal_code||"پیشنهاد بدون کد"),make("span","",item.status||"وضعیت نامشخص"));
      card.append(make("p","",["فرصت: "+(opportunityMap.get(item.opportunity_id)?.title||"نامشخص"),"ارزش: "+money(item.total_value,item.currency),"اعتبار تا: "+formatPersianDate(item.validity_until,false),"حاشیه سود: "+(item.gross_margin_percent==null?"—":fmt(item.gross_margin_percent)+"٪")].join(" • ")));
      card.append(make("small","", "قراردادهای مرتبط: "+fmt(related.length)+" • ایجاد: "+formatPersianDate(item.created_at)+" • آخرین تغییر: "+formatPersianDate(item.updated_at)));
      if(item.delivery_terms||item.payment_terms)card.append(make("p","",["تحویل: "+(item.delivery_terms||"—"),"پرداخت: "+(item.payment_terms||"—")].join(" • ")));
      list.append(card);
    });
    if(!items.length)list.append(make("p","empty-state","پیشنهادی ثبت نشده است؛ فرم پایین صفحه برای پیش‌نویس جدید در دسترس است."));
    section.append(list);
    section.append(make("p","alfa-module-note","نسخه‌بندی فعلی بر اساس کد پیشنهاد و رکوردهای مستقل متصل به فرصت قابل مشاهده است؛ شماره نسخه خودکار در ساختار دیتابیس موجود نیست."));
  }else if(key==="alfa.followups"){
    const items=(rows.alfa_followups||[]).slice().sort((a,b)=>String(a.next_action_at||"9999").localeCompare(String(b.next_action_at||"9999")));
    const now=new Date(),tehranToday=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Tehran",year:"numeric",month:"2-digit",day:"2-digit"}).format(now),overdue=items.filter(x=>x.next_action_at&&new Date(x.next_action_at)<now),today=items.filter(x=>x.next_action_at&&new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Tehran",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(x.next_action_at))===tehranToday);
    addCard("کل پیگیری‌ها",items.length,"ثبت‌شده");
    addCard("سررسیدگذشته",overdue.length,"موعد گذشته");
    addCard("موعد امروز",today.length,"بر اساس زمان دستگاه");
    section.append(cardGrid);
    const list=make("div","alfa-module-record-list");
    items.forEach(item=>{
      const overdueNow=item.next_action_at&&new Date(item.next_action_at)<now;
      const card=make("article","alfa-module-record");
      card.append(make("b","",item.next_action||"پیگیری بدون عنوان"),make("span",overdueNow?"alfa-gap":"",overdueNow?"سررسیدگذشته":(item.next_action_at?formatPersianDate(item.next_action_at):"بدون موعد")));
      card.append(make("p","",["سازمان: "+(accountMap.get(item.account_id)?.account_name||"نامشخص"),"فرصت: "+(opportunityMap.get(item.opportunity_id)?.title||"—"),"مخاطب: "+(item.contact_name||"—"),"کانال: "+(item.channel||"—")].join(" • ")));
      card.append(make("small","", "تعامل: "+formatPersianDate(item.interaction_at)+" • نتیجه: "+(item.outcome||"ثبت نشده")));
      if(item.objection||item.commitment)card.append(make("p","",["مانع: "+(item.objection||"—"),"تعهد: "+(item.commitment||"—")].join(" • ")));
      list.append(card);
    });
    if(!items.length)list.append(make("p","empty-state","پیگیری‌ای ثبت نشده است."));
    section.append(list);
    section.append(make("p","alfa-module-note","اولویت صف از روی موعد واقعی محاسبه می‌شود؛ فیلد اولویت مستقل یا ارسال یادآور خودکار در جدول فعلی وجود ندارد."));
  }else if(key==="alfa.analytics"){
    const opps=rows.alfa_opportunities||[],active=opps.filter(x=>!["won","lost"].includes(x.stage)),won=opps.filter(x=>x.stage==="won").length,lost=opps.filter(x=>x.stage==="lost").length,closed=won+lost;
    const currencies=[...new Set(active.filter(x=>x.estimated_invoice_value!=null).map(x=>x.currency||"بدون ارز"))];
    const weighted=currencies.length>1?"چندارزی":money(active.reduce((sum,x)=>sum+Number(x.estimated_invoice_value||0)*Number(x.probability_percent||0)/100,0),currencies[0]);
    addCard("کل فرصت‌ها",opps.length,"داده واقعی");
    addCard("فرصت‌های باز",active.length,"در قیف");
    addCard("ارزش وزنی",weighted,"بدون تبدیل ارز");
    addCard("نرخ برد",closed?fmt(won/closed*100)+"٪":"—",closed?"برد ÷ فرصت‌های بسته‌شده":"داده بسته‌شده کافی نیست");
    section.append(cardGrid);
    const funnel=make("section","alfa-analytics-block");funnel.append(make("h4","","توزیع مرحله‌ای قیف"));
    const stages=[["research","تحقیق"],["qualification","ارزیابی"],["proposal","پیشنهاد"],["negotiation","مذاکره"],["won","موفق"],["lost","ناموفق"]];
    stages.forEach(([stage,label])=>{
      const n=opps.filter(x=>x.stage===stage).length,row=make("div","alfa-analytics-bar-row");
      row.append(make("span","",label),make("div","alfa-analytics-track"));
      const track=row.querySelector(".alfa-analytics-track"),bar=make("i","");bar.style.width=(opps.length?Math.max(0,n/opps.length*100):0)+"%";track.append(bar);
      row.append(make("b","",fmt(n)));funnel.append(row);
    });
    section.append(funnel);
    const months=new Map();
    opps.forEach(x=>{if(!x.created_at)return;const d=new Date(x.created_at);if(Number.isNaN(d.getTime()))return;const k=new Intl.DateTimeFormat("fa-IR-u-ca-persian",{timeZone:"Asia/Tehran",year:"numeric",month:"long"}).format(d);months.set(k,(months.get(k)||0)+1);});
    const trend=make("section","alfa-analytics-block");trend.append(make("h4","","روند ایجاد فرصت‌ها بر اساس تاریخ ثبت"));
    if(months.size){const max=Math.max(...months.values(),1);[...months.entries()].sort((a,b)=>a[0].localeCompare(b[0])).slice(-6).forEach(([month,n])=>{const row=make("div","alfa-analytics-bar-row");row.append(make("span","",month),make("div","alfa-analytics-track"));const bar=make("i","");bar.style.width=(n/max*100)+"%";row.querySelector(".alfa-analytics-track").append(bar);row.append(make("b","",fmt(n)));trend.append(row);});}
    else trend.append(make("p","empty-state","داده تاریخ‌دار کافی برای محاسبه روند وجود ندارد."));
    section.append(trend);
    const priority=make("section","alfa-analytics-block");priority.append(make("h4","","حساب‌های اولویت‌دار"));
    const priorityRows=rows.alfa_priority_accounts||[];
    priorityRows.slice().sort((a,b)=>Number(b.priority_score||0)-Number(a.priority_score||0)).slice(0,10).forEach(x=>{const row=make("div","alfa-module-record");row.append(make("b","",x.account_name||"حساب بدون نام"),make("span","", "امتیاز "+fmt(x.priority_score)));row.append(make("small","",[(x.city||"شهر نامشخص"),(x.contact_status||"وضعیت نامشخص"),(x.next_action_at?formatPersianDate(x.next_action_at):"بدون موعد")].join(" • ")));priority.append(row);});
    if(!priorityRows.length)priority.append(make("p","empty-state","حساب اولویت‌داری در منبع مجاز برنگشته است."));
    section.append(priority);
    section.append(make("p","alfa-module-note","این نما فقط خواندنی است. نرخ برد فقط از فرصت‌های بسته‌شده محاسبه می‌شود؛ ارزش‌های چندارزی با هم جمع نمی‌شوند. روند بر اساس created_at رکوردهاست."));
  }
  content.append(section);
  return true;
}

function renderTajReportsWorkspace(content,module,workflow,results){
  const rows=Object.fromEntries(results.map(item=>[item.table,Array.isArray(item.result.rows)?item.result.rows:[]]));
  const cafes=rows.cafes||[],visits=rows.visit_reports||[],invoices=rows.invoices||[],followups=rows.customer_followups||[],missions=rows.daily_missions||[],territories=rows.territories||[];
  const cafeMap=new Map(cafes.map(x=>[x.id,x]));
  const toDate=value=>{const d=value?new Date(value):null;return d&&!Number.isNaN(d.getTime())?d:null;};
  const dayKey=value=>{const d=toDate(value);return d?new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Tehran",year:"numeric",month:"2-digit",day:"2-digit"}).format(d):"";};
  const labelDate=value=>{const d=toDate(value);return d?new Intl.DateTimeFormat("fa-IR-u-ca-persian",{timeZone:"Asia/Tehran",day:"numeric",month:"short"}).format(d):"—";};
  const root=make("section","taj-reports-workspace");
  const head=make("div","taj-reports-head");
  head.append(make("span","eyebrow","TAJ • SALES INTELLIGENCE"),make("h3","","داشبورد عملکرد فروش"),make("p","muted","شاخص‌ها از سوابق واقعی و در محدوده دسترسی حساب محاسبه می‌شوند؛ داده ناقص به‌عنوان صفر نمایش داده نمی‌شود."));
  root.append(head);
  const filters=make("div","taj-reports-filters");
  const range=make("div","taj-report-range");
  const periods=[["7","۷ روز"],["30","۳۰ روز"],["90","۹۰ روز"],["all","کل دوره"]];
  let activeRange="30",activeTerritory="";
  const territorySelect=make("select","taj-report-territory");
  territorySelect.append(new Option("همه محدوده‌ها",""));
  territories.slice().sort((a,b)=>String(a.name||"").localeCompare(String(b.name||""),"fa")).forEach(t=>territorySelect.append(new Option(t.name||"محدوده",t.id)));
  filters.append(range,territorySelect);root.append(filters);
  const kpis=make("div","taj-report-kpis");
  const chartGrid=make("div","taj-report-chart-grid");
  const trendDetails=make("details","taj-report-details");
  const territoryDetails=make("details","taj-report-details");
  const activityDetails=make("details","taj-report-details");
  trendDetails.open=false;territoryDetails.open=false;activityDetails.open=false;
  trendDetails.append(make("summary","","روند روزانه ویزیت‌ها"));
  territoryDetails.append(make("summary","","عملکرد محدوده‌ها و وضعیت همکاری"));
  activityDetails.append(make("summary","","آخرین فعالیت‌ها"));
  root.append(kpis,chartGrid,trendDetails,territoryDetails,activityDetails);
  const metric=(label,value,sub,kind="")=>{
    const card=make("article","taj-report-kpi "+kind);
    card.append(make("small","",label),make("strong","",String(value)),make("span","",sub||""));
    return card;
  };
  const barRow=(label,value,max,detail)=>{
    const row=make("div","taj-report-bar-row");
    row.append(make("span","taj-report-bar-label",label),make("div","taj-report-bar-track"));
    const fill=make("i","");fill.style.width=(max?Math.max(0,Math.min(100,value/max*100)):0)+"%";
    row.querySelector(".taj-report-bar-track").append(fill);
    row.append(make("b","",String(fmt(value))),make("small","",detail||""));
    return row;
  };
  const render=()=>{
    const now=new Date();
    const cutoff=activeRange==="all"?null:new Date(now.getTime()-Number(activeRange)*86400000);
    const cafeAllowed=cafe=>!activeTerritory||cafe?.territory_id===activeTerritory;
    const inRange=value=>{const d=toDate(value);return !!d&&(!cutoff||d>=cutoff);};
    const scopedVisits=visits.filter(v=>inRange(v.created_at)&&cafeAllowed({territory_id:v.territory_id||cafeMap.get(v.cafe_id)?.territory_id}));
    const scopedInvoices=invoices.filter(v=>inRange(v.issue_date||v.created_at)&&cafeAllowed(cafeMap.get(v.cafe_id)));
    const scopedFollowups=followups.filter(v=>inRange(v.created_at||v.due_at)&&cafeAllowed(cafeMap.get(v.cafe_id)));
    const openFollowups=scopedFollowups.filter(v=>!["completed","cancelled","closed"].includes(String(v.status||"").toLowerCase()));
    const overdue=openFollowups.filter(v=>{const d=toDate(v.due_at);return d&&d<now;});
    const currencies=[...new Set(scopedInvoices.map(v=>v.currency).filter(Boolean))];
    const revenue=currencies.length>1?"چندارزی":currencies.length===1?new Intl.NumberFormat("fa-IR").format(scopedInvoices.reduce((s,v)=>s+Number(v.total||0),0))+" "+currencies[0]:"—";
    const visitsLabel=scopedVisits.length?fmt(scopedVisits.length):"—";
    kpis.replaceChildren(
      metric("گزارش ویزیت",visitsLabel,scopedVisits.length?"رکورد قابل مشاهده":"داده‌ای در این بازه نیست"),
      metric("فاکتور صادرشده",scopedInvoices.length?fmt(scopedInvoices.length):"—",scopedInvoices.length?"فاکتورهای این بازه":"بدون رکورد"),
      metric("مبلغ فروش",revenue,currencies.length>1?"جمع چند ارز محاسبه نمی‌شود":scopedInvoices.length?"بر اساس مبلغ فاکتور":"بدون داده مالی"),
      metric("پیگیری باز",openFollowups.length?fmt(openFollowups.length):"—",overdue.length?fmt(overdue.length)+" مورد معوق":"بدون پیگیری معوق",overdue.length?"is-warning":"")
    );
    chartGrid.replaceChildren();
    const trend=make("section","taj-report-chart-card");
    trend.append(make("h4","","تعداد ویزیت در ۷ روز اخیر"));
    const dayItems=[];
    for(let i=6;i>=0;i--){const d=new Date(now.getTime()-i*86400000);dayItems.push({key:dayKey(d.toISOString()),label:labelDate(d.toISOString()),count:0});}
    const dayMap=new Map(dayItems.map(x=>[x.key,x]));
    scopedVisits.forEach(v=>{const key=dayKey(v.created_at);if(dayMap.has(key))dayMap.get(key).count++;});
    const maxVisit=Math.max(1,...dayItems.map(x=>x.count));
    dayItems.forEach(x=>trend.append(barRow(x.label,x.count,maxVisit,"")));
    if(!scopedVisits.length)trend.append(make("p","empty-state","برای این بازه و محدوده، گزارش ویزیت قابل‌مشاهده‌ای وجود ندارد."));
    chartGrid.append(trend);
    const funnel=make("section","taj-report-chart-card");
    funnel.append(make("h4","","وضعیت همکاری در گزارش‌ها"));
    const statuses=[["active","همکار"],["prospect","در حال بررسی"],["not_interested","فعلاً نامناسب"],["needs_followup","نیازمند پیگیری"]];
    const statusRows=statuses.map(([key,label])=>({key,label,count:scopedVisits.filter(v=>v.cooperation_status===key).length}));
    const maxStatus=Math.max(1,...statusRows.map(x=>x.count));
    statusRows.forEach(x=>funnel.append(barRow(x.label,x.count,maxStatus,"")));
    if(!scopedVisits.length)funnel.append(make("p","empty-state","هنوز وضعیت همکاری قابل محاسبه نیست."));
    chartGrid.append(funnel);
    trendDetails.replaceChildren(make("summary","","روند روزانه ویزیت‌ها"));
    dayItems.forEach(x=>trendDetails.append(barRow(x.label,x.count,maxVisit,"")));
    territoryDetails.replaceChildren(make("summary","","عملکرد محدوده‌ها و وضعیت همکاری"));
    const territoryCounts=new Map();
    scopedVisits.forEach(v=>{const name=v.territory_name_snapshot||territories.find(t=>t.id===v.territory_id)?.name||cafeMap.get(v.cafe_id)?.neighborhood||"محدوده نامشخص";territoryCounts.set(name,(territoryCounts.get(name)||0)+1);});
    const top=[...territoryCounts.entries()].sort((a,b)=>b[1]-a[1]).slice(0,8);
    if(top.length){const max=Math.max(1,...top.map(x=>x[1]));top.forEach(([name,count])=>territoryDetails.append(barRow(name,count,max,"ویزیت")));}else territoryDetails.append(make("p","empty-state","داده منطقه‌ای کافی وجود ندارد."));
    activityDetails.replaceChildren(make("summary","","آخرین فعالیت‌ها"));
    const activity=[
      ...scopedVisits.map(v=>({kind:"ویزیت",title:v.cafe_name_snapshot||cafeMap.get(v.cafe_id)?.name||"مشتری",detail:v.report_text||v.needs_snapshot||"گزارش ثبت‌شده",date:v.created_at})),
      ...scopedInvoices.map(v=>({kind:"فاکتور",title:"فاکتور "+(v.invoice_number||""),detail:(v.customer_name_snapshot||"مشتری")+" • "+new Intl.NumberFormat("fa-IR").format(Number(v.total||0))+" "+(v.currency||""),date:v.created_at||v.issue_date}))
    ].sort((a,b)=>(toDate(b.date)?.getTime()||0)-(toDate(a.date)?.getTime()||0)).slice(0,10);
    if(activity.length){activity.forEach(item=>{const row=make("article","taj-report-timeline-item");row.append(make("span","taj-report-timeline-kind",item.kind),make("b","",item.title),make("p","",item.detail),make("small","",formatPersianDate(item.date,true)));activityDetails.append(row);});}
    else activityDetails.append(make("p","empty-state","فعالیتی در بازه انتخاب‌شده وجود ندارد."));
  };
  periods.forEach(([value,label])=>{const b=make("button","taj-report-range-button"+(value===activeRange?" is-active":""),label);b.type="button";b.addEventListener("click",()=>{activeRange=value;range.querySelectorAll("button").forEach(x=>x.classList.toggle("is-active",x.dataset.range===value));render();});b.dataset.range=value;range.append(b);});
  territorySelect.addEventListener("change",()=>{activeTerritory=territorySelect.value;render();});
  render();
  content.append(root);
}
function renderOperationalCockpit(content,module,workflow,results){
  const cfg=DOMAIN_WORKSPACE_CONFIG[module.module_key];
  if(!cfg)return;
  const rows=Object.fromEntries(results.map(item=>[item.table,Array.isArray(item.result.rows)?item.result.rows:[]]));
  const section=make("section","domain-operational-cockpit");
  section.dataset.moduleKey=module.module_key;
  const head=make("div","domain-cockpit-head");
  head.append(make("span","domain-cockpit-eyebrow",cfg.eyebrow),make("h3","",""+cfg.title),make("p","",cfg.purpose));
  const status=make("span","domain-cockpit-mode",cfg.readOnly||workflow.write_policy==="read_only"?"تحلیل و مشاهده":"گردش کار با ثبت تأییدمحور");
  head.append(status);section.append(head);
  const metricGrid=make("div","domain-cockpit-metrics");
  cfg.metrics.forEach(([table,label])=>{
    const item=results.find(x=>x.table===table);
    const count=item&&!item.result.error?item.result.total_count??item.result.rows?.length??0:null;
    const card=make("article","domain-cockpit-metric");
    card.append(make("strong","",count===null?"—":new Intl.NumberFormat("fa-IR").format(count)),make("span","",label),make("small","",item?.result.error?"خطای خواندن":item?"داده زنده":"منبع در این گردش کار تعریف نشده"));
    metricGrid.append(card);
  });
  section.append(metricGrid);
  const metricValues=cfg.metrics.map(([table,label])=>{
    const item=results.find(x=>x.table===table);
    const count=item&&!item.result.error?(item.result.total_count??item.result.rows?.length??0):null;
    return {table,label,count,error:!!item?.result.error};
  });
  const metricDetails=make("details","domain-cockpit-visuals");
  metricDetails.append(make("summary","","مقایسه شاخص‌های واقعی"));
  const validMetrics=metricValues.filter(x=>x.count!==null);
  const maxMetric=Math.max(1,...validMetrics.map(x=>x.count));
  validMetrics.forEach(item=>{
    const row=make("div","domain-cockpit-visual-row");
    row.append(make("span","",item.label),make("div","domain-cockpit-visual-track"));
    const fill=make("i","");fill.style.width=(item.count/maxMetric*100)+"%";
    row.querySelector(".domain-cockpit-visual-track").append(fill);
    row.append(make("b","",new Intl.NumberFormat("fa-IR").format(item.count)));
    metricDetails.append(row);
  });
  if(!validMetrics.length)metricDetails.append(make("p","empty-state","شاخص قابل‌محاسبه در منابع مجاز وجود ندارد."));
  section.append(metricDetails);
  const events=(rows.operation_events||[]).slice().sort((a,b)=>String(b.occurred_at||"").localeCompare(String(a.occurred_at||""))).slice(0,8);
  const activityDetails=make("details","domain-cockpit-activity");
  activityDetails.append(make("summary","","آخرین رویدادهای ثبت‌شده"));
  if(events.length){
    events.forEach(event=>{
      const item=make("article","domain-cockpit-event");
      item.append(make("b","",event.event_type||event.stage_key||"رویداد عملیاتی"),make("span","",event.result_status||"ثبت‌شده"),make("small","",String(event.module_key||module.module_key)+" • "+formatPersianDate(event.occurred_at,true)));
      activityDetails.append(item);
    });
  }else activityDetails.append(make("p","empty-state","رویداد عملیاتی قابل‌مشاهده‌ای در این بازه وجود ندارد."));
  section.append(activityDetails);
  const stages=make("div","domain-cockpit-stages");
  stages.append(make("h4","","مسیر اجرای تخصصی"));
  const list=make("ol","domain-cockpit-stage-list");
  cfg.stages.forEach((stage,index)=>{
    const li=make("li","domain-cockpit-stage");
    li.append(make("span","domain-cockpit-stage-number",String(index+1).padStart(2,"0")),make("span","",stage));
    list.append(li);
  });
  stages.append(list);section.append(stages);
  const actions=make("div","domain-cockpit-actions");
  const entryTable=cfg.entry||workflow.workflow?.operational_contract?.entry_table||"";
  if(entryTable&&!cfg.readOnly&&workflow.write_policy==="confirm"){
    const primary=make("button","domain-cockpit-primary","رفتن به عملیات ثبت");
    primary.type="button";
    primary.addEventListener("click",()=>{
      const target=content.querySelector('[data-entry-table="'+entryTable+'"]')||content.querySelector('[data-table-name="'+entryTable+'"]');
      if(target){target.scrollIntoView({behavior:"smooth",block:"center"});target.classList.add("domain-cockpit-target");setTimeout(()=>target.classList.remove("domain-cockpit-target"),1300);}
      else showMessage("فرم عملیاتی این بخش به دلیل نبود سازمان یا داده مرجع در حالت ثبت فعال نیست.");
    });
    actions.append(primary);
  }
  const source=make("button","domain-cockpit-secondary","مشاهده منابع و سوابق");
  source.type="button";
  source.addEventListener("click",()=>{
    const target=content.querySelector(".data-table-card");
    if(target)target.scrollIntoView({behavior:"smooth",block:"start"});
    else showMessage("برای این بخش جدول منبع قابل نمایش وجود ندارد.");
  });
  actions.append(source);
  const related=Array.isArray(workflow.workflow?.specialized_flow?.related_modules)?workflow.workflow.specialized_flow.related_modules:[];
  [...new Set(related)].slice(0,4).forEach(key=>{
    const target=state.modules.find(x=>x.module_key===key&&x.is_enabled);
    if(!target||target.module_key===module.module_key)return;
    const b=make("button","domain-cockpit-link","ارتباط: "+(target.title||key));
    b.type="button";
    b.addEventListener("click",()=>openModule(target));
    actions.append(b);
  });
  section.append(actions);
  const pdfGroup=make("div","domain-cockpit-pdf");
  cfg.metrics.forEach(([table,label])=>{
    const sourceRows=rows[table]||[];
    const orgId=sourceRows.find(row=>row.organization_id)?.organization_id;
    if(orgId&&sourceRows.length&&PDF_SECTION_TABLES.has(table)){
      const exportButton=make("button","ghost section-pdf-button","PDF شاخص: "+label);exportButton.type="button";
      const note=make("p","data-meta section-pdf-message","");
      exportButton.addEventListener("click",()=>generateSectionPdf(module,table,orgId,exportButton,note));
      pdfGroup.append(exportButton,note);
    }
  });
  if(pdfGroup.childElementCount)section.append(pdfGroup);
  const rules=workflow.workflow?.specialized_flow?.validation_rules||[];
  if(rules.length){
    const checks=make("div","domain-cockpit-guards");
    checks.append(make("h4","","دروازه‌های کنترل کیفیت"));
    const ul=make("ul","");
    rules.slice(0,5).forEach(rule=>ul.append(make("li","",rule)));
    checks.append(ul);section.append(checks);
  }
  content.append(section);
}

function applyModuleBackdrop(module, workflow) {
  const presentation = workflow?.workflow?.ui_presentation || workflow?.ui_presentation || {};
  const requestedPhoto = presentation.background_image || moduleArt(module)[2];
  const photoIsBundled = typeof requestedPhoto === "string" && (/^\.\/assets\//.test(requestedPhoto) || /^\/assets\//.test(requestedPhoto));
  const panel = $("module-panel");
  panel.classList.add("has-module-backdrop");
  // Only bundled local images are loaded. External metadata URLs are intentionally ignored
  // until the user's uploaded visual assets have been copied into the app package.
  panel.style.setProperty("--module-backdrop-image", photoIsBundled ? 'url("' + requestedPhoto + '")' : "none");
  panel.dataset.backgroundAssetStatus = photoIsBundled ? "bundled" : "pending-local-asset";
  panel.style.setProperty("--module-accent", presentation.accent || "#9dffcf");
  panel.dataset.visualKey = module.module_key;
  panel.dataset.workspacePattern = presentation.workspace_pattern || "profile_workbench";
}

function renderSpecializedFlow(content, module, workflow) {
  const flow = workflow.workflow?.specialized_flow || workflow.specialized_flow || {};
  const workflowStages = Array.isArray(workflow.workflow?.stages) ? workflow.workflow.stages : [];
  if ((!flow || flow.contract_version !== "1.0.0") && !workflowStages.length) return;
  const section = make("section", "specialized-flow");
  section.dataset.moduleKey = module.module_key;
  const heading = make("div", "specialized-flow-heading");
  heading.append(
    make("div", "specialized-flow-kicker", "SPECIALIZED WORKFLOW"),
    make("h3", "specialized-flow-title", "گردش‌کار تخصصی"),
    make("p", "specialized-flow-purpose", safeText(flow.purpose))
  );
  section.append(heading);

  const policyText = workflow.write_policy === "read_only"
    ? "این زیرماژول فقط خواندنی است؛ هیچ تغییری در داده‌ها ثبت نمی‌شود."
    : "سیاست ثبت تأییدمحور است؛ هر تغییر ابتدا پیش‌نمایش می‌شود و بدون تأیید نهایی ذخیره نخواهد شد.";
  section.append(make("p", "specialized-flow-policy", policyText));

  const sequence = Array.isArray(flow.execution_sequence) ? flow.execution_sequence : [];
  const stageDefinitions = workflowStages.length > 1 ? workflowStages :
    (sequence.length ? sequence.map((label,index)=>({id:"sequence_"+(index+1),label,interaction:"in_place"})) : workflowStages);
  const usesSequenceAsStages = workflowStages.length <= 1 && sequence.length > 1;
  if (stageDefinitions.length) {
    const navigator = make("section","workflow-stage-navigator");
    navigator.append(make("h4","","مسیر عملیاتی این زیرماژول"));
    const rail = make("div","workflow-stage-rail");
    const detail = make("div","workflow-stage-detail");
    const detailTitle = make("b","","");
    const detailText = make("p","","");
    const detailMeta = make("small","","");
    const controls = make("div","workflow-stage-controls");
    const jump = make("button","ghost workflow-stage-jump","رفتن به بخش مرتبط");
    jump.type="button";
    const next = make("button","primary workflow-stage-next","مرحله بعد");
    next.type="button";
    controls.append(jump,next);
    detail.append(detailTitle,detailText,detailMeta,controls);
    let activeStage = 0;
    const stageButtons = stageDefinitions.map((stage,index)=>{
      const button=make("button","workflow-stage-chip");
      button.type="button";
      button.append(make("small","","مرحله "+String(index+1).padStart(2,"0")),make("b","",stage.label||stage.id||("مرحله "+(index+1))));
      button.addEventListener("click",()=>selectStage(index));
      rail.append(button);
      return button;
    });
    function stageTarget(stage) {
      const id=String(stage.id||"").toLowerCase();
      const entry=workflow.workflow?.operational_contract?.entry_table;
      const byEntry=entry ? Array.from(content.querySelectorAll("[data-entry-table]")).find(el=>el.dataset.entryTable===entry) : null;
      const cards=Array.from(content.querySelectorAll(".data-table-card"));
      if(/history|archive|timeline/.test(id)) {
        const preferred=cards.find(el=>/visit_reports|invoices|product_price_versions|operation_events|customer_followups/.test(el.dataset.tableName||""));
        return preferred || content.querySelector(".crm-history-panel") || cards[0] || null;
      }
      if(/new_visit|visit_report|area|date_area|route|stop/.test(id)) return content.querySelector(".crm-area-panel,.crm-rows-panel,.operational-workspace") || byEntry || null;
      if(/customer|profile|contact|account/.test(id)) return content.querySelector(".record-profile-grid,.crm-history-panel") || byEntry || cards[0] || null;
      if(/draft|review|confirm|finalize|save|edit|items|quote_lines|need_capture|income_expense|checkin|study_session|log/.test(id)) return content.querySelector(".operational-workspace,.crm-rows-panel,.crm-review") || byEntry || null;
      if(/browse|overview|list|directory|filters|goals|plan|today|opportunity|supplier/.test(id)) return byEntry || cards[0] || content.querySelector(".domain-operational-cockpit") || null;
      return byEntry || content.querySelector(".domain-operational-cockpit") || cards[0] || null;
    }
    function selectStage(index) {
      activeStage=Math.max(0,Math.min(index,stageDefinitions.length-1));
      stageButtons.forEach((button,i)=>button.classList.toggle("is-active",i===activeStage));
      const stage=stageDefinitions[activeStage]||{};
      detailTitle.textContent=stage.label||stage.id||"مرحله";
      const from=Math.floor(activeStage*sequence.length/Math.max(1,stageDefinitions.length));
      const to=Math.max(from+1,Math.floor((activeStage+1)*sequence.length/Math.max(1,stageDefinitions.length)));
      const mapped=sequence.slice(from,to);
      detailText.textContent=mapped.length?mapped.join(" • "):(stage.description||"این مرحله بر اساس گردش‌کار ثبت‌شده انتخاب شده است؛ تغییر داده فقط در فرم مجاز و پس از تأیید نهایی انجام می‌شود.");
      detailMeta.textContent=stage.interaction==="final_confirmation"?"دروازه تأیید نهایی — هیچ تغییری بدون اقدام صریح کاربر ذخیره نمی‌شود.":"ناوبری محلی؛ انتخاب مرحله به‌تنهایی هیچ داده‌ای را تغییر نمی‌دهد.";
      const target=stageTarget(stage);
      jump.disabled=!target;
      jump.textContent=target?"رفتن به بخش مرتبط":"بخش اجرایی هنوز در این صفحه در دسترس نیست";
      next.disabled=activeStage===stageDefinitions.length-1;
    }
    jump.addEventListener("click",()=>{
      const target=stageTarget(stageDefinitions[activeStage]||{});
      if(!target)return;
      target.scrollIntoView({behavior:"smooth",block:"center"});
      target.classList.add("workflow-stage-target");
      setTimeout(()=>target.classList.remove("workflow-stage-target"),1500);
    });
    next.addEventListener("click",()=>selectStage(activeStage+1));
    navigator.append(rail,detail);
    section.append(navigator);
    selectStage(0);
  }

  const stages = usesSequenceAsStages ? [] : sequence;
  if (stages.length) {
    const block = make("div", "specialized-flow-block");
    block.append(make("h4", "", "مراحل اجرا"));
    const list = make("ol", "specialized-flow-steps");
    stages.forEach(stage => list.append(make("li", "", stage)));
    block.append(list);
    section.append(block);
  }

  const grid = make("div", "specialized-flow-grid");
  const addListBlock = (title, items, className) => {
    if (!Array.isArray(items) || !items.length) return;
    const block = make("div", "specialized-flow-block " + (className || ""));
    block.append(make("h4", "", title));
    const list = make("ul", "specialized-flow-list");
    items.forEach(item => list.append(make("li", "", item)));
    block.append(list);
    grid.append(block);
  };
  addListBlock("کنترل‌های تخصصی", flow.validation_rules, "is-validation");
  addListBlock("خروجی‌های مورد انتظار", flow.outputs, "is-output");
  if (grid.childElementCount) section.append(grid);

  const related = Array.isArray(flow.related_modules) ? flow.related_modules : [];
  if (related.length) {
    const block = make("div", "specialized-flow-block specialized-flow-related");
    block.append(make("h4", "", "ارتباط با زیرماژول‌های مرتبط"));
    const links = make("div", "specialized-flow-links");
    related.forEach(key => {
      const target = state.modules.find(item => item.module_key === key && item.is_enabled);
      if (!target || target.module_key === module.module_key) return;
      const button = make("button", "workflow-link", target.title || key);
      button.type = "button";
      button.addEventListener("click", () => {
        const hasChildren = state.modules.some(item => item.parent_key === target.module_key && item.is_enabled);
        if (hasChildren) renderModules(target);
        else openModule(target);
      });
      links.append(button);
    });
    if (links.childElementCount) {
      block.append(links);
      section.append(block);
    }
  }
  content.append(section);
}

async function openModule(module) {
  if (state.accessProfile === "taj_operator" && module.module_key !== "taj" && !module.module_key.startsWith("taj.")) {
    showMessage("دسترسی این زیرماژول برای حساب فعلی مجاز نیست.");
    return;
  }
  document.querySelector(".command-dock")?.classList.add("hidden");
  $("root-grid").classList.add("hidden");
  $("app-view").classList.remove("dashboard-root-view");
  $("module-panel").dataset.moduleKey = module.module_key;
  $("module-panel").classList.remove("hidden");
  const content = $("module-content");
  content.replaceChildren();
  const loading = make("div", "loading", "در حال خواندن جداول منبع با نشست کاربر…");
  content.append(loading);
  $("module-title").textContent = module.title || module.module_key;
  const parent = state.modules.find(m => m.module_key === module.parent_key);
  const backButton = make("button", "ghost orbit-back", "← بازگشت یک مرحله");
  backButton.type = "button";
  backButton.addEventListener("click", () => {
    state.requestId++;
    if (parent) renderModules(parent);
    else {
      $("module-panel").classList.add("hidden");
      showRootChoices();
      $("root-grid").scrollIntoView({ behavior: "smooth", block: "center" });
    }
  });
  content.append(backButton);
  const workflow = state.workflows.find(w => w.module_key === module.module_key);
  if (!workflow) {
    content.append(make("p", "message", "برای این زیرپنل Workflow فعال پیدا نشد."));
    return;
  }
  applyModuleBackdrop(module, workflow);
  const policyLabel = workflow.write_policy === "read_only" ? "فقط خواندنی" : "ثبت با تأیید نهایی";
  const contractVersion = workflow.workflow?.specialized_flow?.contract_version || workflow.specialized_flow?.contract_version || "بدون قرارداد تخصصی";
  $("module-subtitle").textContent = "Workflow v" + workflow.workflow_version + " • قرارداد " + contractVersion + " • سیاست: " + policyLabel;
  renderSpecializedFlow(content, module, workflow);

  const sourceTables = Array.isArray(workflow.source_tables) ? workflow.source_tables : [];
  if (!sourceTables.length) {
    content.append(make("p", "empty-state", "برای این Workflow جدول منبع ثبت نشده است؛ راهنمای تخصصی بالا در دسترس است."));
    return;
  }
  const requestId = ++state.requestId;
  const results = [];
  for (let offset = 0; offset < sourceTables.length; offset += 6) {
    const batch = await Promise.all(sourceTables.slice(offset, offset + 6).map(async table => {
      try {
        const result = await api({ action: "read", module_key: module.module_key, table, limit: table === "taj_neighborhood_catalog" ? 500 : 50, offset: 0, order_by: table === "taj_neighborhood_catalog" ? "canonical_name" : undefined });
        return { table, result };
      } catch (error) {
        return { table, result: { error: error.message, code: error.code || "" } };
      }
    }));
    results.push(...batch);
  }
  if (requestId !== state.requestId) return;
  content.replaceChildren(backButton);
  renderSpecializedFlow(content, module, workflow);
  const summary = make("div", "read-summary");
  const okCount = results.filter(x => !x.result.error).length;
  const emptyCount = results.filter(x => !x.result.error && (x.result.total_count ?? 0) === 0).length;
  const errorCount = results.filter(x => x.result.error).length;
  summary.append(
    make("b", "", "نتیجه خواندن زنده"),
    make("span", "", "موفق: " + okCount + " • خالی: " + emptyCount + " • خطا: " + errorCount),
    make("small", "", "زمان دریافت: " + new Date().toLocaleString("fa-IR",{timeZone:"Asia/Tehran",calendar:"persian",numberingSystem:"arabext"}))
  );
  content.append(summary);
  renderOperationalCockpit(content,module,workflow,results);
  const requiredTables = workflow.workflow?.specialized_flow?.required_source_tables || [];
  const requiredFailures = requiredTables.filter(table => !results.some(item => item.table === table && !item.result.error));
  const workflowReady = requiredTables.length ? requiredFailures.length === 0 : errorCount === 0;
  if (!workflowReady) {
    const blocked = make("section","workflow-read-warning");
    blocked.append(make("b","","بخشی از منابع ضروری در دسترس نیست"));
    blocked.append(make("p","","فرم‌های ثبت تا زمان دسترسی کامل به منابع ضروری قفل می‌مانند؛ نمایش سوابق و جداول سالم ادامه دارد."));
    if (requiredFailures.length) blocked.append(make("small","", "منابع ضروری ناموفق: " + requiredFailures.join("، ")));
    content.append(blocked);
  }
  if (module.module_key === "growth.learning" && workflowReady) {
    renderGrowthLearningWorkspace(content,module,results);
    for (const item of results) content.append(renderReadTable(item.table,item.result,module,workflow,results));
  }
  else if (module.module_key === "taj.crm" && workflowReady) createCrmWorkspace(content, module, results);
  else if (module.module_key === "taj.reports" && workflowReady) { renderTajReportsWorkspace(content,module,workflow,results); for (const item of results) content.append(renderReadTable(item.table,item.result,module,workflow,results)); }
  else if (module.module_key === "taj.products" && workflowReady) { createProductsWorkspace(content, module, results); for (const item of results) if (item.table !== "organizations") content.append(renderReadTable(item.table,item.result,module,workflow,results)); }
  else if (module.module_key === "alfa.opportunities" && workflowReady) {
    renderAlfaOpportunitiesWorkspace(content,module,workflow,results);
    const allowedForms=(workflow.workflow?.operational_contract?.write_tables||[]).filter(table=>OPERATIONAL_FORMS[table]);
    for(const table of allowedForms){const scoped={...workflow,workflow:{...workflow.workflow,operational_contract:{...workflow.workflow.operational_contract,entry_table:table}}};createOperationalWorkspace(content,module,scoped,results);}
    for (const item of results) content.append(renderReadTable(item.table,item.result,module,workflow,results));
  }
  else if (module.module_key === "alfa.accounts" && workflowReady) {
    renderAlfaAccountsWorkspace(content,module,workflow,results);
    const allowedForms=(workflow.workflow?.operational_contract?.write_tables||[]).filter(table=>OPERATIONAL_FORMS[table]);
    for(const table of allowedForms){
      const scoped={...workflow,workflow:{...workflow.workflow,operational_contract:{...workflow.workflow.operational_contract,entry_table:table}}};
      createOperationalWorkspace(content,module,scoped,results);
    }
    for (const item of results) content.append(renderReadTable(item.table,item.result,module,workflow,results));
  }
  else if (module.module_key.startsWith("alfa.") && !["alfa.accounts","alfa.opportunities"].includes(module.module_key) && workflowReady) {
    renderAlfaAdditionalWorkspace(content,module,results);
    const allowedForms=(workflow.workflow?.operational_contract?.write_tables||[]).filter(table=>OPERATIONAL_FORMS[table]);
    for(const table of allowedForms){
      const scoped={...workflow,workflow:{...workflow.workflow,operational_contract:{...workflow.workflow.operational_contract,entry_table:table}}};
      createOperationalWorkspace(content,module,scoped,results);
    }
    for (const item of results) content.append(renderReadTable(item.table,item.result,module,workflow,results));
  }
  else if (workflow.write_policy === "confirm" && workflowReady) {
    const allowedForms=(workflow.workflow?.operational_contract?.write_tables||[]).filter(table=>OPERATIONAL_FORMS[table]&&table!=="visit_reports");
    let rendered=false;
    for(const table of allowedForms){
      const scoped={...workflow,workflow:{...workflow.workflow,operational_contract:{...workflow.workflow.operational_contract,entry_table:table}}};
      rendered=createOperationalWorkspace(content,module,scoped,results)||rendered;
    }
    if(!rendered) for(const item of results) content.append(renderReadTable(item.table,item.result,module,workflow,results));
    else for(const item of results) if(item.table!=="organizations") content.append(renderReadTable(item.table,item.result,module,workflow,results));
  }
  else for (const item of results) content.append(renderReadTable(item.table, item.result,module,workflow,results));
  if (errorCount) showMessage("برخی جداول با محدودیت دسترسی یا خطای خواندن مواجه شدند؛ خطاها جداگانه مشخص شده‌اند.");
  else showMessage("");
}

async function loadDashboard({forceRefresh=false} = {}) {
  setConnection("در حال بررسی نشست و ساختار");
  showMessage("");
  let result=null;
  if(!forceRefresh){
    try{
      const cached=localStorage.getItem(REGISTRY_CACHE_KEY);
      if(cached){
        const parsed=JSON.parse(cached);
        if(parsed.version===REGISTRY_CACHE_KEY && Array.isArray(parsed.modules) && Array.isArray(parsed.workflows)) result={modules:parsed.modules,workflows:parsed.workflows,ready:true,table_checks:[]};
      }
    }catch(error){ try{localStorage.removeItem(REGISTRY_CACHE_KEY);}catch{} }
  }
  if(!result){
    result=await api({action:"bootstrap"});
    if(!Array.isArray(result.modules)||!Array.isArray(result.workflows)) throw new Error("پاسخ bootstrap ناقص است.");
    try{localStorage.setItem(REGISTRY_CACHE_KEY,JSON.stringify({version:REGISTRY_CACHE_KEY,cached_at:new Date().toISOString(),modules:result.modules,workflows:result.workflows}));}
    catch(error){console.warn("ذخیرهٔ ساختار در حافظهٔ محلی ناموفق بود:",error);}
  }
  if(!Array.isArray(result.modules)||!Array.isArray(result.workflows)) throw new Error("نسخهٔ ذخیره‌شدهٔ ساختار داشبورد معتبر نیست.");
  state.bootstrap=result;
  state.modules=result.modules.filter(m=>m.is_enabled);
  state.workflows=result.workflows.filter(w=>w.is_enabled);
  const roots=rootModules().map(m=>m.module_key);
  const expectedVisibleRoots=state.accessProfile==="taj_operator"?["taj"]:EXPECTED_ROOTS;
  const validRoots=roots.length===expectedVisibleRoots.length&&expectedVisibleRoots.every(k=>roots.includes(k));
  if(!validRoots) throw new Error("ساختار ریشه با چهار ماژول TAJ، ALFA، GROWTH و SMART تطبیق ندارد.");
  renderRoots();
  registerCurrentDeviceForActiveOrganizations().catch(()=>{});
  const checks=result.table_checks||[];
  const knownStatuses=new Set(["ok","empty","rls_filtered","rls_filtered_empty","empty_or_rls_filtered"]);
  const tableErrors=checks.filter(t=>!knownStatuses.has(t.status));
  const emptyCount=checks.filter(t=>t.status==="empty"||t.status==="empty_or_rls_filtered").length;
  const rlsLimitedCount=checks.filter(t=>t.status==="rls_filtered"||t.status==="rls_filtered_empty").length;
  if(result.ready===true&&tableErrors.length===0){
    setConnection("ساختار نسخه از حافظهٔ محلی",true);
    showMessage("ساختار و گردش‌کار این نسخه از حافظهٔ محلی بارگذاری شد؛ سوابق عملیاتی هنگام ورود به هر پنل با نشست کاربر خوانده می‌شوند. وضعیت اولیهٔ جدول‌ها: خالی "+emptyCount+" • محدود به RLS "+rlsLimitedCount+".");
  }else{
    setConnection("ساختار محلی؛ وضعیت اولیه ناقص",false);
    showMessage("ساختار نسخه بارگذاری شد، اما بررسی اولیهٔ جدول‌ها "+tableErrors.length+" خطا داشته است. سوابق عملیاتی همچنان با نشست کاربر و RLS خوانده می‌شوند.");
  }
}

$("login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = $("login-form").querySelector("button[type=submit]");
  const message = $("login-message");
  const email = $("email").value.trim();
  if (!email) { message.textContent = "ایمیل حساب را وارد کن."; $("email").focus(); return; }
  button.disabled = true;
  button.textContent = "در حال ارسال لینک…";
  message.textContent = "";
  try {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: new URL("./", window.location.href).href, shouldCreateUser: false }
    });
    if (error) throw error;
    message.textContent = "لینک ورود به ایمیل ارسال شد. صندوق ورودی و پوشه هرزنامه را بررسی کن؛ لینک فقط برای حساب موجود است.";
  } catch (error) {
    message.textContent = "ارسال لینک ورود ناموفق بود: " + (error.message || "خطای ناشناخته");
    setConnection("ارسال لینک ناموفق");
  } finally {
    button.disabled = false;
    button.innerHTML = 'ارسال لینک ورود <span>←</span>';
  }
});

$("logout").addEventListener("click", async () => {
  await supabase.auth.signOut();
  showLogin();
});
$("back-home").addEventListener("click", () => {
  state.requestId++;
  $("module-panel").classList.add("hidden");
  $("root-grid").classList.remove("hidden","selected-root-view");
  $("root-grid").scrollIntoView({ behavior: "smooth", block: "start" });
});

async function refreshTajOperatorInviteControl(session) {
  const button=$("taj-operator-invite");
  if(!button)return;
  button.classList.add("hidden");
  state.isOrgOwner=false;
  if(!session?.user?.id || session.user.app_metadata?.dashboard_role==="taj_operator")return;
  const {data,error}=await supabase.from("organization_members")
    .select("role,status")
    .eq("user_id",session.user.id)
    .eq("role","owner")
    .eq("status","active")
    .limit(1);
  if(error) return;
  state.isOrgOwner=Array.isArray(data)&&data.length>0;
  if(state.isOrgOwner)button.classList.remove("hidden");
}

$("taj-operator-invite").addEventListener("click",async()=>{
  const button=$("taj-operator-invite");
  if(!state.session||!state.isOrgOwner)return;
  if(!window.confirm("دعوت‌نامه ورود با دسترسی محدود به TAJ برای Zahramirsaeedi82@gmail.com ارسال شود؟"))return;
  button.disabled=true;
  const previous=button.textContent;
  button.textContent="در حال ارسال دعوت‌نامه…";
  try{
    const {data,error}=await supabase.functions.invoke("alfa-taj-operator-invite",{body:{action:"invite"}});
    if(error)throw error;
    if(data?.error)throw new Error(data.error);
    showMessage(data?.message||"درخواست دعوت اجرا شد؛ وضعیت را بررسی کن.");
    button.textContent=data?.status==="invitation_sent"?"دعوت‌نامه ارسال شد":"همگام‌سازی حساب انجام شد";
  }catch(error){
    showMessage("ارسال دعوت‌نامه ناموفق بود: "+(error.message||"خطای نامشخص"));
    button.textContent=previous;
  }finally{
    button.disabled=false;
  }
});

let authLoadInProgress = false;
supabase.auth.onAuthStateChange((event, session) => {
  if (!session) { showLogin(); return; }
  showApp(session);
  if (event === "SIGNED_IN" && !authLoadInProgress) {
    authLoadInProgress = true;
    queueMicrotask(() => loadDashboard().catch(error => {
      showMessage("بارگذاری داشبورد ناموفق بود: " + error.message);
      setConnection("خطای API / Bootstrap");
    }).finally(() => { authLoadInProgress = false; }));
  }
});

const { data: initial, error: initialError } = await supabase.auth.getSession();
if (initialError) {
  showLogin();
  showMessage("خواندن نشست ناموفق بود: " + initialError.message);
} else if (initial.session) {
  showApp(initial.session);
  try { await loadDashboard(); }
  catch (error) { showMessage("بارگذاری داشبورد ناموفق بود: " + error.message); setConnection("خطای API / Bootstrap"); }
} else {
  showLogin();
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}
