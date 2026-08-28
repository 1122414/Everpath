# Everpath Phase 5 Platform Design

## 1. Scope and approval

Phase 5 adds a bounded local platform pilot around the Phase 1–4 private core. It implements the Must Have trust contracts in `everpath_docs_MVP/phases/2026-08-28_phase-5-everpath-platform.md`: a sourced Path Library, creator publication, independent user derivation, a least-privilege Extension proposal flow, free Marketplace adoption, scoped professional Companion suggestions, audit visibility and revocation.

The user delegated routine specification approval to the executing agent. This document resolves the implementation decisions and is treated as approved after self-review.

Two external prerequisites are not present and will not be invented:

- No target market, payment provider or legal review has been supplied. Paid listings may display `暂未开放购买`, but checkout, tax and refunds are excluded.
- No GitHub OAuth application, provider credentials or verified production sync demand has been supplied. Phase 5 ships a clearly labelled GitHub Activity manual pilot adapter that exercises the same normalization, idempotency, proposal, confirmation and revocation protocol without claiming live provider connectivity.

No new dependency is required. Platform capabilities remain optional; disabling every grant leaves Paths, Life, Digital Self and Worldline fully usable.

## 2. Trust subjects and fixed boundaries

| Subject | May do | Must never do |
| --- | --- | --- |
| User | publish owned content, adopt versions, grant/revoke scopes, confirm candidates | silently convert unconfirmed external input into a fact |
| Everpath official catalog | expose immutable published versions | read adopter Profile, records or Path state |
| Creator/community publisher | maintain owned draft/published versions | enumerate adopters or read their private instances |
| Extension definition | declare candidate types and sync behavior | receive a blanket archive grant or write Profile/records directly |
| External provider | supply untrusted event fields | choose final record meaning or Path association |
| Companion definition | declare needed data types | read outside granted Path ids or directly progress a Path |
| Marketplace listing | reference one published version and price state | grant creator access to adoption or private usage data |

All third-party text, URLs and metadata are untrusted. Inputs use strict schemas, bounded lengths and URL protocols. Tokens, webhook secrets and credentials are not accepted by the pilot, stored in tables, rendered to clients, included in prompts or written to audit events.

## 3. Path Library, creator and user derivation

### 3.1 Published version model

`library_path_versions` stores immutable content versions. Each version contains:

- stable `path_key`, integer `version`, source type (`official`, `professional`, `community`) and creator attribution;
- title, Path type, goal, target audience and three to eight ordered stages;
- progression references, practice suggestions, resource references and common stalls;
- applicable and unsuitable conditions, publication status and timestamps.

Only `published` versions enter the Library. Official seeds provide real reusable supply for the local pilot. Professional and community sources are visibly distinct. User creators can own drafts and publish community versions; the pilot does not grant a professional credential automatically.

Publishing validates all content and creates an immutable version. Updating creates version `n + 1`; it never edits the old version. A creator can read adopter counts only if a future approved analytics scope is added; Phase 5 returns no adopter identities or private state.

### 3.2 Independent Path instances

Adoption copies a selected published version into ordinary owned `paths` and `path_stages`, then records `source_library_version_id` on the Path. The copied title, goal, stages and subsequent progress remain independent. An upstream version cannot update an owned Path.

A newer source version creates an optional update notice. The user may:

- keep the current owned Path unchanged;
- inspect the source changes;
- create another independent Path from the new version.

Phase 5 does not auto-merge a new source version into an active Path because that could overwrite progress, traces and user edits.

### 3.3 Personalization draft

Before adoption, a user may enter a bounded focus statement and review a local adaptation draft. The draft adds the focus to copied stage practice suggestions but cannot read Profile, Life or unrelated Paths. It is not persisted until the user confirms adoption. Source attribution, applicability and original version stay visible beside the draft.

## 4. Marketplace pilot

`marketplace_listings` references one published Library version. It declares `free` or `paid_unavailable`, a display price label, update commitment and listing status. Phase 5 supports only free adoption; paid listings have a disabled action and a clear explanation that checkout is unavailable.

An adoption does not reveal the user to the creator. `library_path_derivations` is private to the adopter. Ratings require an owned derivation from the listed version, accept one current 1–5 rating per user/listing and expose only aggregate count/average plus bounded public review text. No leaderboard or popularity feed is added.

## 5. Extension protocol

### 5.1 Definitions and grants

`extension_definitions` is a read-only catalog. The pilot definition is `github-activity-manual` and declares:

- possible record types: `trace`, `breakthrough`, `reflection`;
- manual trigger only;
- normalized source URL and occurred-at timestamp;
- no credential handling and no automatic polling/webhook.

`extension_grants` belongs to one user and includes allowed record types, explicit allowed Path ids, status, created/revoked timestamps and last activity time. A grant with zero Paths or record types is invalid. Revocation prevents every new import and candidate mutation except user cleanup.

### 5.2 Activity and candidate lifecycle

The manual adapter accepts `externalId`, title, occurred-at timestamp, public `https` source URL and optional bounded summary. Server processing:

1. authenticates the user and active grant;
2. validates requested record type and target Paths against the grant;
3. normalizes the event into `external_activities`;
4. deduplicates by `(user, extension, externalId)`;
5. creates one `trace_proposal` with source, suggested record type, target Paths and mapping rationale;
6. waits for the user to confirm, edit or ignore.

Confirmation atomically creates an ordinary `records` row and `record_paths` links, marks the proposal confirmed and records `source_kind = extension` plus provider/activity ids. It never creates or edits Profile items. Duplicate imports return the existing proposal and never create another Trace.

Provider updates received before confirmation replace only the normalized candidate fields and are called out to the user. Confirmed records are not silently rewritten. Provider deletion marks an unconfirmed candidate unavailable; a confirmed record remains until the user explicitly deletes it. Ignored external ids stay ignored on repeat import. Timestamps are stored as UTC and displayed in the user's browser timezone.

The pilot retains pending/ignored normalized activity for 30 days by policy, but automatic cleanup scheduling is outside this local phase. Confirmed provenance is retained with the confirmed record; full raw provider responses are never stored.

## 6. Companion grants and suggestions

`companion_definitions` lists bounded professional helpers. Phase 5 seeds a programming mentor and writing mentor. Each declares supported data types and a safety notice.

`companion_grants` requires one or more explicit owned Path ids and one or more supported data types. There is no all-archive option. The pilot suggestion engine reads only the granted Path title, goal, active stage and, when separately granted, records linked to that same Path. It creates advice with source labels and an audit event. Suggestions cannot progress stages, create facts, write external services or diagnose medical conditions.

Revocation blocks new reads immediately. Prior suggestions remain visible as user history and are labelled with the now-revoked grant. The control center shows grant scope, latest access and revocation state.

## 7. Storage and authorization

Migration 018 introduces:

- `library_path_versions`, `library_path_derivations`;
- `marketplace_listings`, `marketplace_ratings`;
- `extension_definitions`, `extension_grants`, `external_activities`, `trace_proposals`;
- `companion_definitions`, `companion_grants`, `companion_suggestions`;
- `platform_audit_events`;
- nullable provenance columns on `paths` and `records`.

Public reads are limited to published Library versions, active listings and safe catalog definitions. Drafts, grants, derivations, activities, proposals, suggestions and audits use RLS with `auth.uid()`. Direct private writes are revoked. Security-definer RPCs use an empty `search_path`, explicit ownership checks and bounded JSON/text validation.

Audit events contain subject ids, action, timestamp and scope metadata. They do not copy Path/record prose, external summaries, Profile content or credentials. Account deletion cascades all private platform rows. Published creator content becomes unavailable when its owner is deleted in the local pilot; adopted Paths remain private copies with their captured source label.

## 8. Application and navigation

`/platform` is a secondary “万径” destination after the four core areas. It is one control center rather than a feed or plugin directory. It contains accessible sections for:

1. Library and Marketplace source/version discovery;
2. local adaptation preview and free adoption;
3. creator draft/preview/publication;
4. Extension grant, activity proposal review and revoke;
5. Companion grant, scoped suggestion and revoke;
6. recent permission/audit events.

The page uses existing design tokens. Source, pricing, publication and permission states always have text labels. At 390px it becomes a single column without horizontal tables. Failures remain local to their section and never block core navigation.

## 9. Verification matrix

### Database

pgTAP covers catalog visibility, draft privacy, creator version immutability, adopter isolation, free listing rules, rating eligibility, grant scope validation, cross-user Path denial, activity idempotency, proposal-before-record, atomic confirmation, ignored-repeat behavior, revoked grant denial, Companion minimum scope, suggestion source restriction, audit minimization and account cleanup.

### Unit and component

- Library and creator schemas reject incomplete, oversized and unsafe content;
- derivation drafts preserve source attribution and never mutate upstream data;
- Extension normalization rejects unsafe URLs, record types and out-of-scope Paths;
- duplicate candidates and revoked grants have stable user-visible outcomes;
- Companion context builder returns only granted Path/data types;
- UI exposes source, applicability, version, permissions, candidate state and revocation without hidden color-only state.

### Browser

1. Adopt an official and a community Library Path; owned copies remain editable.
2. Publish a creator version, publish an update and confirm an existing adopted Path is unchanged.
3. Grant the manual GitHub pilot, import an activity and confirm no Life record exists before approval.
4. Confirm the proposal, see one sourced Trace and prove duplicate import creates no second Trace.
5. Revoke the Extension, reject a new import and continue using core Paths/Life.
6. Adopt a free Marketplace listing without exposing private adopter information.
7. Enable a Companion for one Path/data type, generate sourced advice, deny another Path and revoke access.
8. Reject malicious external URLs/text and cross-user ids.
9. Inspect 1440 × 900 and 390 × 844 screenshots, keyboard focus and no horizontal overflow.
10. Run every Phase 1–4 browser scenario with platform grants disabled.

## 10. Release boundary

Phase 5 local implementation is complete when migrations 001–018 reset cleanly, every pgTAP assertion passes, application and browser gates pass, and the permission/privacy review is recorded.

The local pilot does not satisfy production evidence for real OAuth synchronization, third-party token storage, payment, tax/refund obligations, scheduled retention cleanup, professional creator verification or long-term content quality. Those remain explicit deployment gates and cannot be described as complete without real provider configuration, current legal/payment documentation and user evidence.
