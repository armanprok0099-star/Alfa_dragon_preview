
alter table public.operational_missions
 add column if not exists planned_start_at timestamptz,
 add column if not exists start_reminder_sent_at timestamptz;

create or replace function public.alfa_dragon_dispatch_operational_mission_alerts()
returns integer language plpgsql security definer set search_path=''
as $function$
declare v_row record;v_count integer:=0;v_recipient uuid;
begin
 for v_row in
  select m.id,m.organization_id,m.source_module,m.title,m.description,m.deadline_at,m.planned_start_at,m.assigned_to,
         m.overdue_alerted_at,m.escalated_alerted_at,m.start_reminder_sent_at,
         (select om.user_id from public.organization_members om where om.organization_id=m.organization_id and om.role='owner' and om.status='active' order by om.created_at limit 1) as manager_id
  from public.operational_missions m
  where m.status not in ('completed','cancelled')
   and (
    (m.deadline_at is not null and m.deadline_at<=pg_catalog.now() and m.overdue_alerted_at is null)
    or (m.deadline_at is not null and m.deadline_at<=pg_catalog.now()-interval '6 hours' and m.escalated_alerted_at is null)
    or (m.planned_start_at is not null and m.planned_start_at<=pg_catalog.now()+interval '30 minutes' and m.start_reminder_sent_at is null)
   )
  order by coalesce(m.planned_start_at,m.deadline_at)
  for update of m skip locked
 loop
  v_recipient:=coalesce(v_row.assigned_to,v_row.manager_id);
  if v_row.planned_start_at is not null and v_row.planned_start_at<=pg_catalog.now()+interval '30 minutes' and v_row.start_reminder_sent_at is null then
   insert into public.notifications(source_module,record_type,record_id,title,body,notification_type,scheduled_at,is_read,is_dismissed,organization_id,created_by,recipient_id,delivery_status)
   values(v_row.source_module,'operational_mission_start',v_row.id,
    case when v_row.planned_start_at>pg_catalog.now() then 'یادآوری شروع مأموریت: '||v_row.title else 'زمان شروع مأموریت فرا رسیده: '||v_row.title end,
    case when v_row.planned_start_at>pg_catalog.now() then 'کمتر از ۳۰ دقیقه تا شروع برنامه‌ریزی‌شده باقی مانده است.' else 'زمان شروع برنامه‌ریزی‌شده فرا رسیده است.' end,
    'reminder',v_row.planned_start_at,false,false,v_row.organization_id,null,v_recipient,'queued') on conflict do nothing;
   update public.operational_missions set start_reminder_sent_at=pg_catalog.now() where id=v_row.id;
   v_count:=v_count+1;
  end if;
  if v_row.deadline_at is not null and v_row.deadline_at<=pg_catalog.now() and v_row.overdue_alerted_at is null then
   insert into public.notifications(source_module,record_type,record_id,title,body,notification_type,scheduled_at,is_read,is_dismissed,organization_id,created_by,recipient_id,delivery_status)
   values(v_row.source_module,'operational_mission_overdue',v_row.id,'مهلت مأموریت به پایان رسید: '||v_row.title,
    coalesce(v_row.description,'برای این مأموریت هنوز نتیجه نهایی ثبت نشده است.'),'warning',v_row.deadline_at,false,false,v_row.organization_id,null,v_recipient,'queued') on conflict do nothing;
   update public.operational_missions set overdue_alerted_at=pg_catalog.now() where id=v_row.id;
   v_count:=v_count+1;
  end if;
  if v_row.deadline_at is not null and v_row.deadline_at<=pg_catalog.now()-interval '6 hours' and v_row.escalated_alerted_at is null then
   insert into public.notifications(source_module,record_type,record_id,title,body,notification_type,scheduled_at,is_read,is_dismissed,organization_id,created_by,recipient_id,delivery_status)
   values(v_row.source_module,'operational_mission_escalated',v_row.id,'هشدار مدیریتی: مأموریت بیش از ۶ ساعت معوق است — '||v_row.title,
    'برای این مأموریت نتیجه نهایی ثبت نشده است. لطفاً وضعیت و اقدام بعدی را بررسی کنید.','warning',v_row.deadline_at,false,false,v_row.organization_id,null,coalesce(v_row.manager_id,v_row.assigned_to),'queued') on conflict do nothing;
   update public.operational_missions set escalated_alerted_at=pg_catalog.now() where id=v_row.id;
   v_count:=v_count+1;
  end if;
 end loop;
 return v_count;
end;$function$;
