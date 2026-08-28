# Everpath Phase 4 Worldline Design

## 1. Scope and approval

Phase 4 turns the existing one-shot Worldline Lite into a private, stateful simulator grounded in one immutable Digital Self snapshot. It implements only the Must Have scope in `everpath_docs_MVP/phases/2026-08-28_phase-4-worldline.md`: versioned templates, constrained custom rules, reviewed Reality → World mappings, durable state, branching and comparison.

The user has delegated routine design approval to the executing agent. This document resolves the required semantics before implementation and is treated as the approved Phase 4 specification after its self-review passes.

Phase 4 does not add multiplayer, combat systems, 3D, currency, public sharing, Marketplace, automatic Real Self writes, endings, recap generation or the Should Have timeline.

## 2. Chosen architecture

Three persistence strategies were considered:

1. **Event replay only:** smallest writes, but every read and branch requires replay and schema migration logic.
2. **Full state snapshots only:** simple reads, but weak provenance for why each field changed.
3. **Hybrid immutable events plus branch head snapshots:** each accepted turn stores its previous state, structured changes and resulting state; every branch stores its current head state. Branching copies one event's resulting state and never copies mutable rows.

The hybrid strategy is selected. It makes re-entry cheap, preserves replay evidence and keeps a branch operation atomic. PostgreSQL remains the only store. State and rules use validated JSONB because their bounded fields evolve together and are always read as one unit; ownership, versions, parent references and lifecycle fields remain relational columns.

Simulation uses a deterministic local rule engine in Phase 4. It derives options and state changes from the selected template, confirmed mapping snapshot, current state and user choice. This satisfies state consistency and cross-template explainability without exporting sensitive Profile data. A future model may propose the same strict transition schema only after separate sensitive-data authorization; it cannot bypass the database transition RPC.

## 3. World rules and templates

### 3.1 Rule schema

Every executable rule set contains exactly these fields:

```ts
type WorldRules = {
  society: "guild" | "feudal" | "networked" | "communal";
  technology: "low" | "industrial" | "digital" | "advanced";
  supernatural: "none" | "rare" | "systematic";
  resources: "scarce" | "balanced" | "abundant";
  mortality: "permanent" | "recoverable";
  education: "apprenticeship" | "academy" | "open-network";
  prohibition: string;
};
```

`prohibition` is display data of 1–160 characters. It cannot change authentication, data access, tool use, system instructions or Real Self. Inputs containing instruction-injection phrases, secrets, URLs or markup are rejected. Conflicts are explicit and block preview confirmation:

- systematic supernatural rules cannot coexist with a prohibition that bans all supernatural practice;
- advanced technology cannot use apprenticeship as the only education system;
- recoverable mortality cannot prohibit every return or recovery mechanism.

### 3.2 Versioned templates

Phase 4 ships three immutable official version-1 templates:

- **魔法文明:** guild society, low technology, systematic supernatural rules, scarce resources, recoverable mortality and academy education.
- **赛博都市:** networked society, advanced technology, no supernatural rules, balanced resources, permanent mortality and open-network education.
- **中世纪城邦:** feudal society, low technology, no supernatural rules, scarce resources, permanent mortality and apprenticeship.

Template rows are public read-only catalog data. A Worldline stores the exact template version and a copied rule snapshot. Later catalog updates cannot alter an existing Worldline.

Custom rules use the same schema. Saving a confirmed custom set creates an immutable version owned by the user. Editing starts a new rule-set version and a new Worldline; an existing Worldline never changes rules in place.

## 4. Real Self reference and mapping

### 4.1 Snapshot boundary

A Worldline must reference one owned `profile_snapshots` row. The first available snapshot is created by the existing `capture_profile_snapshot('baseline')` behavior. The start flow lists actual snapshot dates and version numbers; it never labels a version “18 岁” unless the product stores that age explicitly.

Only the snapshot's adopted items are inspected. Current Profile rows, records and Paths are not re-read after launch. Deleting a Real Self account cascades the Worldline, while deleting or correcting a source after launch does not mutate the captured mapping statement because the mapping is an explicit launch snapshot. No fictional data is stored in Profile, Life or record tables.

### 4.2 Mapping proposal

The deterministic mapper selects at most six snapshot items, prioritizing `ability`, `skill`, `correction`, `preference`, `experience` and `belief`. Each proposal contains:

```ts
type WorldMapping = {
  sourceProfileItemId: string;
  sourceStatement: string;
  sourceCategory: ProfileCategory;
  kind: "strength" | "limitation";
  worldAttribute: string;
  rationale: string;
  uncertainty: "low" | "noticeable";
  status: "proposed" | "confirmed" | "rejected";
};
```

Ability/skill/achievement items become strength proposals. Correction items become limitation proposals. Preference, experience and belief items use neutral, visibly uncertain mappings until confirmed. If the snapshot has no correction, the start form asks the user to confirm a bounded launch limitation; the simulation cannot start without at least one confirmed strength and one confirmed limitation.

Users may confirm, reject or edit `worldAttribute`, `rationale` and kind before launch. Rejected mappings remain in the launch review payload but never affect state. Review changes do not write to Digital Self.

## 5. Stateful simulation

### 5.1 State schema

```ts
type WorldlineState = {
  turn: number;
  worldTime: string;
  identity: string;
  abilities: string[];
  limitations: string[];
  relationships: Array<{ name: string; status: "new" | "trusted" | "strained" }>;
  assets: string[];
  majorChoices: string[];
};
```

Arrays have stable ordering, unique trimmed values and bounded sizes. The state has no scores, percentages, combat stats, health bar, level, XP or currency.

The initial identity, abilities and limitations derive only from confirmed mappings and the rule set. Rules affect concrete output:

- education determines the starting institution and first learning option;
- technology/supernatural values determine which mapped strength becomes usable;
- scarcity inserts a resource-conservation option and constrains asset gains;
- mortality determines whether risky options are available or replaced by recovery;
- society changes relationship roles and available cooperation choices.

### 5.2 Turns and atomicity

The engine returns a `TransitionProposal` containing an option id, narrative, world event, structured changes, rule rationale, mapping references and two or three next options. The server recomputes the proposal from the owned branch head and submitted option id. The database RPC locks the branch, verifies the expected event sequence, validates the entire state and inserts one immutable event plus the new branch head state in one transaction.

An invalid option, stale branch, invalid state, unsupported asset/relationship mutation or schema error commits nothing. The client keeps the current state and offers retry. Narrative is stored only inside the same accepted event as the structured next state, so text cannot succeed independently of state.

At most the latest eight events are supplied to the engine for option continuity. The immutable mapping and rule snapshots are always read from the current owned Worldline. Re-entry reads the stored branch head state and its latest event; it does not regenerate history.

## 6. Branching and comparison

A root branch is created atomically with the Worldline and initial event. A new branch requires an owned event in the same Worldline. It records `parent_branch_id`, `forked_from_event_id`, copies that event's resulting state, and starts with an independent sequence counter. Parent events and head state are never updated.

Branches have a user-editable label of 1–80 characters. A Worldline permits at most eight active branches and 40 events per branch in Phase 4 to bound local data and UI complexity.

Comparison is a pure structured projection and supports:

- branches in the same Worldline: same rules and Real Self, different key choices and resulting state;
- Worldlines using different templates/rules: same Real Self, rule and state differences;
- Worldlines using different Profile snapshots: same template, actual snapshot version/date and mapping differences.

The comparison shows rule differences, Real Self snapshot references, confirmed strengths/limitations, key choices, identity, relationships and assets. It never emits a winner, score or personality ranking.

## 7. Database and authorization

Migration 017 introduces:

- `world_template_versions` (public read-only catalog);
- `custom_world_rule_sets` (owned immutable versions);
- `worldlines` (owned root and fixed Profile/rule references);
- `worldline_mappings` (owned launch snapshot and review status);
- `worldline_branches` (owned head state and parent/fork reference);
- `worldline_events` (owned immutable transitions).

All private tables enable RLS. Authenticated users can select their own rows only. Direct inserts, updates and deletes are revoked; security-definer RPCs use `auth.uid()`, a fixed empty `search_path`, ownership checks and row locks. Template reads are granted to authenticated users; writes are never granted.

The start RPC validates the Profile snapshot owner, selected template/custom rules, at least one strength and limitation, source item membership in the referenced snapshot and all state bounds. The turn and branch RPCs verify full relationship ownership. Cross-user snapshot, mapping, event and branch references fail atomically.

Worldline deletion may delete only owned Worldline rows and their fictional descendants. No foreign key from Real Self points to Worldline, and no Worldline operation calls Profile, record, Life or Path write functions.

## 8. Application interfaces

The server-rendered `/worldline` page loads template catalog, owned snapshots and existing Worldlines independently. It has three modes:

1. **Start:** select a real snapshot and preset/custom rule set, preview rules, review mappings and launch.
2. **Continue:** select a Worldline and branch, inspect real-source boundary, current structured state, latest narrative and valid choices.
3. **Compare:** select two branches or Worldlines and read a structured difference.

Server actions create custom rules, launch a Worldline and fork a branch. A JSON route `POST /api/worldline/turn` accepts only `branchId`, `optionId` and `expectedSequence`; authentication and all context retrieval occur server-side. It returns the committed event and branch state or bounded errors: unauthorized 401, invalid 400, missing/owned 404, stale 409, state validation 422 and storage 503.

The existing `/api/ai/worldline-lite` and Lite session history remain readable for Phase 1 regression. The full page replaces the Lite-only primary flow but includes a “早期短推演” archive panel when a Lite result exists.

## 9. UI and accessibility

The full Worldline uses the existing violet token only for fictional containers. Real Self source cards remain white/green archive surfaces and carry “真实档案 · 只读” text. Fictional state always carries “虚构世界状态” text. Status is communicated with headings, labels and icons in addition to color.

Desktop uses a 7/5 layout: narrative and choices in the main column, real source/rules/structured state/branches in the aside. At 390px every section becomes one column in this order: real source boundary, narrative, choices, current state, branch controls and comparison. No horizontal tree canvas is required; branches use an accessible nested text list.

Loading uses `role=status`; errors use `role=alert` and a retry action. All rule inputs, mapping decisions, choices and branch controls are keyboard operable with visible focus. Reduced motion disables nonessential transitions. No game HUD, score, progress bar, XP, level or currency appears.

## 10. Verification matrix

### Database

pgTAP covers catalog immutability, rule validation, custom ownership, snapshot ownership, mapping source membership, required strength/limitation, root launch, atomic turn, stale sequence, event immutability, branch copy, parent independence, branch/event caps, cross-user denial, account cleanup and Real Self survival after Worldline deletion.

### Unit and component

- rule Schema and conflict detection, including injection strings;
- deterministic mappings with strengths and limitations;
- cross-template initial states and option differences;
- transition validation, state changes, stale/invalid recovery;
- three comparison modes without scores;
- start, continue, branch, compare, empty/loading/error states and explicit Real/World boundaries.

### E2E

1. Same snapshot enters Magic and Cyber worlds and produces different mappings/options.
2. Confirmed strength and limitation both appear in state and affect a later choice.
3. Two turns persist across reload with identity, relationship, asset and event history unchanged.
4. Invalid transition response commits no event and retry succeeds.
5. Fork from a key event, advance child and confirm parent state is unchanged.
6. Two actual Profile snapshots enter the same template and explain their mapping differences.
7. Valid custom rules change options; a conflicting/injection rule is blocked before launch.
8. Fiction never appears on `/now`, `/life` or current Profile.
9. A second user cannot read another user's Worldline or use custom rules to widen access.
10. All Phase 1–3 browser scenarios still pass; 1440px and 390px screenshots are inspected.

## 11. Release boundary

Phase 4 is locally complete only after migrations 001–017 reset cleanly, all pgTAP assertions pass, static/unit/API/component tests and production build pass, all Phase 1–3 E2E plus Phase 4 scenarios pass, and the responsive/privacy review is recorded.

No hosted Supabase, Vercel or real external model readiness may be claimed without direct evidence. The deterministic local engine is production-safe with respect to external data export, but product quality still needs real-user simulation evaluation before Phase 5 marketplace or extension exposure.
