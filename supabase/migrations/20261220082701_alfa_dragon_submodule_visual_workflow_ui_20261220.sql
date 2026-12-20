
update public.dashboard_workflows
set workflow=jsonb_set(
  coalesce(workflow,'{}'::jsonb),
  '{ui_presentation}',
  jsonb_build_object(
    'background_image',case split_part(module_key,'.',1)
      when 'taj' then 'https://www.eilles.com/website/_default_upload_bucket/text-media/3695/image-thumb__3695__eilles-text-media-image/ChatGPT%20Image%203.%20M%C3%A4rz%202026%2C%2015_10_41.d4322e4e.png'
      when 'alfa' then 'https://miro.medium.com/v2/resize%3Afit%3A1200/1%2APaPbtHkYCbWUqD6HqrTEfg.png'
      when 'growth' then 'https://www.engagedheadhunters.com/blog/pe-cfo-featured.webp'
      when 'smart' then 'https://miro.medium.com/v2/resize%3Afit%3A1024/1%2Av5kxWz9a5zrNqrT0Tt_40g.jpeg'
      else 'https://miro.medium.com/v2/resize%3Afit%3A1024/1%2Av5kxWz9a5zrNqrT0Tt_40g.jpeg' end,
    'accent',case split_part(module_key,'.',1)
      when 'taj' then '#9dffcf' when 'alfa' then '#65d9e8'
      when 'growth' then '#9dffcf' when 'smart' then '#dce4e8' else '#dce4e8' end,
    'workspace_pattern','profile_workbench',
    'workflow_navigation','interactive_stage_rail',
    'profile_cards','horizontal_casefile_with_collapsible_history',
    'background_treatment','cinematic_overlay',
    'preserve_existing_data',true
  ),true),
workflow_version=workflow_version+1,
updated_at=now()
where is_enabled=true;
