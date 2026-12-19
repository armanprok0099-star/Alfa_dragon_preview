
update public.dashboard_workflows w
set source_tables=(select array_agg(distinct t order by t) from unnest(coalesce(w.source_tables,'{}'::text[])||array[
 'activity_logs','alfa_priority_accounts','alfa_strategy_settings','alfa_suppliers','followup_notifications',
 'growth_goals','growth_habit_logs','growth_habits','growth_health_logs','invoice_items','mission_stops','territory_neighborhoods'
]) t),
workflow=jsonb_set(w.workflow,'{operational_contract,read_tables}',(
 select jsonb_agg(to_jsonb(x.t) order by x.t) from (
  select distinct value as t from jsonb_array_elements_text(coalesce(w.workflow#>'{operational_contract,read_tables}','[]'::jsonb))
  union select unnest(array['activity_logs','alfa_priority_accounts','alfa_strategy_settings','alfa_suppliers','followup_notifications','growth_goals','growth_habit_logs','growth_habits','growth_health_logs','invoice_items','mission_stops','territory_neighborhoods'])
 ) x
),true),updated_at=now()
where w.module_key='smart';

update public.dashboard_workflows w
set source_tables=(select array_agg(distinct t order by t) from unnest(coalesce(w.source_tables,'{}'::text[])||array['invoice_items','territory_neighborhoods']) t),
workflow=jsonb_set(w.workflow,'{operational_contract,read_tables}',(
 select jsonb_agg(to_jsonb(x.t) order by x.t) from (
  select distinct value as t from jsonb_array_elements_text(coalesce(w.workflow#>'{operational_contract,read_tables}','[]'::jsonb))
  union select 'invoice_items' union select 'territory_neighborhoods'
 ) x
),true),updated_at=now()
where w.module_key='taj.missions';
