alter table public.operational_missions
  add column if not exists source_submodule text,
  add column if not exists source_record_type text,
  add column if not exists source_record_id uuid,
  add column if not exists assigned_to uuid references auth.users(id) on delete set null default auth.uid(),
  add column if not exists completion_outcome text,
  add column if not exists completion_confirmed_by uuid references auth.users(id) on delete set null,
  add column if not exists completion_confirmed_at timestamptz,
  add column if not exists overdue_alerted_at timestamptz,
  add column if not exists escalated_alerted_at timestamptz;

alter table public.operational_missions
  drop constraint if exists operational_missions_completion_outcome_check;
alter table public.operational_missions
  add constraint operational_missions_completion_outcome_check
  check (completion_outcome is null or completion_outcome in ('success','failure'));

drop policy if exists taj_operator_scope_guard on public.operational_missions;
create policy taj_operator_scope_guard
on public.operational_missions
as restrictive
for all
to authenticated
using (
  coalesce(auth.jwt()->'app_metadata'->>'dashboard_role','') <> 'taj_operator'
  or source_module = 'taj'
)
with check (
  coalesce(auth.jwt()->'app_metadata'->>'dashboard_role','') <> 'taj_operator'
  or source_module = 'taj'
);

create or replace function public.notify_operational_mission_changes()
returns trigger
language plpgsql
set search_path = 'public','extensions','pg_temp'
as $function$
begin
  if tg_op='INSERT' then
    insert into public.notifications(
      source_module,record_type,record_id,title,body,notification_type,
      organization_id,created_by,recipient_id
    ) values (
      new.source_module,'operational_mission',new.id,'مأموریت جدید: '||new.title,
      coalesce(new.description,'مأموریت جدید ثبت شد.'),'info',
      new.organization_id,auth.uid(),new.assigned_to
    );
  elsif old.status is distinct from new.status then
    if new.status='in_progress' then
      insert into public.notifications(
        source_module,record_type,record_id,title,body,notification_type,
        organization_id,created_by,recipient_id
      ) values (
        new.source_module,'operational_mission',new.id,'شروع مأموریت: '||new.title,
        'زمان‌سنج مأموریت فعال شد.','info',new.organization_id,auth.uid(),new.assigned_to
      );
    elsif new.status='needs_followup' then
      insert into public.notifications(
        source_module,record_type,record_id,title,body,notification_type,scheduled_at,
        organization_id,created_by,recipient_id
      ) values (
        new.source_module,'operational_mission',new.id,'نیازمند پیگیری: '||new.title,
        coalesce(new.remaining_items,new.result_text,'مأموریت نیازمند ادامه است.'),
        'reminder',new.follow_up_at,new.organization_id,auth.uid(),new.assigned_to
      );
    elsif new.status='completed' then
      insert into public.notifications(
        source_module,record_type,record_id,title,body,notification_type,
        organization_id,created_by,recipient_id
      ) values (
        new.source_module,'operational_mission',new.id,'ماموریت تکمیل شد: '||new.title,
        coalesce(new.achieved_items,new.result_text,'ماموریت با موفقیت ثبت شد.'),
        'success',new.organization_id,auth.uid(),new.assigned_to
      );
    end if;
  end if;
  return new;
end;
$function$;

create or replace function public.mission_hub_confirm_completion(
  p_mission_id uuid,p_outcome text,p_explanation text,p_confirm boolean default false
)
returns jsonb language plpgsql security invoker
set search_path = 'pg_catalog','public','auth','pg_temp'
as $function$
declare v_row public.operational_missions%rowtype;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_confirm is distinct from true then raise exception 'FINAL_CONFIRMATION_REQUIRED'; end if;
  if p_outcome not in ('success','failure') then raise exception 'INVALID_COMPLETION_OUTCOME'; end if;
  if length(trim(coalesce(p_explanation,''))) < 3 then raise exception 'COMPLETION_EXPLANATION_REQUIRED'; end if;
  update public.operational_missions
  set status=case when p_outcome='success' then 'completed' else 'needs_followup' end,
      finished_at=now(),
      actual_duration_seconds=case when started_at is not null then greatest(0,floor(extract(epoch from (now()-started_at)))::integer) else null end,
      result_text=trim(p_explanation),completion_outcome=p_outcome,
      completion_confirmed_by=auth.uid(),completion_confirmed_at=now(),updated_by=auth.uid()
  where id=p_mission_id and status not in ('completed','cancelled')
  returning * into v_row;
  if not found then raise exception 'MISSION_NOT_FOUND_OR_ALREADY_FINAL'; end if;
  return jsonb_build_object('id',v_row.id,'status',v_row.status,'completion_outcome',v_row.completion_outcome,'completion_confirmed_at',v_row.completion_confirmed_at,'completion_confirmed_by',v_row.completion_confirmed_by);
end;
$function$;
grant execute on function public.mission_hub_confirm_completion(uuid,text,text,boolean) to authenticated;
