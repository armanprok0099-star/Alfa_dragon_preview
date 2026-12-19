create or replace function public.notify_operational_mission_changes()
returns trigger language plpgsql set search_path='public','extensions','pg_temp' as $function$
begin
 if tg_op='INSERT' then
  insert into public.notifications(source_module,record_type,record_id,title,body,notification_type,organization_id,created_by,recipient_id,delivery_status)
  values(new.source_module,'operational_mission',new.id,'مأموریت جدید: '||new.title,coalesce(new.description,'مأموریت جدید ثبت شد.'),'info',new.organization_id,auth.uid(),new.assigned_to,'queued');
 elsif old.status is distinct from new.status then
  if new.status='in_progress' then
   insert into public.notifications(source_module,record_type,record_id,title,body,notification_type,organization_id,created_by,recipient_id,delivery_status)
   values(new.source_module,'operational_mission',new.id,'شروع مأموریت: '||new.title,'زمان‌سنج مأموریت فعال شد.','info',new.organization_id,auth.uid(),new.assigned_to,'queued');
  elsif new.status='needs_followup' then
   insert into public.notifications(source_module,record_type,record_id,title,body,notification_type,scheduled_at,organization_id,created_by,recipient_id,delivery_status)
   values(new.source_module,'operational_mission',new.id,'نیازمند پیگیری: '||new.title,coalesce(new.remaining_items,new.result_text,'مأموریت نیازمند ادامه است.'),'reminder',new.follow_up_at,new.organization_id,auth.uid(),new.assigned_to,'queued');
  elsif new.status='completed' then
   insert into public.notifications(source_module,record_type,record_id,title,body,notification_type,organization_id,created_by,recipient_id,delivery_status)
   values(new.source_module,'operational_mission',new.id,'ماموریت تکمیل شد: '||new.title,coalesce(new.achieved_items,new.result_text,'ماموریت با موفقیت ثبت شد.'),'success',new.organization_id,auth.uid(),new.assigned_to,'queued');
  end if;
 end if;return new;
end;$function$;
create or replace function public.alfa_dragon_dispatch_operational_mission_alerts()
returns integer language plpgsql security definer set search_path='' as $function$
declare v_row record;v_count integer:=0;v_recipient uuid;
begin
 for v_row in
  select m.id,m.organization_id,m.source_module,m.title,m.description,m.deadline_at,m.assigned_to,m.overdue_alerted_at,m.escalated_alerted_at,
   (select om.user_id from public.organization_members om where om.organization_id=m.organization_id and om.role='owner' and om.status='active' order by om.created_at limit 1) as manager_id
  from public.operational_missions m where m.deadline_at is not null and m.status not in ('completed','cancelled')
   and ((m.deadline_at<=pg_catalog.now() and m.overdue_alerted_at is null) or (m.deadline_at<=pg_catalog.now()-interval '6 hours' and m.escalated_alerted_at is null))
  order by m.deadline_at for update of m skip locked
 loop
  v_recipient:=coalesce(v_row.assigned_to,v_row.manager_id);
  if v_row.deadline_at<=pg_catalog.now() and v_row.overdue_alerted_at is null then
   insert into public.notifications(source_module,record_type,record_id,title,body,notification_type,scheduled_at,is_read,is_dismissed,organization_id,created_by,recipient_id,delivery_status)
   values(v_row.source_module,'operational_mission_overdue',v_row.id,'مهلت مأموریت به پایان رسید: '||v_row.title,coalesce(v_row.description,'برای این مأموریت هنوز نتیجه نهایی ثبت نشده است.'),'warning',v_row.deadline_at,false,false,v_row.organization_id,null,v_recipient,'queued') on conflict do nothing;
   update public.operational_missions set overdue_alerted_at=pg_catalog.now() where id=v_row.id;v_count:=v_count+1;
  end if;
  if v_row.deadline_at<=pg_catalog.now()-interval '6 hours' and v_row.escalated_alerted_at is null then
   insert into public.notifications(source_module,record_type,record_id,title,body,notification_type,scheduled_at,is_read,is_dismissed,organization_id,created_by,recipient_id,delivery_status)
   values(v_row.source_module,'operational_mission_escalated',v_row.id,'هشدار مدیریتی: مأموریت بیش از ۶ ساعت معوق است — '||v_row.title,'برای این مأموریت نتیجه نهایی ثبت نشده است. لطفاً وضعیت و اقدام بعدی را بررسی کنید.','warning',v_row.deadline_at,false,false,v_row.organization_id,null,coalesce(v_row.manager_id,v_row.assigned_to),'queued') on conflict do nothing;
   update public.operational_missions set escalated_alerted_at=pg_catalog.now() where id=v_row.id;v_count:=v_count+1;
  end if;
 end loop;return v_count;
end;$function$;
do $schedule$ begin
 if not exists(select 1 from cron.job where jobname='alfa-dragon-push-dispatch') then
  perform cron.schedule('alfa-dragon-push-dispatch','* * * * *',$cmd$select net.http_post(url:='https://lfzpyxfpktkpoemsivyj.supabase.co/functions/v1/alfa-dragon-push',headers:=jsonb_build_object('Content-Type','application/json','apikey','sb_publishable_Fp0EjfWghuJWp9S_kbBrIA_czJOMBHZ','x-push-worker-token',(select worker_token from public.push_worker_config where singleton=true)),body:='{}'::jsonb,timeout_milliseconds:=20000);$cmd$);
 end if;
end;$schedule$;