alter table public.generated_documents drop constraint if exists generated_documents_record_type_check;
alter table public.generated_documents add constraint generated_documents_record_type_check
check(record_type=any(array['cafe','customer_contact','territory','product','product_price','daily_mission','invoice','visit_report','operational_mission','growth_day','growth_action','daily_task','customer_followup','section_report']::text[]));
