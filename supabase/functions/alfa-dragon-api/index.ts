import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigin = (origin: string | null) => {
  if (!origin) return false;
  if (origin === "capacitor://localhost" || origin === "http://localhost" || origin === "https://localhost") return true;
  try {
    const u = new URL(origin);
    const allowedHosts = new Set([
      "alfa-dragon.armanprok0099.workers.dev",
      "alfa-dragon--dragon-preview-21b83ivn.web.app",
      "alfa-dragon.web.app",
      "alfa-dragon.firebaseapp.com",
      "armanprok0099-star.github.io"
    ]);
    return u.protocol === "https:" && allowedHosts.has(u.hostname);
  } catch { return false; }
};
const headersFor = (req: Request) => {
  const origin = req.headers.get("Origin");
  return {
    ...(allowedOrigin(origin) ? { "Access-Control-Allow-Origin": origin!, "Vary": "Origin" } : {}),
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-retry-count, traceparent, tracestate, baggage",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json",
  };
};
const json = (req: Request, status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: headersFor(req) });
const keyPattern = /^[a-zA-Z_][a-zA-Z0-9_]*$/;
const modulePattern = /^(taj|alfa|growth|smart)(\.[a-z][a-z0-9_]*)*$/;
const rangeOperators = new Set(["gt","gte","lt","lte","neq"]);
const normalizeNeighborhood = (value: string) => value
  .replace(/[يى]/g, "ی")
  .replace(/ك/g, "ک")
  .replace(/[\u200c\u200f]/g, " ")
  .replace(/\s+/g, " ")
  .trim();


Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: headersFor(req) });
  if (req.method !== "POST") return json(req, 405, { error: "POST_REQUIRED" });
  const authHeader = req.headers.get("Authorization");
  const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader : null;
  const url = Deno.env.get("SUPABASE_URL");
  const parseKeySet = (name: string) => {
    try { return JSON.parse(Deno.env.get(name) || "{}") as Record<string, string>; }
    catch { return {}; }
  };
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? parseKeySet("SUPABASE_PUBLISHABLE_KEYS").default;
  if (!url || !anonKey) return json(req, 500, { error: "SERVER_CONFIGURATION_MISSING" });
  const userDb = createClient(url, anonKey, { global: { headers: bearerToken ? { Authorization: bearerToken } : {} }, auth: { persistSession: false, autoRefreshToken: false } });
  const authData = { user: null as { id: string; email?: string; app_metadata?: Record<string, unknown> } | null };
  if (bearerToken) {
    const { data, error } = await userDb.auth.getUser();
    if (error || !data.user) return json(req, 401, { error: "INVALID_SESSION" });
    authData.user = { id: data.user.id, email: data.user.email ?? undefined, app_metadata: (data.user.app_metadata ?? {}) as Record<string, unknown> };
  }
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json(req, 400, { error: "INVALID_JSON" }); }
  if (JSON.stringify(body).length > 1000000) return json(req, 413, { error: "REQUEST_TOO_LARGE" });
  const action = body.action;
  const cafeInput = body.cafe && typeof body.cafe === "object" && !Array.isArray(body.cafe) ? body.cafe as Record<string, unknown> : {};
  if (!authData.user) return json(req, 401, { error: "AUTH_REQUIRED" });
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!serviceRoleKey) return json(req, 503, { error: "SERVER_REGISTRY_ACCESS_UNAVAILABLE" });
  const registryDb = createClient(url, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });

  const isTajOperator = authData.user?.app_metadata?.dashboard_role === "taj_operator";
  const canAccessModule = (key: string) => !isTajOperator || key === "taj" || key.startsWith("taj.");

  if (action === "modules") {
    const { data, error } = await registryDb.from("dashboard_modules").select("module_key,title,is_enabled,parent_key,sort_order").eq("is_enabled", true).order("sort_order");
    if (error) return json(req, 500, { error: "MODULE_CATALOG_UNAVAILABLE" });
    return json(req, 200, { modules: (data ?? []).filter((row: any) => canAccessModule(row.module_key)) });
  }

  if (action === "bootstrap") {
    const [{ data: modules, error: moduleErr }, { data: workflows, error: workflowErr }, { data: dashboardConfigRow, error: configErr }] = await Promise.all([
      registryDb.from("dashboard_modules").select("module_key,title,is_enabled,parent_key,sort_order").eq("is_enabled", true).order("sort_order"),
      registryDb.from("dashboard_workflows").select("module_key,workflow_version,navigation_mode,write_policy,source_tables,workflow,is_enabled").eq("is_enabled", true),
      registryDb.from("dashboard_config").select("config_version,config,updated_at").eq("singleton", true).maybeSingle()
    ]);
    if (moduleErr || workflowErr || configErr || !dashboardConfigRow?.config) return json(req, 503, { ready: false, error: "BOOTSTRAP_REGISTRY_UNAVAILABLE" });
    const dashboardConfig = dashboardConfigRow.config;
    const moduleRows = modules ?? [], workflowRows = workflows ?? [];
    const moduleKeys = moduleRows.map((m: any) => m.module_key);
    const workflowKeys = workflowRows.map((w: any) => w.module_key);
    const moduleKeySet = new Set(moduleKeys);
    const workflowKeySet = new Set(workflowKeys);
    const rootKeys = moduleRows.filter((m: any) => m.parent_key === null).map((m: any) => m.module_key).sort();
    const expectedRoots = ["alfa", "growth", "smart", "taj"];
    const missingWorkflows = moduleKeys.filter((k: string) => !workflowKeySet.has(k));
    const extraWorkflows = workflowKeys.filter((k: string) => !moduleKeySet.has(k));
    const duplicateModules = moduleKeys.length !== moduleKeySet.size;
    const duplicateWorkflows = workflowKeys.length !== workflowKeySet.size;
    const invalidKeys = moduleRows.filter((m: any) => typeof m.module_key !== "string" || !modulePattern.test(m.module_key)).map((m: any) => String(m.module_key));
    const invalidParents = moduleRows.filter((m: any) => m.parent_key !== null && (!moduleKeySet.has(m.parent_key) || !expectedRoots.includes(m.parent_key))).map((m: any) => m.module_key);
    const invalidSort = moduleRows.filter((m: any) => !Number.isInteger(m.sort_order) || m.sort_order < 1).map((m: any) => m.module_key);
    const invalidNavigation = workflowRows.filter((w: any) => w.navigation_mode !== "in_place").map((w: any) => w.module_key);
    const invalidSources = workflowRows.filter((w: any) => !Array.isArray(w.source_tables) || w.source_tables.some((t: any) => typeof t !== "string" || !keyPattern.test(t))).map((w: any) => w.module_key);
    const invalidStages = workflowRows.filter((w: any) => !Array.isArray(w.workflow?.stages) || !w.workflow.stages.length || !w.workflow.stages.some((stage: any) => stage.id === w.workflow.entry_stage)).map((w: any) => w.module_key);
    const sourceTables = Array.from(new Set(workflowRows.flatMap((w: any) => Array.isArray(w.source_tables) ? w.source_tables : []))).sort();
    const tableChecks: any[] = [];
    for (let offset = 0; offset < sourceTables.length; offset += 6) {
      const batch = await Promise.all(sourceTables.slice(offset, offset + 6).map(async (table: string) => {
        if (!keyPattern.test(table)) return { table, status: "invalid_name", visible_rows: null, global_rows_present: null, error_code: null };
        const { count: visibleCount, error: accessError } = await userDb.from(table).select("*", { count: "exact", head: true });
        if (accessError) {
          const missing = accessError.code === "42P01" || accessError.code === "PGRST205";
          return { table, status: missing ? "missing" : "access_error", visible_rows: null, global_rows_present: null, error_code: accessError.code ?? null };
        }
        const visibleRows = visibleCount ?? 0;
        // Count only rows visible to this authenticated user. Do not query or expose cross-organization totals.
        const status = visibleRows === 0 ? "empty_or_rls_filtered" : "ok";
        return { table, status, visible_rows: visibleRows, global_rows_present: null, error_code: null };
      }));
      tableChecks.push(...batch);
    }
    const { data: backupHealth, error: backupError } = await registryDb.rpc("alfa_dragon_check_daily_backup_health");
    const configuredRootKeys = Array.isArray(dashboardConfig.roots) ? dashboardConfig.roots.map((root: any) => root.key).sort() : [];
    const navigationValid = dashboardConfig.navigation?.mode === "in_place"
      && dashboardConfig.navigation?.back === "one_level_at_a_time"
      && dashboardConfig.navigation?.intermediate_chat_messages === false;
    const validationErrors = [
      ...(rootKeys.join("|") !== expectedRoots.join("|") ? ["ROOT_MODULES_MISMATCH"] : []),
      ...(configuredRootKeys.join("|") !== expectedRoots.join("|") ? ["CONFIG_ROOTS_MISMATCH"] : []),
      ...(!navigationValid ? ["DASHBOARD_NAVIGATION_CONFIG_INVALID"] : []),
      ...(duplicateModules ? ["DUPLICATE_MODULES"] : []),
      ...(duplicateWorkflows ? ["DUPLICATE_WORKFLOWS"] : []),
      ...(missingWorkflows.length ? ["MISSING_WORKFLOWS:" + missingWorkflows.join(",")] : []),
      ...(extraWorkflows.length ? ["ORPHAN_WORKFLOWS:" + extraWorkflows.join(",")] : []),
      ...(invalidKeys.length ? ["INVALID_MODULE_KEYS:" + invalidKeys.join(",")] : []),
      ...(invalidParents.length ? ["INVALID_PARENT_KEYS:" + invalidParents.join(",")] : []),
      ...(invalidSort.length ? ["INVALID_SORT_ORDER:" + invalidSort.join(",")] : []),
      ...(invalidNavigation.length ? ["INVALID_NAVIGATION:" + invalidNavigation.join(",")] : []),
      ...(invalidSources.length ? ["INVALID_SOURCE_TABLES:" + invalidSources.join(",")] : []),
      ...(invalidStages.length ? ["INVALID_WORKFLOW_STAGES:" + invalidStages.join(",")] : [])
    ];
    const visibleModules = moduleRows.filter((row: any) => canAccessModule(row.module_key));
    const visibleWorkflows = workflowRows.filter((row: any) => canAccessModule(row.module_key));
    const visibleTables = new Set(visibleWorkflows.flatMap((row: any) => Array.isArray(row.source_tables) ? row.source_tables : []));
    const visibleChecks = tableChecks.filter((row: any) => visibleTables.has(row.table));
    const visibleConfig = isTajOperator
      ? { ...dashboardConfig, roots: Array.isArray(dashboardConfig.roots) ? dashboardConfig.roots.filter((root: any) => root.key === "taj") : [] }
      : dashboardConfig;
    return json(req, validationErrors.length ? 207 : 200, {
      ready: validationErrors.length === 0, read_at: new Date().toISOString(),
      module_count: visibleModules.length, workflow_count: visibleWorkflows.length,
      modules: visibleModules, workflows: visibleWorkflows,
      dashboard_config: { version: dashboardConfigRow.config_version, updated_at: dashboardConfigRow.updated_at, ...visibleConfig },
      table_checks: visibleChecks,
      backup_health: backupError ? { status: "unknown", error: "BACKUP_HEALTH_UNAVAILABLE" } : backupHealth,
      validation_errors: validationErrors
    });
  }

  const moduleKey = body.module_key;
  if (typeof moduleKey !== "string" || !modulePattern.test(moduleKey)) return json(req, 400, { error: "INVALID_MODULE_KEY" });
  if (!canAccessModule(moduleKey)) return json(req, 403, { error: "MODULE_ACCESS_DENIED" });
  const registryModuleKey = moduleKey;
  const { data: moduleRow, error: moduleError } = await registryDb.from("dashboard_modules").select("module_key,is_enabled,parent_key").eq("module_key", registryModuleKey).maybeSingle();
  if (moduleError || !moduleRow?.is_enabled) return json(req, 404, { error: "MODULE_NOT_FOUND" });
  const { data: workflow, error: workflowError } = await registryDb.from("dashboard_workflows").select("module_key,workflow_version,navigation_mode,write_policy,workflow,source_tables,is_enabled").eq("module_key", registryModuleKey).maybeSingle();
  if (workflowError || !workflow?.is_enabled) return json(req, 409, { error: "WORKFLOW_NOT_CONFIGURED" });


  if (action === "growth_learning_create_mission") {
    if (moduleKey !== "growth.learning" || workflow.write_policy !== "confirm") return json(req, 403, { error: "LEARNING_MISSION_WRITE_NOT_ALLOWED" });
    if (body.confirm_final_write !== true) return json(req, 409, { error: "FINAL_CONFIRMATION_REQUIRED" });
    const { data, error } = await userDb.rpc("growth_learning_create_mission", {
      p_organization_id: body.organization_id,
      p_title: body.title,
      p_skill: body.skill,
      p_current_level: body.current_level ?? null,
      p_expected_result: body.expected_result,
      p_starts_on: body.starts_on,
      p_duration_days: body.duration_days,
      p_steps: body.steps
    });
    if (error) return json(req, error.code === "42501" ? 403 : 400, { error: "LEARNING_MISSION_CREATE_FAILED", code: error.code, message: error.message });
    return json(req, 200, { saved: true, mission_id: data });
  }

  if (action === "growth_learning_step_action") {
    if (moduleKey !== "growth.learning" || workflow.write_policy !== "confirm") return json(req, 403, { error: "LEARNING_STEP_WRITE_NOT_ALLOWED" });
    if (body.confirm_final_write !== true) return json(req, 409, { error: "FINAL_CONFIRMATION_REQUIRED" });
    const { data, error } = await userDb.rpc("growth_learning_update_step", {
      p_step_id: body.step_id,
      p_action: body.step_action,
      p_rejection_reason: body.rejection_reason ?? null
    });
    if (error) return json(req, error.code === "42501" ? 403 : 400, { error: "LEARNING_STEP_UPDATE_FAILED", code: error.code, message: error.message });
    return json(req, 200, { saved: true, step: data });
  }

  if (action === "neighborhood_search") {
    if (!authData.user) return json(req, 401, { error: "AUTH_REQUIRED_FOR_USER_SCOPED_OPERATION" });
    if (moduleKey !== "taj.crm") return json(req, 403, { error: "NEIGHBORHOOD_SEARCH_NOT_ALLOWED" });
    const rawQuery = typeof body.query === "string" ? body.query.trim() : "";
    const query = normalizeNeighborhood(rawQuery);
    if (query.length < 2 || query.length > 80) return json(req, 400, { error: "QUERY_LENGTH_INVALID" });
    const pattern = "%" + query.replace(/[\\%_]/g, (ch) => "\\" + ch) + "%";
    const rawDistrict = body.municipality_district;
    const district = rawDistrict === undefined || rawDistrict === null || rawDistrict === "" ? null : Number(rawDistrict);
    if (district !== null && (!Number.isInteger(district) || district < 1 || district > 22)) return json(req, 400, { error: "INVALID_MUNICIPALITY_DISTRICT" });
    const rawLimit = Number(body.limit);
    const limit = Number.isInteger(rawLimit) ? Math.max(1, Math.min(rawLimit, 50)) : 20;
    let catalogQuery = userDb.from("taj_neighborhood_catalog")
      .select("id,canonical_name,normalized_name,municipality_district,validation_status")
      .ilike("normalized_name", pattern)
      .order("canonical_name", { ascending: true })
      .limit(limit);
    if (district !== null) catalogQuery = catalogQuery.eq("municipality_district", district);
    const [{ data: catalogRows, error: catalogError }, { data: aliasRows, error: aliasError }] = await Promise.all([
      catalogQuery,
      userDb.from("taj_neighborhood_aliases")
        .select("neighborhood_id,alias_name,validation_status")
        .ilike("normalized_alias", pattern)
        .limit(limit)
    ]);
    if (catalogError || aliasError) return json(req, 400, { error: "NEIGHBORHOOD_SEARCH_FAILED", code: catalogError?.code || aliasError?.code });
    const aliasIds = Array.from(new Set((aliasRows ?? []).map((x: any) => x.neighborhood_id)));
    let aliasCatalog: any[] = [];
    if (aliasIds.length) {
      let aliasCatalogQuery = userDb.from("taj_neighborhood_catalog")
        .select("id,canonical_name,normalized_name,municipality_district,validation_status")
        .in("id", aliasIds)
        .limit(limit);
      if (district !== null) aliasCatalogQuery = aliasCatalogQuery.eq("municipality_district", district);
      const { data, error } = await aliasCatalogQuery;
      if (error) return json(req, 400, { error: "NEIGHBORHOOD_ALIAS_LOOKUP_FAILED", code: error.code });
      aliasCatalog = data ?? [];
    }
    const byId = new Map<string, any>();
    for (const row of [...(catalogRows ?? []), ...aliasCatalog]) byId.set(row.id, { ...row, matched_aliases: [] });
    for (const alias of aliasRows ?? []) {
      const row = byId.get(alias.neighborhood_id);
      if (row) row.matched_aliases.push({ name: alias.alias_name, validation_status: alias.validation_status });
    }
    const results = Array.from(byId.values()).sort((a, b) => a.canonical_name.localeCompare(b.canonical_name, "fa")).slice(0, limit);
    return json(req, 200, { query: rawQuery, normalized_query: query, results, count: results.length, source: "live_supabase_catalog" });
  }

  if (action === "crm_candidates") {
    if (!authData.user) return json(req, 401, { error: "AUTH_REQUIRED_FOR_USER_SCOPED_OPERATION" });
    if (moduleKey !== "taj.crm") return json(req, 403, { error: "CRM_LOOKUP_NOT_ALLOWED" });
    const { data, error } = await userDb.rpc("alfa_dragon_find_cafe_candidates", {
      p_organization_id: body.organization_id,
      p_name: typeof body.name === "string" ? body.name : null,
      p_phone: typeof body.phone === "string" ? body.phone : null,
      p_address: typeof body.address === "string" ? body.address : null,
      p_territory_id: typeof body.territory_id === "string" ? body.territory_id : null
    });
    if (error) return json(req, error.code === "42501" ? 403 : 400, { error: "CRM_LOOKUP_FAILED", code: error.code });
    return json(req, 200, { candidates: data ?? [] });
  }

  if (action === "crm_profile_history") {
    if (!authData.user) return json(req, 401, { error: "AUTH_REQUIRED_FOR_USER_SCOPED_OPERATION" });
    if (moduleKey !== "taj.crm") return json(req, 403, { error: "CRM_HISTORY_NOT_ALLOWED" });
    const cafeId = body.cafe_id;
    const orgId = body.organization_id;
    if (typeof cafeId !== "string" || !/^[0-9a-f-]{36}$/i.test(cafeId) || typeof orgId !== "string" || !/^[0-9a-f-]{36}$/i.test(orgId)) return json(req, 400, { error: "INVALID_CAFE_OR_ORG_ID" });
    const [{ data: cafe, error: cafeError }, { data: reports, error: reportError }] = await Promise.all([
      userDb.from("cafes").select("*").eq("id", cafeId).eq("organization_id", orgId).maybeSingle(),
      userDb.from("visit_reports").select("*").eq("cafe_id", cafeId).eq("organization_id", orgId).order("created_at", { ascending: false }).limit(500)
    ]);
    if (cafeError || reportError) return json(req, 400, { error: "CRM_HISTORY_READ_FAILED", code: cafeError?.code || reportError?.code });
    if (!cafe) return json(req, 404, { error: "CAFE_NOT_FOUND" });
    return json(req, 200, { cafe, reports: reports ?? [] });
  }

  if (action === "push_register") {
    if (!authData.user) return json(req, 401, { error: "AUTH_REQUIRED_FOR_USER_SCOPED_OPERATION" });
    if (moduleKey !== "taj.crm") return json(req, 403, { error: "PUSH_REGISTRATION_NOT_ALLOWED" });
    const orgId = body.organization_id;
    const identity = body.identity;
    const sub = body.subscription;
    if (typeof orgId !== "string" || !/^[0-9a-f-]{36}$/i.test(orgId) || typeof identity !== "string" || identity.length < 8 || identity.length > 2048 || !sub || typeof sub !== "object" || Array.isArray(sub)) return json(req, 400, { error: "INVALID_PUSH_SUBSCRIPTION" });
    const isWeb = typeof (sub as any).endpoint === "string" && typeof (sub as any).keys?.p256dh === "string" && typeof (sub as any).keys?.auth === "string";
    const isFcm = typeof (sub as any).fcmToken === "string";
    const isApns = typeof (sub as any).apnsToken === "string";
    if (!isWeb && !isFcm && !isApns) return json(req, 400, { error: "UNSUPPORTED_PUSH_SUBSCRIPTION" });
    const platform = typeof (sub as any).platform === "string" ? (sub as any).platform : isWeb ? "web" : "native";
    const { data, error } = await userDb.from("push_subscriptions").upsert({
      organization_id: orgId, user_id: authData.user.id, identity, platform, subscription: sub, updated_at: new Date().toISOString()
    }, { onConflict: "organization_id,user_id,identity" }).select("id,platform").single();
    if (error) return json(req, error.code === "42501" ? 403 : 400, { error: "PUSH_SUBSCRIPTION_SAVE_FAILED", code: error.code });
    return json(req, 200, { saved: true, subscription: data });
  }

  if (action === "push_remove") {
    if (!authData.user) return json(req, 401, { error: "AUTH_REQUIRED_FOR_USER_SCOPED_OPERATION" });
    if (moduleKey !== "taj.crm") return json(req, 403, { error: "PUSH_REGISTRATION_NOT_ALLOWED" });
    const orgId = body.organization_id;
    const identity = body.identity;
    if (typeof orgId !== "string" || !/^[0-9a-f-]{36}$/i.test(orgId) || typeof identity !== "string" || identity.length < 8 || identity.length > 2048) return json(req, 400, { error: "INVALID_PUSH_IDENTITY" });
    const { data, error } = await userDb.from("push_subscriptions").delete().eq("organization_id", orgId).eq("user_id", authData.user.id).eq("identity", identity).select("id");
    if (error) return json(req, error.code === "42501" ? 403 : 400, { error: "PUSH_SUBSCRIPTION_DELETE_FAILED", code: error.code });
    return json(req, 200, { removed: (data ?? []).length > 0 });
  }

  if (action === "workflow") return json(req, 200, { workflow });

  if (action === "event") {
    if (!authData.user) return json(req, 401, { error: "AUTH_REQUIRED_FOR_USER_SCOPED_OPERATION" });
    const orgId = body.organization_id;
    const operationId = body.operation_id;
    const stageKey = body.stage_key;
    const eventType = body.event_type;
    const status = body.result_status ?? "recorded";
    if (typeof orgId !== "string" || !/^[0-9a-f-]{36}$/i.test(orgId) || typeof operationId !== "string" || !/^[0-9a-f-]{36}$/i.test(operationId)) return json(req, 400, { error: "INVALID_OPERATION_OR_ORG_ID" });
    if (typeof stageKey !== "string" || stageKey.length < 1 || stageKey.length > 80 || typeof eventType !== "string" || eventType.length < 1 || eventType.length > 80) return json(req, 400, { error: "INVALID_EVENT" });
    if (!["recorded","succeeded","failed","cancelled"].includes(String(status))) return json(req, 400, { error: "INVALID_EVENT_STATUS" });
    const payload = body.payload && typeof body.payload === "object" && !Array.isArray(body.payload) ? body.payload : {};
    if (JSON.stringify(payload).length > 8000) return json(req, 413, { error: "EVENT_PAYLOAD_TOO_LARGE" });
    const { data, error } = await userDb.from("operation_events").insert({
      operation_id: operationId, organization_id: orgId, actor_id: authData.user.id,
      module_key: moduleKey, entity_table: typeof body.entity_table === "string" ? body.entity_table : null,
      entity_id: typeof body.entity_id === "string" ? body.entity_id : null,
      stage_key: stageKey, event_type: eventType, result_status: status, payload, timezone: "Asia/Tehran"
    }).select("id,operation_id,stage_key,event_type,result_status,occurred_at").single();
    if (error) return json(req, error.code === "42501" ? 403 : 400, { error: "EVENT_WRITE_FAILED", code: error.code });
    return json(req, 200, { saved: true, event: data });
  }

  if (action === "crm_finalize_draft") {
    if (!authData.user) return json(req, 401, { error: "AUTH_REQUIRED_FOR_USER_SCOPED_OPERATION" });
    if (moduleKey !== "taj.crm" || workflow.write_policy !== "confirm") return json(req, 403, { error: "CRM_FINALIZE_NOT_ALLOWED" });
    if (body.confirm_final_write !== true) return json(req, 409, { error: "FINAL_CONFIRMATION_REQUIRED" });
    if (body.cafe_id == null) {
    const lookup = await userDb.rpc("alfa_dragon_find_cafe_candidates", {
      p_organization_id: body.organization_id,
      p_name: typeof cafeInput.name === "string" ? cafeInput.name : null,
      p_phone: typeof cafeInput.phone === "string" ? cafeInput.phone : null,
      p_address: typeof cafeInput.address === "string" ? cafeInput.address : null,
      p_territory_id: typeof body.territory_id === "string" ? body.territory_id : null
    });
    if (lookup.error) return json(req, 400, { error: "CRM_LOOKUP_FAILED", code: lookup.error.code });
    if ((lookup.data ?? []).length) return json(req, 409, { error: "CAFE_MATCH_REQUIRES_SELECTION", candidates: lookup.data });
    }
    const args = {
      p_organization_id: body.organization_id,
      p_operation_id: body.operation_id,
      p_visit_report_id: body.visit_report_id,
      p_territory_id: body.territory_id ?? null,
      p_territory: body.territory ?? {},
      p_cafe: body.cafe ?? {},
      p_contact: body.contact ?? null,
      p_update_profile: body.update_profile === true,
      p_followup: body.followup ?? null,
      p_events: Array.isArray(body.events) ? body.events : []
    };
    const { data, error } = await userDb.rpc("alfa_dragon_finalize_crm_draft", args);
    if (error) return json(req, error.code === "42501" ? 403 : 400, { error: "CRM_FINALIZE_FAILED", code: error.code, message: error.message });
    return json(req, 200, { saved: true, data });
  }

  if (action === "crm_commit") {
    if (!authData.user) return json(req, 401, { error: "AUTH_REQUIRED_FOR_USER_SCOPED_OPERATION" });
    if (moduleKey !== "taj.crm" || workflow.write_policy !== "confirm") return json(req, 403, { error: "CRM_COMMIT_NOT_ALLOWED" });
    if (body.confirm_final_write !== true) return json(req, 409, { error: "FINAL_CONFIRMATION_REQUIRED" });
    if (body.cafe_id == null) {
    const lookup = await userDb.rpc("alfa_dragon_find_cafe_candidates", {
      p_organization_id: body.organization_id,
      p_name: typeof cafeInput.name === "string" ? cafeInput.name : null,
      p_phone: typeof cafeInput.phone === "string" ? cafeInput.phone : null,
      p_address: typeof cafeInput.address === "string" ? cafeInput.address : null,
      p_territory_id: typeof body.territory_id === "string" ? body.territory_id : null
    });
    if (lookup.error) return json(req, 400, { error: "CRM_LOOKUP_FAILED", code: lookup.error.code });
    if ((lookup.data ?? []).length) return json(req, 409, { error: "CAFE_MATCH_REQUIRES_SELECTION", candidates: lookup.data });
    }
    const args = {
      p_organization_id: body.organization_id,
      p_operation_id: body.operation_id,
      p_territory_id: body.territory_id ?? null,
      p_territory: body.territory ?? {},
      p_cafe_id: body.cafe_id ?? null,
      p_cafe: body.cafe ?? {},
      p_contact_id: body.contact_id ?? null,
      p_contact: body.contact ?? null,
      p_update_profile: body.update_profile === true,
      p_visit: body.visit ?? {},
      p_followup: body.followup ?? null,
      p_events: Array.isArray(body.events) ? body.events : []
    };
    const { data, error } = await userDb.rpc("alfa_dragon_commit_crm_visit", args);
    if (error) return json(req, error.code === "42501" ? 403 : 400, { error: "CRM_COMMIT_FAILED", code: error.code, message: error.message });
    return json(req, 200, { saved: true, data });
  }

  const relation = body.table;
  if (typeof relation !== "string" || !keyPattern.test(relation) || !Array.isArray(workflow.source_tables) || !workflow.source_tables.includes(relation)) return json(req, 403, { error: "RELATION_NOT_ALLOWED_FOR_MODULE" });
  const filters = body.filters && typeof body.filters === "object" && !Array.isArray(body.filters) ? body.filters as Record<string, unknown> : {};
  for (const [field, value] of Object.entries(filters)) {
    if (!keyPattern.test(field) || value === undefined || value === null || typeof value === "object") return json(req, 400, { error: "INVALID_FILTER" });
  }

  if (action === "read") {
    const rawLimit = Number(body.limit);
    const limit = Number.isInteger(rawLimit) ? Math.max(1, Math.min(rawLimit, 500)) : 50;
    const rawOffset = body.offset === undefined ? 0 : Number(body.offset);
    if (!Number.isSafeInteger(rawOffset) || rawOffset < 0 || rawOffset > 1000000) return json(req, 400, { error: "INVALID_OFFSET" });
    const rangeFilters = body.range_filters && typeof body.range_filters === "object" && !Array.isArray(body.range_filters) ? body.range_filters as Record<string, unknown> : {};
    for (const [field, operators] of Object.entries(rangeFilters)) {
      if (!keyPattern.test(field) || !operators || typeof operators !== "object" || Array.isArray(operators)) return json(req, 400, { error: "INVALID_RANGE_FILTER" });
      for (const [operator, value] of Object.entries(operators as Record<string, unknown>)) if (!rangeOperators.has(operator) || value === null || value === undefined || typeof value === "object") return json(req, 400, { error: "INVALID_RANGE_OPERATOR" });
    }
    const orderBy = body.order_by;
    if (orderBy !== undefined && (typeof orderBy !== "string" || !keyPattern.test(orderBy))) return json(req, 400, { error: "INVALID_ORDER_BY" });
    if (body.ascending !== undefined && typeof body.ascending !== "boolean") return json(req, 400, { error: "INVALID_SORT_DIRECTION" });
    let query: any = userDb.from(relation).select("*", { count: "exact" });
    for (const [field, value] of Object.entries(filters)) query = query.eq(field, value as string | number | boolean);
    for (const [field, operators] of Object.entries(rangeFilters)) for (const [operator, value] of Object.entries(operators as Record<string, unknown>)) query = query[operator as "gt" | "gte" | "lt" | "lte" | "neq"](field, value as string | number | boolean);
    if (typeof orderBy === "string") query = query.order(orderBy, { ascending: body.ascending !== false });
    query = query.range(rawOffset, rawOffset + limit - 1);
    const { data, error, count } = await query;
    if (error) return json(req, error.code === "42501" ? 403 : 400, { error: "READ_FAILED", code: error.code });
    const rows = data ?? [], totalCount = count ?? rows.length, nextOffset = rawOffset + rows.length < totalCount ? rawOffset + rows.length : null;
    return json(req, 200, { rows, count: rows.length, total_count: totalCount, limit, offset: rawOffset, next_offset: nextOffset, has_more: nextOffset !== null });
  }

  if (action !== "write") return json(req, 400, { error: "UNKNOWN_ACTION" });
  if (workflow.write_policy !== "confirm") return json(req, 403, { error: "MODULE_IS_READ_ONLY" });
  if (body.confirm_final_write !== true) return json(req, 409, { error: "FINAL_CONFIRMATION_REQUIRED" });
  if (body.operation === "delete") return json(req, 403, { error: "DELETE_DISABLED" });
  if (relation === "visit_reports") return json(req, 403, { error: "CRM_VISIT_RPC_REQUIRED" });
  if (relation === "product_price_versions") return json(req, 403, { error: "PRODUCT_PRICE_RPC_REQUIRED" });
  const operationalContract = workflow.workflow?.operational_contract;
  const allowedWriteTables = Array.isArray(operationalContract?.write_tables) ? operationalContract.write_tables : [];
  if (operationalContract?.mode !== "confirm_write" || !allowedWriteTables.includes(relation)) {
    return json(req, 403, { error: "TABLE_NOT_APPROVED_FOR_WRITE" });
  }
  if (body.operation !== "insert" && body.operation !== "update") return json(req, 400, { error: "INVALID_WRITE_OPERATION" });
  if (!body.record || typeof body.record !== "object" || Array.isArray(body.record)) return json(req, 400, { error: "RECORD_REQUIRED" });
  let result: any;
  if (body.operation === "insert") result = await userDb.from(relation).insert(body.record).select("*").single();
  else if (body.operation === "update") {
    if (!Object.keys(filters).length) return json(req, 400, { error: "FILTER_REQUIRED_FOR_UPDATE" });
    let q = userDb.from(relation).update(body.record);
    for (const [field, value] of Object.entries(filters)) q = q.eq(field, value as string | number | boolean);
    result = await q.select("*");
  } else return json(req, 400, { error: "INVALID_WRITE_OPERATION" });
  if (result.error) return json(req, result.error.code === "42501" ? 403 : 400, { error: "WRITE_FAILED", code: result.error.code });
  return json(req, 200, { saved: true, data: result.data });
});