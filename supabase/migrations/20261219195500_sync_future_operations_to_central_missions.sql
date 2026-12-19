alter table public.operational_missions alter column allocated_minutes drop not null;
alter table public.operational_missions drop constraint if exists operational_missions_allocated_minutes_check;
alter table public.operational_missions add constraint operational_missions_allocated_minutes_check check(allocated_minutes is null or allocated_minutes>0);
create unique index if not exists operational_missions_source_record_unique on public.operational_missions(source_record_type,source_record_id) where source_record_type is not null and source_record_id is not null;
create or replace function private.sync_operational_mission_from_source() returns trigger language plpgsql set search_path='pg_catalog','public','private','auth','pg_temp' as $function$
declare v jsonb:=to_jsonb(new);v_table text:=tg_table_name;v_module text;v_submodule text;v_date_text text;v_deadline timestamptz;v_title text;v_description text;v_status text:='planned';
begin
 if coalesce(v->>'organization_id','')='' or coalesce(v->>'id','')='' then return new;end if;
 v_module:=case when v_table like 'alfa_%' then 'alfa' when v_table like 'growth_%' or v_table='daily_tasks' then 'growth' else 'taj' end;
 v_submodule:=case v_table when 'customer_followups' then 'taj.crm' when 'daily_missions' then 'taj.missions' when 'invoices' then 'taj.sales' when 'product_price_versions' then 'taj.products' when 'alfa_accounts' then 'alfa.accounts' when 'alfa_opportunities' then 'alfa.opportunities' when 'alfa_followups' then 'alfa.followups' when 'alfa_proposals' then 'alfa.proposals' when 'alfa_supplier_quotes' then 'alfa.quotes' when 'alfa_contracts' then 'alfa.proposals' when 'growth_actions' then 'growth.routine' when 'daily_tasks' then 'growth.routine' when 'growth_days' then 'growth.routine' when 'growth_learning_missions' then 'growth.learning' when 'growth_learning_sessions' then 'growth.learning' when 'growth_workouts' then 'growth.fitness' else v_module end;
 v_date_text:=coalesce(v->>'due_at',v->>'next_action_at',v->>'scheduled_at',v->>'deadline_on',v->>'mission_date',v->>'task_date',v->>'expected_decision_date',v->>'validity_until',v->>'quote_valid_until',v->>'ends_at',v->>'delivery_date',v->>'effective_to',v->>'growth_date',v->>'workout_date',v->>'session_date');
 if coalesce(v_date_text,'')='' then return new;end if;
 if v_date_text ~ '^\d{4}-\d{2}-\d{2}$' then v_deadline:=((v_date_text::date+1)::timestamp at time zone 'Asia/Tehran')-interval '1 second';else v_deadline:=v_date_text::timestamptz;end if;
 v_title:=coalesce(nullif(v->>'title',''),nullif(v->>'name',''),nullif(v->>'account_name',''),nullif(v->>'contract_title',''),nullif(v->>'next_action',''),nullif(v->>'product_or_service',''),nullif(v->>'customer_name_snapshot',''),nullif(v->>'proposal_code',''),case when v_table='daily_missions' then 'مأموریت روزانه — '||coalesce(v->>'territory_name_snapshot','بدون محدوده') end,case when v_table='invoices' then 'تحویل فاکتور شماره '||coalesce(v->>'invoice_number','') end,case when v_table='product_price_versions' then 'پایان اعتبار قیمت محصول' end,'عملیات زمان‌دار — '||v_table);
 v_description:=coalesce(nullif(v->>'details',''),nullif(v->>'description',''),nullif(v->>'notes',''),nullif(v->>'next_step',''),nullif(v->>'expected_result',''),nullif(v->>'route_notes',''),nullif(v->>'delivery_terms',''),nullif(v->>'payment_terms',''));
 if lower(coalesce(v->>'status','')) in ('completed','done','visited','final','accepted') or coalesce(v->>'is_completed','false')='true' or (v_table='alfa_followups' and coalesce(v->>'outcome','')<>'') then v_status:='awaiting_review';
 elsif lower(coalesce(v->>'status','')) in ('cancelled','canceled','rejected','abandoned') then v_status:='cancelled';
 elsif lower(coalesce(v->>'status','')) in ('in_progress','active') then v_status:='in_progress';end if;
 insert into public.operational_missions(organization_id,source_module,source_submodule,source_record_type,source_record_id,title,description,allocated_minutes,deadline_at,status,created_by,assigned_to)
 values((v->>'organization_id')::uuid,v_module,v_submodule,v_table,(v->>'id')::uuid,v_title,v_description,null,v_deadline,v_status,auth.uid(),auth.uid())
 on conflict(source_record_type,source_record_id) where source_record_type is not null and source_record_id is not null
 do update set title=excluded.title,description=excluded.description,source_module=excluded.source_module,source_submodule=excluded.source_submodule,deadline_at=excluded.deadline_at,status=case when public.operational_missions.status in ('completed','cancelled') then public.operational_missions.status else excluded.status end,updated_by=auth.uid();
 return new;
end;$function$;
do $triggers$ declare t text;begin
 foreach t in array array['customer_followups','daily_missions','invoices','product_price_versions','alfa_accounts','alfa_opportunities','alfa_followups','alfa_proposals','alfa_supplier_quotes','alfa_contracts','growth_actions','daily_tasks','growth_days','growth_learning_missions','growth_learning_sessions','growth_workouts'] loop
 execute format('drop trigger if exists sync_operational_mission_from_source on public.%I',t);
 execute format('create trigger sync_operational_mission_from_source after insert or update on public.%I for each row execute function private.sync_operational_mission_from_source()',t);
 end loop;
end;$triggers$;