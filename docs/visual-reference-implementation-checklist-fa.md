# ALFA DRAGON — Visual Reference & Workflow Acceptance Specification

Date: 2026-12-20
Target branch: feature/shared-identity-profile-cards-alfa-accounts

## Source reference
The supplied 3x3 collage was split into nine ordered panel crops (panel-01 through panel-09) in the working session. The source collage is not to be used as a single page background. The extracted crops are currently working artifacts and have not yet been committed as nine binary assets in the repository.

## Approved product scope
- Four root modules only: TAJ, ALFA, GROWTH, SMART.
- Persian RTL interface, Jalali dates, Asia/Tehran time.
- Desktop web, responsive Android mobile web, and installed PWA standalone mode are in scope. Test viewport coverage includes portrait, landscape, compact widths, keyboard focus, and reduced-motion preference.
- Native Android app packaging and APK delivery are explicitly out of scope for this implementation pass.
- Existing records, fields, workflows, permissions, and histories must be preserved. Add capabilities; do not remove or overwrite existing data.
- No fake/demo records. No destructive actions.
- CRM writes require preview and explicit final confirmation. Unauthenticated users remain read-only.
- Production must not be changed without explicit final approval.

## Reference-to-product mapping
1. Circular futuristic control visual (collage cells 1 and 9): use as restrained identity language for the dashboard/home screen; do not replace the four-module navigation or obscure operational controls.
2. Coffee roastery photograph (cell 2): use only as a contextual TAJ/coffee visual where appropriate. It is not a generic background for unrelated modules.
3. Dark analytics and prediction panel (cell 3): adapt to SMART and analytical summaries; display only metrics backed by live data.
4. Contracts and filterable tables (cell 4): adapt to operational registers, contracts, searchable/filterable lists and status chips.
5. Trend and KPI panels (cell 5): adapt to sales, activity, goals and period comparisons; preserve source definitions and units.
6. Blue executive dashboard (cell 6): adapt to alert center, risk/status overview and multi-dimensional analytics; avoid fabricated heatmaps.
7. Compact operations overview (cell 7): adapt to module landing pages and executive summaries with drill-down to source records.
8. Premium dark metric cards (cell 8): use black/graphite surfaces, silver-to-champagne-gold gradients and restrained mint/neon-green accents.

## UI implementation rules
- Preserve the existing four-module hierarchy and every enabled workflow.
- Use compact horizontal customer/profile cards with initials avatars; expand to full detail panels.
- Keep histories collapsed by default, expandable on demand, with topic/date filters.
- Use drawers, modals and floating panels for detail-heavy workflows to reduce long scrolling.
- Tables, charts and KPI cards must be backed by actual source data and label missing/unavailable data honestly.
- Keep module-specific workflow and navigation; shared card components must not flatten specialized behavior.
- Keep green for success/confirmation and red for serious warnings or risky operations.
- Keep accessibility, touch targets and narrow-screen layout usable.

## Completion gates (web scope)
- [ ] Audit all 28 enabled workflows and their module metadata; map every workflow to the approved visual patterns without losing fields or actions.
- [ ] Audit and correct all 28 external background-image URLs; use local, licensed/approved assets and a suitable fallback. Never use UI screenshots as generic backgrounds.
- [ ] Implement the responsive shared visual system and reusable card, table, KPI, chart, drawer and history patterns.
- [ ] Implement module-specific layouts for TAJ, ALFA, GROWTH and SMART.
- [ ] Preserve authentication, RLS, access-profile gating and owner-only invite behavior.
- [ ] Preserve CRM preview/confirm gate and all existing write safety controls.
- [ ] Verify desktop and mobile layouts, navigation, empty/error/loading states and cache invalidation.
- [ ] Run repository CI and inspect the deployed Preview.
- [ ] Verify data-backed metrics and charts; no fabricated sample values.
- [ ] Record evidence and remaining blockers before requesting production approval.

## Explicitly deferred
- [ ] Native Android app packaging.
- [ ] APK generation/signing/distribution.

## Current evidence
- The source branch app entry point and index shell were inspected.
- The current shell still uses the four root module container and existing module panel.
- The collage was visually inspected and split into nine ordered image crops; the nine crops were also packaged into a ZIP in the working session. They are not yet committed as repository assets.
- A responsive visual refinement layer was committed to public/styles.css; the HTML asset version and service-worker shell cache were bumped to invalidate stale browser assets.
- No database records, workflow metadata, production deployment, or CRM operational records were changed.


## Cross-platform acceptance matrix (2026-12-20)

### Live registry inventory
A read-only Supabase query confirmed 28 enabled workflow definitions, grouped as:
- TAJ: 6
- ALFA: 10
- GROWTH: 7
- SMART: 5

No operational rows were created or modified during this inventory check.

### Implementation checks completed in source
- [x] HTML shell declares Persian language and RTL direction.
- [x] Viewport uses width=device-width and viewport-fit=cover.
- [x] PWA manifest declares display=standalone, scope=./ and start_url=./.
- [x] Service worker precaches the app shell and uses a versioned cache.
- [x] CSS includes compact-width two-column dashboard cards, narrow-phone spacing, landscape layout, keyboard focus, and reduced-motion handling.
- [x] Actual generated .dashboard-module-card class is explicitly targeted by the responsive visual layer.
- [x] Source CSS change synchronized to Preview main.

### Runtime acceptance status — NOT YET VERIFIED
| Platform / mode | Required runtime tests | Evidence |
|---|---|---|
| Desktop web | Login/session restore, all four modules, nested navigation/back, tables/forms/modals, keyboard, errors/loading | Not run in a real browser session |
| Android mobile web | Chrome portrait/landscape, 360–430 CSS px widths, touch targets, scrolling, drawers/dialogs, keyboard resize | Not run on a physical Android device |
| Android installed PWA | Install prompt/installation, standalone launch, cold restart, offline shell, update activation, auth redirect/return, push notification tap | Manifest and SW inspected; device runtime not run |
| Tablet-like viewport | Responsive overflow and grid behavior | CSS rules present; runtime not run |
| CRM authenticated write path | Preview -> explicit confirmation -> authenticated RPC -> audit record; no write without confirmation | Not executed; requires user session and explicit record-level preview |
| TAJ operator isolation | TAJ access allowed; ALFA/GROWTH/SMART blocked in UI and RLS | Policy/code review still required with operator session |
| Workflow coverage | Open each of 28 workflows; verify source tables, empty/error states, filters, forms, histories and actions | Not run end-to-end |

### Release gate
A successful GitHub Actions run validates only the checks included in that workflow. It does not prove browser rendering, physical Android behavior, authenticated RLS behavior, push delivery, or correctness of every workflow. Do not mark the project complete or merge PR #14 until the runtime rows above have evidence. Production remains unchanged.
