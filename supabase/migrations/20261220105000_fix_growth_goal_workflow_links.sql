-- Keep workflow navigation targets aligned with the enabled Growth module registry.
-- growth_goals is surfaced through the existing growth.habits workspace; no module key
-- named growth.goals exists. Remove the self-link from growth.habits itself.
update public.dashboard_workflows
set workflow = jsonb_set(
  workflow,
  '{specialized_flow,related_modules}',
  case
    when module_key = 'growth.habits' then (
      select coalesce(jsonb_agg(value order by ordinality), '[]'::jsonb)
      from jsonb_array_elements(workflow->'specialized_flow'->'related_modules') with ordinality
      where value <> '"growth.goals"'::jsonb
    )
    else (
      select coalesce(jsonb_agg(
        case when value = '"growth.goals"'::jsonb then '"growth.habits"'::jsonb else value end
        order by ordinality
      ), '[]'::jsonb)
      from jsonb_array_elements(workflow->'specialized_flow'->'related_modules') with ordinality
    )
  end,
  false
),
workflow_version = workflow_version + 1,
updated_at = now()
where is_enabled
  and workflow->'specialized_flow'->'related_modules' @> '["growth.goals"]'::jsonb;
