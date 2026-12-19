update public.dashboard_workflows w
set source_tables = (
  select array_agg(distinct t order by t)
  from unnest(coalesce(w.source_tables,'{}'::text[]) || array['operational_missions']) as t
),
workflow = jsonb_set(
  jsonb_set(
    w.workflow,
    '{operational_contract,read_tables}',
    (
      select jsonb_agg(to_jsonb(x.t) order by x.t)
      from (
        select distinct value as t
        from jsonb_array_elements_text(coalesce(w.workflow #> '{operational_contract,read_tables}','[]'::jsonb))
        union select 'operational_missions'
      ) x
    ),
    true
  ),
  '{operational_contract,write_tables}',
  (
    select jsonb_agg(to_jsonb(x.t) order by x.t)
    from (
      select distinct value as t
      from jsonb_array_elements_text(coalesce(w.workflow #> '{operational_contract,write_tables}','[]'::jsonb))
      union select 'operational_missions'
    ) x
  ),
  true
),
updated_at=now()
where w.write_policy='confirm';

update public.dashboard_workflows w
set source_tables = (
  select array_agg(distinct t order by t)
  from unnest(coalesce(w.source_tables,'{}'::text[]) || array['operational_missions']) as t
),
workflow = jsonb_set(
  w.workflow,
  '{operational_contract,read_tables}',
  (
    select jsonb_agg(to_jsonb(x.t) order by x.t)
    from (
      select distinct value as t
      from jsonb_array_elements_text(coalesce(w.workflow #> '{operational_contract,read_tables}','[]'::jsonb))
      union select 'operational_missions'
    ) x
  ),
  true
),
updated_at=now()
where w.module_key='smart';
