
update public.dashboard_workflows
set workflow=jsonb_set(
  workflow,
  '{ui_presentation}',
  jsonb_set(
    jsonb_set(
      coalesce(workflow->'ui_presentation','{}'::jsonb),
      '{background_image}',
      to_jsonb(case module_key
        when 'taj' then 'https://www.eilles.com/website/_default_upload_bucket/text-media/3695/image-thumb__3695__eilles-text-media-image/ChatGPT%20Image%203.%20M%C3%A4rz%202026%2C%2015_10_41.d4322e4e.png'
when 'alfa' then 'https://miro.medium.com/v2/resize%3Afit%3A1200/1%2APaPbtHkYCbWUqD6HqrTEfg.png'
when 'growth' then 'https://www.engagedheadhunters.com/blog/pe-cfo-featured.webp'
when 'smart' then 'https://miro.medium.com/v2/resize%3Afit%3A1024/1%2Av5kxWz9a5zrNqrT0Tt_40g.jpeg'
when 'taj.crm' then 'https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=480&h=480&q=78'
when 'taj.missions' then 'https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?auto=format&fit=crop&w=480&h=480&q=78'
when 'taj.products' then 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&w=480&h=480&q=78'
when 'taj.reports' then 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=480&h=480&q=78'
when 'taj.sales' then 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=480&h=480&q=78'
when 'alfa.accounts' then 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=480&h=480&q=78'
when 'alfa.opportunities' then 'https://images.unsplash.com/photo-1520607162513-77705c0f0d4a?auto=format&fit=crop&w=480&h=480&q=78'
when 'alfa.requirements' then 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=480&h=480&q=78'
when 'alfa.evidence' then 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=480&h=480&q=78'
when 'alfa.suppliers' then 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=480&h=480&q=78'
when 'alfa.quotes' then 'https://images.unsplash.com/photo-1554224154-22dec7ec8818?auto=format&fit=crop&w=480&h=480&q=78'
when 'alfa.proposals' then 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=480&h=480&q=78'
when 'alfa.followups' then 'https://images.unsplash.com/photo-1506784983877-45594efa4cbe?auto=format&fit=crop&w=480&h=480&q=78'
when 'alfa.analytics' then 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=480&h=480&q=78'
when 'growth.finance' then 'https://images.unsplash.com/photo-1579621970563-ebec7560ff3e?auto=format&fit=crop&w=480&h=480&q=78'
when 'growth.fitness' then 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=480&h=480&q=78'
when 'growth.habits' then 'https://images.unsplash.com/photo-1499209974431-9dddcece7f88?auto=format&fit=crop&w=480&h=480&q=78'
when 'growth.health' then 'https://images.unsplash.com/photo-1505751172876-fa1923c5c528?auto=format&fit=crop&w=480&h=480&q=78'
when 'growth.learning' then 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=480&h=480&q=78'
when 'growth.routine' then 'https://images.unsplash.com/photo-1506784983877-45594efa4cbe?auto=format&fit=crop&w=480&h=480&q=78'
when 'smart.overview' then 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=480&h=480&q=78'
when 'smart.cross_analysis' then 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=480&h=480&q=78'
when 'smart.priorities' then 'https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?auto=format&fit=crop&w=480&h=480&q=78'
when 'smart.risks' then 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=480&h=480&q=78'
        else coalesce(workflow->'ui_presentation'->>'background_image','')
      end),true
    ),
    '{workspace_pattern}',
    to_jsonb(case module_key
      when 'taj' then 'coffee_roastery_command'
when 'alfa' then 'b2b_command_center'
when 'growth' then 'human_performance_lab'
when 'smart' then 'executive_intelligence'
when 'taj.crm' then 'customer_casefiles_visit_timeline'
when 'taj.missions' then 'route_mission_command'
when 'taj.products' then 'catalog_product_detail_price_history'
when 'taj.reports' then 'analytics_drilldown'
when 'taj.sales' then 'customer_order_invoice_casefiles'
when 'alfa.accounts' then 'organization_casefile'
when 'alfa.opportunities' then 'opportunity_pipeline'
when 'alfa.requirements' then 'needs_matrix'
when 'alfa.evidence' then 'evidence_chain'
when 'alfa.suppliers' then 'supplier_due_diligence'
when 'alfa.quotes' then 'quote_comparison'
when 'alfa.proposals' then 'proposal_builder'
when 'alfa.followups' then 'followup_queue'
when 'alfa.analytics' then 'commercial_analytics'
when 'growth.finance' then 'finance_dashboard'
when 'growth.fitness' then 'training_log'
when 'growth.habits' then 'habit_tracker'
when 'growth.health' then 'daily_wellbeing'
when 'growth.learning' then 'learning_path'
when 'growth.routine' then 'daily_planner'
when 'smart.overview' then 'executive_overview'
when 'smart.cross_analysis' then 'cross_module_analysis'
when 'smart.priorities' then 'prioritized_action_queue'
when 'smart.risks' then 'risk_opportunity_review'
      else coalesce(workflow->'ui_presentation'->>'workspace_pattern','profile_workbench')
    end),true
  ),true
),
workflow_version=workflow_version+1,
updated_at=now()
where is_enabled=true;
