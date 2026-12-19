alter table public.generated_documents add column if not exists report_payload jsonb;
drop policy if exists generated_documents_member_report_insert on public.generated_documents;
create policy generated_documents_member_report_insert on public.generated_documents for insert to authenticated
with check(record_type='section_report' and private.is_org_member(organization_id) and created_by=(select auth.uid()));
create or replace function public.request_pdf_section_report(p_organization_id uuid,p_table_name text,p_title text,p_module text,p_confirm boolean default false)
returns jsonb language plpgsql security invoker set search_path='pg_catalog','public','auth','private','pg_temp'
as $function$
declare v_rows jsonb;v_id uuid:=gen_random_uuid();v_has_created_at boolean;v_allowed boolean;v_file_name text;
begin
 if auth.uid() is null then raise exception 'AUTH_REQUIRED';end if;
 if p_confirm is distinct from true then raise exception 'FINAL_CONFIRMATION_REQUIRED';end if;
 if not private.is_org_member(p_organization_id) then raise exception 'ORGANIZATION_ACCESS_DENIED';end if;
 if length(trim(coalesce(p_title,'')))<2 or length(p_title)>160 then raise exception 'INVALID_REPORT_TITLE';end if;
 if p_module not in ('taj','alfa','growth','smart') then raise exception 'INVALID_MODULE';end if;
 v_allowed:=p_table_name=any(array['cafes','customer_contacts','customer_followups','daily_missions','mission_stops','visit_reports','territories','products','product_price_versions','invoices','invoice_items','daily_operation_reports','alfa_accounts','alfa_opportunities','alfa_requirements','alfa_evidence','alfa_suppliers','alfa_supplier_quotes','alfa_proposals','alfa_contracts','alfa_followups','growth_goals','growth_days','growth_actions','daily_tasks','growth_habits','growth_habit_logs','growth_health_logs','growth_workouts','growth_finance_entries','growth_learning_sessions','growth_learning_missions','growth_learning_mission_steps','operational_missions','mission_requirements','notifications','operation_events']);
 if not v_allowed then raise exception 'REPORT_SOURCE_NOT_ALLOWED';end if;
 if not exists(select 1 from information_schema.columns where table_schema='public' and table_name=p_table_name and column_name='organization_id') then raise exception 'REPORT_SOURCE_HAS_NO_ORGANIZATION_SCOPE';end if;
 select exists(select 1 from information_schema.columns where table_schema='public' and table_name=p_table_name and column_name='created_at') into v_has_created_at;
 if v_has_created_at then execute format('select coalesce(jsonb_agg(to_jsonb(x)), ''[]''::jsonb) from (select * from public.%I where organization_id=$1 order by created_at desc nulls last limit 100) x',p_table_name) into v_rows using p_organization_id;
 else execute format('select coalesce(jsonb_agg(to_jsonb(x)), ''[]''::jsonb) from (select * from public.%I where organization_id=$1 limit 100) x',p_table_name) into v_rows using p_organization_id;end if;
 if jsonb_array_length(coalesce(v_rows,'[]'::jsonb))=0 then raise exception 'NO_VISIBLE_ROWS_TO_EXPORT';end if;
 v_file_name:='alfa-dragon-'||p_module||'-'||p_table_name||'-'||to_char(now() at time zone 'Asia/Tehran','YYYYMMDD-HH24MISS')||'.pdf';
 insert into public.generated_documents(id,organization_id,record_type,record_id,file_name,status,created_by,report_payload)
 values(v_id,p_organization_id,'section_report',v_id,v_file_name,'pending',auth.uid(),jsonb_build_object('title',p_title,'module',p_module,'table_name',p_table_name,'requested_at',now(),'requested_by',auth.uid(),'rows',v_rows));
 return jsonb_build_object('document_id',v_id,'status','pending','row_count',jsonb_array_length(v_rows),'file_name',v_file_name);
end;$function$;
grant execute on function public.request_pdf_section_report(uuid,text,text,text,boolean) to authenticated;