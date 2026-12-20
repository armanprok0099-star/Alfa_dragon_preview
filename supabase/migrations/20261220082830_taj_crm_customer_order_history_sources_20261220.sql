
update public.dashboard_workflows
set source_tables=(
  select array_agg(distinct table_name order by table_name)
  from unnest(source_tables || array['invoices','invoice_items']::text[]) as table_name
),
workflow=jsonb_set(
  coalesce(workflow,'{}'::jsonb),
  '{operational_contract,read_tables}',
  (
    select to_jsonb(array_agg(distinct table_name order by table_name))
    from unnest(
      coalesce(
        array(select jsonb_array_elements_text(coalesce(workflow->'operational_contract'->'read_tables','[]'::jsonb))),
        array[]::text[]
      ) || array['invoices','invoice_items']::text[]
    ) as table_name
  ),true
),
workflow_version=workflow_version+1,
updated_at=now()
where module_key='taj.crm' and is_enabled=true;
