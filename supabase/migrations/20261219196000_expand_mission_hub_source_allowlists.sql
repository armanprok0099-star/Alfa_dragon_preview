
update public.dashboard_workflows w
set source_tables=(
  select array_agg(distinct t order by t)
  from unnest(coalesce(w.source_tables,'{}'::text[])||array[
    'daily_missions','customer_followups','growth_learning_missions','growth_learning_mission_progress',
    'growth_actions','daily_tasks','growth_days','growth_learning_sessions','growth_workouts',
    'alfa_followups','alfa_accounts','alfa_opportunities','alfa_proposals','alfa_supplier_quotes','alfa_contracts',
    'invoices','product_price_versions','notifications'
  ]) as t
),
workflow=jsonb_set(w.workflow,'{operational_contract,read_tables}',(
  select jsonb_agg(to_jsonb(x.t) order by x.t) from (
    select distinct value as t from jsonb_array_elements_text(coalesce(w.workflow#>'{operational_contract,read_tables}','[]'::jsonb))
    union select unnest(array[
      'daily_missions','customer_followups','growth_learning_missions','growth_learning_mission_progress',
      'growth_actions','daily_tasks','growth_days','growth_learning_sessions','growth_workouts',
      'alfa_followups','alfa_accounts','alfa_opportunities','alfa_proposals','alfa_supplier_quotes','alfa_contracts',
      'invoices','product_price_versions','notifications'
    ])
  ) x
),true),
updated_at=now()
where w.module_key='smart';

update public.dashboard_workflows w
set source_tables=(
  select array_agg(distinct t order by t)
  from unnest(coalesce(w.source_tables,'{}'::text[])||array['invoices','product_price_versions']) as t
),
workflow=jsonb_set(w.workflow,'{operational_contract,read_tables}',(
  select jsonb_agg(to_jsonb(x.t) order by x.t) from (
    select distinct value as t from jsonb_array_elements_text(coalesce(w.workflow#>'{operational_contract,read_tables}','[]'::jsonb))
    union select 'invoices' union select 'product_price_versions'
  ) x
),true),
updated_at=now()
where w.module_key='taj.missions';
