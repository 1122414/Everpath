# Everpath Phase 2 Growth Companion Design

## 1. Status and scope

- Date: 2026-08-28
- Branch: `codex/phase-2`
- Product spec: `everpath_docs_MVP/phases/2026-08-28_phase-2-growth-companion.md`
- Phase 1 baseline: `pnpm verify`, 86 database assertions and 15 Playwright scenarios pass before this design.

Phase 2 adds one capability: inside an existing Path, Everpath can use the current stage, recent Trace evidence and the user's available time to suggest what to do next. It also supports editable route replanning, a small official template library, resource recommendations, repeat-stall evidence and user-confirmed route adjustments.

The Phase 1 flow remains complete without any companion interaction. Phase 2 does not add a top-level companion page or navigation item and does not implement Digital Self, a course platform, automatic progression or Phase 3 data structures.

## 2. Approaches considered

### 2.1 Separate companion product area

A dedicated companion home could centralize plans and recommendations, but it would compete with the life archive, introduce another navigation concept and violate the requirement that companion behavior remain embedded in a Path. Rejected.

### 2.2 One general chat endpoint

A single chat surface would be quick to build, but its inputs and outputs would be difficult to validate, recommendation evidence would be vague, and route changes could become indistinguishable from conversation. It also encourages generic advice. Rejected.

### 2.3 Path-embedded typed capabilities

Recommended and selected. Route planning, next actions and resources use separate request/response schemas and minimal server-side context builders. Repeat-stall detection is deterministic and evidence-based. Drafts, proposals and confirmed route versions remain separate. This produces more files than a chat endpoint, but each security and history boundary can be tested directly.

## 3. Information architecture and interaction

The existing Path header, route and current-stage card remain first. A new `伴行` section appears after the route and before the existing Trace/history sections. It contains four compact capabilities:

1. `下一步` is the primary companion action. The user enters 5–240 available minutes and receives one to three optional actions.
2. `重新规划` collects current level, weekly minutes, learning preference and relevant experience, then generates an editable route Draft.
3. `阶段资源` shows at most three recommendations tied to the current stage.
4. `路线依据与历史` shows repeat-stall evidence, pending adjustment proposals and confirmed route versions.

The section uses the existing Living Archive tokens. Suggestions are cards with explanation and evidence prompts, never checkboxes or a forced task list. The mobile layout is a single readable column. Desktop can use a 7/5 companion layout, but it must remain visually secondary to the Path route.

State handling is explicit:

- Empty: explain which current Path information will be used.
- Loading: identify the capability being generated.
- Insufficient context: state the missing information without diagnosing the user.
- Success: display basis and uncertainty beside the result.
- Provider/search/Schema error: preserve user input and allow retry; Phase 1 controls remain usable.
- Rejected adjustment: keep the Path unchanged and retain the decision record.

## 4. Domain boundaries

### 4.1 Planning context

`path_planning_contexts` stores only user-confirmed context for one Path:

- `current_level`
- `weekly_minutes` from 15 to 2,400
- `learning_preference`: `reading`, `practice`, `project`, `coaching` or `mixed`
- `relevant_experience`

An unconfirmed route Draft is not stored. The client sends only `pathId` and these fields. The server loads the owned Path, active current stage and at most six recent Trace records.

### 4.2 Active route and route versions

`path_stages` gains `is_active` and `route_revision`. Existing rows default to active revision 1. Only active stages appear in the current route; inactive rows remain available to historical foreign keys.

`path_route_versions` stores an immutable JSON snapshot after each confirmed route version. The first confirmed change records the pre-change route as version 1 and the accepted route as version 2. Later changes append one version. A snapshot contains the Path title, goal, ordered stages and current-stage position. It contains no AI prompt or private data outside that Path.

`apply_path_route_revision` is a security-invoker RPC. It locks the owned Path, validates 2–8 unique ordered stages, archives the active stage rows, inserts the new active route, updates the current stage and appends the version in one transaction. Confirmation is the only caller; generation never calls this RPC.

Progression history continues to reference the original stage rows. The Path detail query resolves both active and archived stage titles so a route revision does not erase old progression meaning.

### 4.3 Suggestions

`companion_suggestion_sessions` stores the owned Path/stage IDs, available minutes, IDs of the recent Trace records actually supplied, the validated one-to-three actions and a short context note. A suggestion does not become a completion fact. When the user chooses `记录这次行动`, the existing `createTrace` path is used with an editable evidence prompt.

### 4.4 Resources

The search boundary is a `ResourceSearchProvider` interface. The default implementation is a small curated catalog of verified external links; tests use an explicit fake provider. No provider is allowed to return or request private data outside the current Path query.

Provider title, URL and excerpt are untrusted. The application:

- accepts HTTPS only;
- canonicalizes and deduplicates URLs;
- rejects prompt-injection-like instructions and empty/mismatched results;
- ranks by current stage and configured resource categories;
- generates recommendation reason and usage guidance from trusted Path fields, not webpage instructions;
- returns at most three items.

`companion_resource_recommendations` stores URL, title, provider, stage relation, trusted reason, trusted usage guidance and retrieval time. It does not store webpage bodies or raw excerpts. Search failure returns a recoverable resource state and does not affect Path, Trace or next-action behavior.

### 4.5 Repeat stalls and adjustment proposals

`detectRepeatedStall()` evaluates at most six recent Trace records. It groups explicit phrases into three bounded categories: consistency, difficulty and scope. A category requires at least two distinct Trace records. One negative Trace never produces a persistent label.

An insight contains:

- neutral category wording;
- the matching Trace IDs and excerpts;
- why the rule matched;
- uncertainty text;
- one proposed route operation.

The initial supported operation inserts a focused-practice stage after the current stage. If the route already has eight active stages, it changes the current stage guidance instead of adding a ninth stage.

`path_adjustment_proposals` stores `pending`, `accepted` or `rejected`, the before/after route snapshots, rationale, base Path update timestamp and decision time. `path_adjustment_proposal_traces` holds owned Trace evidence.

Rejecting a proposal updates only its decision status. Accepting calls a security-invoker RPC that locks the proposal and Path, verifies ownership, pending status and the base timestamp, applies the after snapshot, appends a route version and records acceptance atomically. A stale proposal fails without partial writes.

## 5. AI contracts

The existing `AiProvider` gains two methods.

### 5.1 Route plan

```ts
generateRoutePlan(input: RoutePlanInput, signal?: AbortSignal): Promise<RoutePlanDraft>
```

Input contains one Path summary, active current stage, at most six recent Trace summaries and the explicit planning context. Output contains:

- `goal`
- two to five `capabilities`
- two to eight ordered stages
- each stage's learning content, one to three practice actions and evidence guidance
- `contextSummary`
- `uncertainties`

The fake provider contains distinct guitar, programming and procrastination branches. Weekly minutes change action density but never produce an exact completion date.

### 5.2 Next actions

```ts
generateNextActions(input: NextActionsInput, signal?: AbortSignal): Promise<NextActionsResult>
```

Input contains the current stage, available minutes, optional confirmed planning context and at most five recent Trace summaries. Output contains one to three actions. Each action has `title`, `why`, `minutes` and `evidencePrompt`. Total suggested minutes cannot exceed the user's available minutes. Results identify used Trace indexes and an uncertainty/context note.

Both routes authenticate first, load owned data server-side, enforce 15-second timeouts, validate provider output and map referenced Trace indexes back to real owned IDs. Invalid output creates no database rows or route modifications. Production continues to reject the fake provider.

## 6. Templates

`path_templates` is an official, read-only catalog with stable key, version, source, Path type, goal, stage definition, common stall categories and resource categories. The migration seeds exactly three clearly different templates:

- guitar fundamentals;
- practical web programming;
- reducing procrastination through smaller starts.

Templates are visible without exposing user data. Selecting one pre-fills the existing editable Path form. `create_path_from_template` validates the requested current template version and creates the Path atomically with `template_key` and `template_version`. Later template updates never modify user Paths.

## 7. Privacy and deletion

Every private Phase 2 table has RLS for owner-only select/write. Relations validate that Path, Stage, Trace, suggestion, proposal and version owners match. Anonymous users cannot access private companion data; user A cannot read, change or associate user B data.

All Phase 2 private rows reference the Path or user with `on delete cascade`. Deleting a Path removes its planning context, suggestion sessions, resource metadata, proposals and route versions. Deleting a Trace removes it from suggestion/proposal evidence according to the relation policy without converting advice into fact.

AI context builders use fixed column lists and hard limits. Search receives a generic stage query and Path type, never Profile data, other Paths, raw cookies, tokens or internal prompts.

## 8. Error and concurrency behavior

- Authentication failure: 401 with no provider call.
- Invalid request: 400 with field errors.
- Insufficient current-stage context: 422 with a recoverable explanation.
- AI unavailable: 503; existing route remains unchanged.
- AI timeout: 504; no partial session or revision.
- Invalid AI output: 502; no partial session or revision.
- Search unavailable: 503 in the resource panel only.
- Stale adjustment: atomic RPC rejection; UI asks the user to review the current route again.
- Database write failure after a valid suggestion: return a recoverable error and do not claim the session was saved.

## 9. Test strategy

### Database

pgTAP covers anonymous/user A/user B access for planning contexts, route versions, templates, suggestion sessions, resource metadata, proposals and evidence relations. RPC tests verify route revision atomicity, rejected proposals, accepted proposals, stale proposals and cascade deletion.

### Unit and component

- Route and next-action schemas reject extra fields, bad ordering, over-budget actions and unowned reference indexes.
- Fake AI produces different guitar/programming/procrastination plans and different 15/90-minute action density.
- Template definitions remain editable and version-pinned.
- Resource sanitization rejects non-HTTPS, duplicates, mismatches and prompt injection text.
- Repeat-stall rules require two records and return exact evidence IDs.
- Draft, rejected proposal and provider failure never mutate the current Path.
- Companion states use semantic headings, status text and accessible controls.

### E2E

1. Generate and edit three domain-specific route drafts; confirm one and inspect route history.
2. Ask for 45-minute actions, compare 15 and 90 minutes, and turn one evidence prompt into a Trace.
3. Load at most three stage-related resources and recover from a mocked search failure.
4. Create one negative Trace and observe no long-term stall; create the second matching Trace and inspect evidence.
5. Reject one proposal and verify no route change; accept a fresh proposal and verify the new route plus old/new history.
6. Re-run all Phase 1 E2E with companion unused.
7. Capture Path Detail at 1440px and 390px; check overflow, accessible names, focus and reduced motion.

## 10. Release boundary

Phase 2 is locally complete only when all Must Have mappings, unit/component tests, database tests, production build, Phase 1 regression E2E and Phase 2 E2E pass with fresh evidence. Live OpenAI and hosted search remain external-service readiness items unless credentials are actually configured and exercised. Their absence must not be described as production readiness.
