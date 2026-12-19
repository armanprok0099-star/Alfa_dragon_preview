import {createClient} from "npm:@supabase/supabase-js@2.95.0";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Cache-Control":"no-store"};
const REDIRECT="https://armanprok0099-star.github.io/Alfa_dragon/";
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return new Response(JSON.stringify({error:"Method not allowed"}),{status:405,headers:{...cors,"Content-Type":"application/json"}});
 try{
  const url=Deno.env.get("SUPABASE_URL"),secretMap=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}"),serviceKey=secretMap.default||Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),publishableMap=JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}"),publishableKey=publishableMap.default||Deno.env.get("SUPABASE_ANON_KEY"),authHeader=req.headers.get("Authorization");
  if(!url||!serviceKey||!publishableKey||!authHeader)return new Response(JSON.stringify({error:"Invitation service is not configured"}),{status:503,headers:{...cors,"Content-Type":"application/json"}});
  const userClient=createClient(url,publishableKey,{global:{headers:{Authorization:authHeader}},auth:{persistSession:false,autoRefreshToken:false}});
  const {data:userData,error:userError}=await userClient.auth.getUser();
  if(userError||!userData?.user)return new Response(JSON.stringify({error:"Authenticated owner session required"}),{status:401,headers:{...cors,"Content-Type":"application/json"}});
  const admin=createClient(url,serviceKey,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:owners,error:ownerError}=await admin.from("organization_members").select("organization_id").eq("user_id",userData.user.id).eq("role","owner").eq("status","active").limit(1);
  if(ownerError||!owners?.length)return new Response(JSON.stringify({error:"Only the active organization owner can invite this account"}),{status:403,headers:{...cors,"Content-Type":"application/json"}});
  const {data:config,error:configError}=await admin.rpc("get_taj_operator_invite_config");
  const email=config?.email;
  if(configError||!email)return new Response(JSON.stringify({error:"Approved invite address is not configured"}),{status:503,headers:{...cors,"Content-Type":"application/json"}});
  const {data:invite,error:inviteError}=await admin.auth.admin.inviteUserByEmail(email,{redirectTo:REDIRECT});
  if(inviteError){
   if(/already|registered|exists/i.test(inviteError.message||"")){
    const {data:provision,error:provisionError}=await admin.rpc("provision_taj_operator_membership",{p_email:email});
    if(provisionError)throw provisionError;
    return new Response(JSON.stringify({status:"account_exists",message:"حساب همکار از قبل وجود دارد؛ نقش TAJ Operator و عضویت سازمان همگام شد. همکار باید با همان ایمیل وارد شود.",provision}),{headers:{...cors,"Content-Type":"application/json"}});
   }
   throw inviteError;
  }
  const {data:provision,error:provisionError}=await admin.rpc("provision_taj_operator_membership",{p_email:email});
  if(provisionError)throw provisionError;
  return new Response(JSON.stringify({status:"invitation_sent",message:"دعوت‌نامه ورود TAJ برای همکار ارسال شد. عضویت تا تأیید ایمیل در حالت دعوت‌شده می‌ماند.",provision,user_id:invite?.user?.id||null}),{headers:{...cors,"Content-Type":"application/json"}});
 }catch(error){return new Response(JSON.stringify({error:String(error?.message||error)}),{status:500,headers:{...cors,"Content-Type":"application/json"}});}
});
