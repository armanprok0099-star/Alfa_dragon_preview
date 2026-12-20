-- Keep each enabled workflow's read allowlist aligned with its required source tables.
-- This changes workflow metadata only; no operational records are modified.
WITH normalized AS (
  SELECT
    module_key,
    ARRAY(
      SELECT DISTINCT table_name
      FROM unnest(
        COALESCE(source_tables, ARRAY[]::text[]) ||
        COALESCE(
          ARRAY(SELECT jsonb_array_elements_text(workflow->'specialized_flow'->'required_source_tables')),
          ARRAY[]::text[]
        )
      ) AS table_name
      ORDER BY table_name
    ) AS merged_tables,
    workflow
  FROM public.dashboard_workflows
  WHERE is_enabled = true
)
UPDATE public.dashboard_workflows AS target
SET
  source_tables = normalized.merged_tables,
  workflow = jsonb_set(
    COALESCE(normalized.workflow, '{}'::jsonb),
    '{operational_contract}',
    COALESCE(normalized.workflow->'operational_contract', '{}'::jsonb)
      || jsonb_build_object('read_tables', to_jsonb(normalized.merged_tables)),
    true
  ),
  workflow_version = target.workflow_version + 1,
  updated_at = now()
FROM normalized
WHERE target.module_key = normalized.module_key
  AND (
    target.source_tables IS DISTINCT FROM normalized.merged_tables
    OR COALESCE(target.workflow->'operational_contract'->'read_tables', '[]'::jsonb)
       IS DISTINCT FROM to_jsonb(normalized.merged_tables)
  );
