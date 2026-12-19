import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2.95.0";
const corsHeaders={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info, x-push-worker-token","Access-Control-Allow-Methods":"POST, OPTIONS","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:corsHeaders});
 if(req.method!=="POST")return new Response("Method not allowed",{status:405,headers:corsHeaders});
 try{
  const url=Deno.env.get("SUPABASE_URL"),secretMap=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}"),serviceKey=secretMap.default;
  if(!url||!serviceKey)throw new Error("Supabase service configuration missing");
  const admin=createClient(url,serviceKey,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:config,error:configError}=await admin.rpc("get_push_vapid_config");
  if(configError||!config?.worker_token||!config?.public_key||!config?.private_key||!config?.subject)throw new Error("Push worker configuration unavailable");
  if(req.headers.get("x-push-worker-token")!==config.worker_token)return new Response(JSON.stringify({error:"Unauthorized"}),{status:401,headers:{...corsHeaders,"Content-Type":"application/json"}});
  webpush.setVapidDetails(config.subject,config.public_key,config.private_key);
  const {data:queue,error:queueError}=await admin.from("notifications").select("id,organization_id,recipient_id,title,body,source_module,record_type,record_id").eq("delivery_status","queued").not("recipient_id","is",null).order("created_at",{ascending:true}).limit(100);
  if(queueError)throw queueError;
  let sent=0,keptInApp=0,failed=0,processed=0;
  for(const notice of queue||[]){
   const {data:subscriptions,error:subError}=await admin.from("push_subscriptions").select("id,subscription").eq("organization_id",notice.organization_id).eq("user_id",notice.recipient_id);
   if(subError){await admin.from("notifications").update({delivery_status:"failed",delivery_error:"Subscription lookup failed"}).eq("id",notice.id);failed++;processed++;continue;}
   if(!subscriptions?.length){await admin.from("notifications").update({delivery_status:"in_app",delivery_error:"No device subscription registered"}).eq("id",notice.id);keptInApp++;processed++;continue;}
   let delivered=0,lastError="";
   const payload=JSON.stringify({title:notice.title||"ALFA DRAGON",body:notice.body||"اعلان جدید در سامانه ثبت شده است.",tag:"alfa-"+notice.id,url:"./",data:{notification_id:notice.id,record_type:notice.record_type,record_id:notice.record_id}});
   for(const sub of subscriptions){try{await webpush.sendNotification(sub.subscription,payload,{TTL:86400});delivered++;}catch(error){const code=Number(error?.statusCode||0);lastError=code===404||code===410?"Push endpoint expired":"Push delivery failed";}}
   await admin.from("notifications").update({delivery_status:delivered?"delivered":"in_app",delivered_at:delivered?new Date().toISOString():null,delivery_error:delivered?null:(lastError||"No push delivery succeeded")}).eq("id",notice.id);
   if(delivered)sent++;else keptInApp++;processed++;
  }
  return new Response(JSON.stringify({ok:true,processed,sent,in_app:keptInApp,failed}),{headers:{...corsHeaders,"Content-Type":"application/json","Cache-Control":"no-store"}});
 }catch(error){return new Response(JSON.stringify({ok:false,error:String(error?.message||error)}),{status:500,headers:{...corsHeaders,"Content-Type":"application/json"}});}
});
