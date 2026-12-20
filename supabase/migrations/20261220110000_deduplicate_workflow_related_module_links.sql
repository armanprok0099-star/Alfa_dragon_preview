-- Related-module navigation is a set of destinations, so remove duplicate entries
-- while preserving the original order of first occurrence.
update public.dashboard_workflows w
set workflow = jsonb_set(
  w.workflow,
  '{specialized_flow,related_modules}',
  (
    select coalesce(jsonb_agg(d.value order by d.first_ordinality), '[]'::jsonb)
    from (
      select value, min(ordinality) as first_ordinality
      from jsonb_array_elements(w.workflow->'specialized_flow'->'related_modules') with ordinality
      group by value
    ) d
  ),
  false
),
workflow_version = workflow_version + 1,
updated_at = now()
where w.is_enabled
  and jsonb_typeof(w.workflow->'specialized_flow'->'related_modules') = 'array'
  and (
    select count(*) from jsonb_array_elements(w.workflow->'specialized_flow'->'related_modules')
  ) > (
    select count(distinct value) from jsonb_array_elements(w.workflow->'specialized_flow'->'related_modules') as x(value)
  );
