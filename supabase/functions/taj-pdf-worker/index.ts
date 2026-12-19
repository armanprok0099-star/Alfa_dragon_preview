import pdfMakeModule from "npm:pdfmake-rtl@2.1.2";
import CairoModule from "npm:pdfmake-rtl@2.1.2/fonts/Cairo.js";
import { createClient } from "npm:@supabase/supabase-js@2.95.0";

const pdfMake: any = (pdfMakeModule as any).default ?? pdfMakeModule;
const Cairo: any = (CairoModule as any).default ?? CairoModule;
pdfMake.addFonts(Cairo);

const corsHeaders = {
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-worker-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};

const TYPE_LABELS: Record<string, string> = {
  cafe: "پرونده مشتری",
  customer_contact: "اطلاعات رابط مشتری",
  customer_followup: "برگه پیگیری مشتری",
  territory: "محدوده جغرافیایی",
  product: "شناسنامه محصول",
  product_price: "برگه قیمت محصول",
  daily_mission: "گزارش مأموریت روزانه",
  invoice: "فاکتور فروش",
  visit_report: "گزارش ویزیت",
  operational_mission: "گزارش مأموریت عملیاتی",
  growth_day: "گزارش روز رشد فردی",
  growth_action: "گزارش اقدام رشد فردی",
  daily_task: "گزارش وظیفه روزانه",
  section_report: "گزارش بخش عملیاتی",
};

const FIELD_LABELS: Record<string, string> = {
  name: "نام", address: "نشانی", neighborhood: "محله", city: "شهر",
  phone: "تلفن", email: "ایمیل", status: "وضعیت", notes: "یادداشت",
  full_name: "نام و نام خانوادگی", role_title: "سمت", contact_role: "نقش ارتباطی",
  is_primary: "رابط اصلی", is_decision_maker: "تصمیم‌گیرنده",
  group_code: "گروه محصول", product_type: "نوع محصول", sku: "کد محصول",
  species: "گونه", origin_name: "خاستگاه", origin_country: "کشور مبدأ",
  arabica_percent: "درصد عربیکا", robusta_percent: "درصد روبوستا",
  grade: "گرید", default_unit: "واحد پیش‌فرض", description: "شرح",
  price_label: "عنوان قیمت", unit: "واحد", currency: "واحد پول",
  price: "مبلغ", effective_from: "تاریخ شروع اعتبار", effective_to: "تاریخ پایان اعتبار",
  is_current: "قیمت جاری", mission_date: "تاریخ مأموریت",
  territory_name_snapshot: "محدوده مأموریت", north_boundary: "مرز شمالی",
  south_boundary: "مرز جنوبی", east_boundary: "مرز شرقی", west_boundary: "مرز غربی",
  route_notes: "یادداشت مسیر", stop_number: "شماره توقف", stop_type: "نوع توقف",
  cafe_name_snapshot: "نام مشتری", manager_name_snapshot: "نام مدیر",
  phone_snapshot: "تلفن ثبت‌شده", address_snapshot: "نشانی ثبت‌شده",
  needs_snapshot: "نیازهای مشتری", report_text: "شرح گزارش",
  visit_number: "شماره ویزیت", follow_up_at: "زمان پیگیری",
  customer_name_snapshot: "نام مشتری", invoice_number: "شماره فاکتور",
  issue_date: "تاریخ صدور", delivery_date: "تاریخ تحویل",
  subtotal: "جمع جزء", discount: "تخفیف", tax: "مالیات", total: "مبلغ نهایی",
  quantity: "تعداد / مقدار", unit_price: "قیمت واحد", line_total: "جمع ردیف",
  title: "عنوان", allocated_minutes: "زمان اختصاص‌یافته (دقیقه)",
  required_items: "موارد موردنیاز", expected_achievements: "دستاوردهای مورد انتظار",
  started_at: "زمان شروع", deadline_at: "مهلت", finished_at: "زمان پایان",
  actual_duration_seconds: "مدت واقعی (ثانیه)", result_text: "نتیجه",
  achieved_items: "موارد انجام‌شده", remaining_items: "موارد باقی‌مانده",
  needs_followup: "نیازمند پیگیری", growth_date: "تاریخ رشد",
  jalali_date: "تاریخ شمسی", challenge_day: "روز چالش",
  daily_progress_percent: "درصد پیشرفت روزانه", reflection: "بازتاب روزانه",
  details: "جزئیات", category: "دسته‌بندی", is_completed: "انجام شده",
  scheduled_at: "زمان برنامه‌ریزی‌شده", completed_at: "زمان تکمیل",
  due_at: "موعد پیگیری", created_at: "زمان ثبت", updated_at: "آخرین ویرایش",
  finalized_at: "زمان نهایی‌سازی",
  source_module: "ماژول مبدأ", source_submodule: "زیرماژول مبدأ",
  source_record_type: "نوع رکورد مبدأ", completion_outcome: "نتیجه تأییدشده",
  completion_confirmed_at: "زمان تأیید نتیجه", assigned_to: "مسئول مأموریت",
  planned_start_at: "زمان شروع برنامه‌ریزی‌شده", start_reminder_sent_at: "زمان ارسال یادآوری شروع",
  expected_decision_date: "تاریخ تصمیم مورد انتظار", next_action_at: "زمان اقدام بعدی",
  quote_valid_until: "اعتبار استعلام تا", validity_until: "اعتبار پیشنهاد تا",
  primary_contact_name: "نام مخاطب اصلی", primary_contact_role: "سمت مخاطب اصلی",
  primary_contact_phone: "تلفن مخاطب اصلی", primary_contact_email: "ایمیل مخاطب اصلی",
};

const TABLES: Record<string, string> = {
  cafe: "cafes", customer_contact: "customer_contacts", territory: "territories",
  product: "products", product_price: "product_price_versions",
  daily_mission: "daily_missions", invoice: "invoices",
  visit_report: "visit_reports", operational_mission: "operational_missions",
  growth_day: "growth_days", growth_action: "growth_actions", daily_task: "daily_tasks",
  customer_followup: "customer_followups",
  section_report: "generated_documents",
};

function fa(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "بله" : "خیر";
  if (Array.isArray(value)) return value.map((v) => String(v)).join("، ");
  if (typeof value === "object") return JSON.stringify(value);
  const raw=String(value);
  if (/^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(raw)) {
    const date=new Date(raw.length===10 ? raw+"T12:00:00+03:30" : raw);
    if(!Number.isNaN(date.getTime())) {
      const options: Intl.DateTimeFormatOptions={timeZone:"Asia/Tehran",calendar:"persian",numberingSystem:"arabext",year:"numeric",month:"2-digit",day:"2-digit"};
      if(raw.includes("T")){options.hour="2-digit";options.minute="2-digit";options.hourCycle="h23";}
      return new Intl.DateTimeFormat("fa-IR-u-ca-persian",options).format(date);
    }
  }
  return raw.replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
}

function displayRows(obj: Record<string, unknown>, omit: string[] = []) {
  return Object.entries(obj)
    .filter(([key, value]) => !omit.includes(key) && value !== null && value !== "" &&
      !["id", "cafe_id", "territory_id", "product_id", "mission_id", "mission_stop_id",
        "growth_day_id", "operational_mission_id", "visit_report_id"].includes(key) &&
      !key.endsWith("_id"))
    .map(([key, value]) => ([
      { text: FIELD_LABELS[key] || key, bold: true, alignment: "right" },
      { text: fa(value), alignment: "right" },
    ]));
}

async function loadRecord(supabase: any, type: string, id: string) {
  const table = TABLES[type];
  if (!table) throw new Error("نوع سند در موتور PDF پشتیبانی نمی‌شود: " + type);
  const { data, error } = await supabase.from(table).select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("رکورد اصلی برای تولید PDF پیدا نشد");

  const extra: Record<string, unknown> = {};
  if (type === "product_price") {
    const { data: product, error: pErr } = await supabase.from("products")
      .select("name, sku, group_code, default_unit").eq("id", data.product_id).maybeSingle();
    if (pErr) throw pErr;
    extra["نام محصول"] = product?.name ?? "—";
    extra["کد محصول"] = product?.sku ?? "—";
    extra["گروه"] = product?.group_code ?? "—";
  }
  if (type === "invoice") {
    const { data: items, error: iErr } = await supabase.from("invoice_items")
      .select("product_name_snapshot, quantity, unit, unit_price, line_total")
      .eq("invoice_id", id).order("sort_order");
    if (iErr) throw iErr;
    extra["__items"] = items ?? [];
  }
  if (type === "daily_mission") {
    const { data: stops, error: sErr } = await supabase.from("mission_stops")
      .select("stop_number, stop_type, status, notes, cafe_id")
      .eq("mission_id", id).order("stop_number");
    if (sErr) throw sErr;
    extra["__stops"] = stops ?? [];
  }
  if (type === "operational_mission") {
    const { data: reqs, error: rErr } = await supabase.from("mission_requirements")
      .select("requirement_text, is_completed, sort_order")
      .eq("operational_mission_id", id).order("sort_order");
    if (rErr) throw rErr;
    extra["__requirements"] = reqs ?? [];
  }
  return { data, extra };
}

function makeDefinition(type: string, doc: any, data: Record<string, unknown>, extra: Record<string, unknown>) {
  if(type==="section_report") {
    const payload=(data.report_payload||{}) as Record<string,any>;
    const reportRows=Array.isArray(payload.rows)?payload.rows:[];
    const title=String(payload.title||"گزارش بخش عملیاتی");
    const content:any[]=[
      {text:"ALFA DRAGON",fontSize:21,bold:true,color:"#244b70",alignment:"center",margin:[0,0,0,4]},
      {text:"گزارش ذخیره‌شده از داده‌های مجاز حساب کاربر",fontSize:9,color:"#64748B",alignment:"center",margin:[0,0,0,14]},
      {text:title,fontSize:16,bold:true,alignment:"right",color:"#244b70",margin:[0,0,0,8]},
      {text:"ماژول: "+fa(payload.module)+" • بخش: "+fa(payload.table_name),fontSize:9,alignment:"right",margin:[0,0,0,5]},
      {text:"تعداد رکورد: "+fa(reportRows.length)+" • زمان تولید: "+fa(new Date().toISOString()),fontSize:8,color:"#64748B",alignment:"right",margin:[0,0,0,12]}
    ];
    reportRows.forEach((row:any,index:number)=>{
      const fields=displayRows(row,["created_at","updated_at","organization_id","created_by","updated_by"]);
      if(!fields.length)return;
      content.push({text:"رکورد "+fa(index+1),fontSize:11,bold:true,alignment:"right",color:"#244b70",margin:[0,9,0,5]});
      content.push({table:{widths:["34%","66%"],body:fields},layout:{fillColor:(n:number)=>n%2?"#FFFFFF":"#F3F6F9",hLineColor:() => "#D8E1E8",vLineColor:() => "#D8E1E8",paddingLeft:()=>7,paddingRight:()=>7,paddingTop:()=>5,paddingBottom:()=>5}});
    });
    content.push({text:"این گزارش بر اساس داده‌های قابل‌مشاهده با نشست احراز هویت‌شده تولید و در فضای خصوصی سازمان ذخیره شده است.",fontSize:8,color:"#64748B",alignment:"center",margin:[0,20,0,0]});
    return {
      pageSize:"A4",pageMargins:[42,42,42,48],rtl:true,
      defaultStyle:{font:"Cairo",fontSize:9,lineHeight:1.3},
      content,
      footer:(currentPage:number,pageCount:number)=>({text:"ALFA DRAGON  |  صفحه "+fa(currentPage)+" از "+fa(pageCount),alignment:"center",fontSize:8,color:"#64748B",margin:[0,16,0,0]})
    };
  }
  const title = TYPE_LABELS[type] || "سند TAJ";
  const rows = displayRows(data, ["created_at", "updated_at"]);
  const content: any[] = [
    { text: "TAJ", fontSize: 22, bold: true, color: "#183B56", alignment: "center", margin: [0, 0, 0, 3] },
    { text: "سامانه مدیریت ارتباط با مشتری و فروش", fontSize: 9, color: "#64748B", alignment: "center", margin: [0, 0, 0, 14] },
    { text: title, fontSize: 16, bold: true, alignment: "right", color: "#183B56", margin: [0, 0, 0, 10] },
    { text: "شماره سند: " + fa(doc.id), fontSize: 8, color: "#64748B", alignment: "right", margin: [0, 0, 0, 4] },
    { text: "تاریخ تولید: " + fa(new Date().toISOString().slice(0, 10)), fontSize: 8, color: "#64748B", alignment: "right", margin: [0, 0, 0, 12] },
  ];
  const extraRows = Object.entries(extra).filter(([k]) => !k.startsWith("__"))
    .map(([k, v]) => [{ text: k, bold: true, alignment: "right" }, { text: fa(v), alignment: "right" }]);
  const allRows = [...extraRows, ...rows];
  if (allRows.length) {
    content.push({
      table: { widths: ["32%", "68%"], body: allRows },
      layout: {
        fillColor: (row: number) => row === 0 ? "#EEF4F8" : (row % 2 ? "#FFFFFF" : "#F8FAFC"),
        hLineColor: () => "#D8E1E8", vLineColor: () => "#D8E1E8",
        paddingLeft: () => 8, paddingRight: () => 8, paddingTop: () => 6, paddingBottom: () => 6,
      },
      margin: [0, 0, 0, 12],
    });
  }
  if (Array.isArray(extra["__items"])) {
    const items = extra["__items"] as any[];
    content.push({ text: "اقلام فاکتور", bold: true, fontSize: 12, alignment: "right", margin: [0, 8, 0, 6] });
    content.push({
      table: {
        headerRows: 1, widths: ["*", "15%", "15%", "20%", "20%"],
        body: [
          ["شرح کالا", "مقدار", "واحد", "قیمت واحد", "جمع"],
          ...items.map((it) => [fa(it.product_name_snapshot), fa(it.quantity), fa(it.unit), fa(it.unit_price), fa(it.line_total)]),
        ],
      },
      layout: "lightHorizontalLines",
    });
  }
  if (Array.isArray(extra["__stops"])) {
    const stops = extra["__stops"] as any[];
    content.push({ text: "توقف‌های مأموریت", bold: true, fontSize: 12, alignment: "right", margin: [0, 8, 0, 6] });
    content.push({
      table: { headerRows: 1, widths: ["12%", "20%", "20%", "*"], body: [
        ["توقف", "نوع", "وضعیت", "یادداشت"],
        ...stops.map((s) => [fa(s.stop_number), fa(s.stop_type), fa(s.status), fa(s.notes)]),
      ] }, layout: "lightHorizontalLines",
    });
  }
  if (Array.isArray(extra["__requirements"])) {
    const reqs = extra["__requirements"] as any[];
    content.push({ text: "چک‌لیست مأموریت", bold: true, fontSize: 12, alignment: "right", margin: [0, 8, 0, 6] });
    content.push({ ul: reqs.map((r) => (r.is_completed ? "☑ " : "☐ ") + String(r.requirement_text)) });
  }
  content.push({ text: "این سند به‌صورت سیستمی از اطلاعات ثبت‌شده در TAJ تولید شده است.", fontSize: 8, color: "#64748B", alignment: "center", margin: [0, 22, 0, 0] });
  return {
    pageSize: "A4", pageMargins: [42, 42, 42, 48], rtl: true,
    defaultStyle: { font: "Cairo", fontSize: 10, lineHeight: 1.35 },
    content,
    footer: (currentPage: number, pageCount: number) => ({
      text: "TAJ  |  صفحه " + fa(currentPage) + " از " + fa(pageCount),
      alignment: "center", fontSize: 8, color: "#64748B", margin: [0, 16, 0, 0],
    }),
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: corsHeaders });

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const secretMap = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}");
    const publishableMap = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}");
    const secret = secretMap["default"];
    const publishable = publishableMap["default"];
    if (!url || !secret || !publishable) throw new Error("Supabase server configuration is missing");
    if (req.headers.get("apikey") !== publishable) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const supabase = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
    const body = await req.json().catch(() => ({}));

    // User-facing signed URLs require a verified Supabase user and active organization membership.
    if (body.action === "signed_url" && body.document_id) {
      const authorization = req.headers.get("authorization") || "";
      const bearer = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
      if (!bearer) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      const userClient = createClient(url, publishable, {
        global: { headers: { Authorization: `Bearer ${bearer}` } },
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data: authData, error: authError } = await userClient.auth.getUser(bearer);
      if (authError || !authData?.user) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      const { data: memberships, error: membershipError } = await supabase
        .from("organization_members")
        .select("organization_id")
        .eq("user_id", authData.user.id)
        .eq("status", "active");
      if (membershipError) throw membershipError;
      const allowedOrganizations = new Set((memberships || []).map((m: any) => m.organization_id));
      const { data: document, error: documentError } = await supabase
        .from("generated_documents")
        .select("id,organization_id,bucket_id,object_path,file_name,status,record_type,report_payload")
        .eq("id", body.document_id)
        .eq("status", "ready")
        .maybeSingle();
      if (documentError) throw documentError;
      const dashboardRole=authData.user.app_metadata?.dashboard_role||"";
      const reportModule=document?.report_payload?.module||"";
      if(dashboardRole==="taj_operator"&&document?.record_type==="section_report"&&!String(reportModule).startsWith("taj.")){
        return new Response(JSON.stringify({error:"Module access denied"}),{status:403,headers:{...corsHeaders,"Content-Type":"application/json"}});
      }
      if (!document || !document.object_path || !allowedOrganizations.has(document.organization_id)) {
        return new Response(JSON.stringify({ ok: false, error: "Document not found" }), {
          status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const { data: signed, error: signedError } = await supabase.storage
        .from(document.bucket_id).createSignedUrl(document.object_path, 900);
      if (signedError) throw signedError;
      return new Response(JSON.stringify({
        ok: true, file_name: document.file_name, signed_url: signed.signedUrl, expires_in_seconds: 900,
      }), { headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" } });
    }

    // Internal PDF processing is server-to-server only and authenticated by the private worker token.
    const { data: workerConfig, error: workerConfigError } = await supabase
      .from("pdf_worker_config").select("worker_token").eq("singleton", true).maybeSingle();
    if (workerConfigError || !workerConfig || req.headers.get("x-worker-token") !== workerConfig.worker_token) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const limit = Math.max(1, Math.min(Number(body.limit) || 5, 10));
    let query = supabase.from("generated_documents").select("*").eq("status", "pending").order("created_at").limit(limit);
    if (body.document_id) query = supabase.from("generated_documents").select("*").eq("id", body.document_id).eq("status", "pending").limit(1);
    const { data: jobs, error: jobsError } = await query;
    if (jobsError) throw jobsError;

    const results = [];
    for (const job of (jobs || [])) {
      try {
        const { data, extra } = await loadRecord(supabase, job.record_type, job.record_id);
        const definition = makeDefinition(job.record_type, job, data, extra);
        const pdfBuffer = await pdfMake.createPdf(definition).getBuffer();
        const bytes = new Uint8Array(pdfBuffer);
        if (bytes.length < 1000 || bytes[0] !== 0x25 || bytes[1] !== 0x50 || bytes[2] !== 0x44 || bytes[3] !== 0x46) {
          throw new Error("خروجی تولیدشده PDF معتبر نیست");
        }
        const created = new Date(job.created_at || Date.now());
        const path = job.record_type + "/" + created.getUTCFullYear() + "/" +
          String(created.getUTCMonth() + 1).padStart(2, "0") + "/" + job.id + ".pdf";
        const { error: uploadError } = await supabase.storage.from(job.bucket_id || "alfa-dragon-documents")
          .upload(path, bytes, { contentType: "application/pdf", upsert: true, cacheControl: "3600" });
        if (uploadError) throw uploadError;
        const { error: updateError } = await supabase.from("generated_documents").update({
          object_path: path, file_name: job.file_name || (job.record_type + "-" + job.id + ".pdf"),
          mime_type: "application/pdf", status: "ready", error_message: null, generated_at: new Date().toISOString(),
        }).eq("id", job.id);
        if (updateError) throw updateError;
        results.push({ document_id: job.id, status: "ready", object_path: path, bytes: bytes.length });
      } catch (err) {
        const message = String(err?.message || err).slice(0, 1000);
        await supabase.from("generated_documents").update({ status: "failed", error_message: message }).eq("id", job.id);
        results.push({ document_id: job.id, status: "failed", error: "PDF generation failed" });
      }
    }
    return new Response(JSON.stringify({ ok: true, processed: results.length, results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ ok: false, error: String(err?.message || err) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
