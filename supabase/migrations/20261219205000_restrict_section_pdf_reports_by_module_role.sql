
drop policy if exists generated_documents_taj_operator_section_scope on public.generated_documents;
create policy generated_documents_taj_operator_section_scope
on public.generated_documents as restrictive for select to authenticated
using (
 coalesce(auth.jwt()->'app_metadata'->>'dashboard_role','')<>'taj_operator'
 or record_type<>'section_report'
 or coalesce(report_payload->>'module','') like 'taj.%'
);
drop policy if exists generated_documents_taj_operator_section_insert_scope on public.generated_documents;
create policy generated_documents_taj_operator_section_insert_scope
on public.generated_documents as restrictive for insert to authenticated
with check (
 coalesce(auth.jwt()->'app_metadata'->>'dashboard_role','')<>'taj_operator'
 or record_type<>'section_report'
 or coalesce(report_payload->>'module','') like 'taj.%'
);
