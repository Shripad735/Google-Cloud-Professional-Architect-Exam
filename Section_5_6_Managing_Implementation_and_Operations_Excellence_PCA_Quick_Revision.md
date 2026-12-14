# GCP Professional Cloud Architect — Section 5: Managing Implementation (~11%) + Section 6: Ensuring Solution & Operations Excellence (~12%)

- 🎯 5.1 Deployment · APIs · Testing · Migration · Gemini Cloud Assist
- 🎯 5.2 Cloud Shell/Editor/Code · SDKs · Emulators · IaC · API access
- 🎯 6.1 Operational Excellence · 6.2 Observability · 6.3 Release mgmt · 6.4 Support · 6.5 Quality control · 6.6 Reliability testing

---

## 5.1 Advising dev & ops teams for successful deployment

### Application & infrastructure deployment

- **Build image once → promote unchanged** through dev → staging → prod
- **Cloud Build = CI:** build, test, package, scan; pushes to Artifact Registry
- **Cloud Deploy = CD:** delivery pipeline, targets, releases, rollouts, approvals
- **Skaffold:** `skaffold.yaml` — render + deploy manifests/images (required by Cloud Deploy)
- **Target:** GKE cluster / Cloud Run / attached cluster / custom target
- **Release:** exact rendered manifests + image refs for one delivery
- **Rollout:** one release → one target
- **Artifact Registry:** Docker/Maven/npm/PyPI repos; vulnerability scanning via Artifact Analysis
- **Provenance:** Cloud Build SLSA L3 attestations → Binary Authorization gates undeployable images
- **Secrets:** Secret Manager refs — never plaintext env vars / repo secrets / SA keys
- **IaC for infra:** Terraform/Pulumi deploys environments identically; drift = manual console edits
- **DevOps principles:** automate, small batches, fast feedback, trunk-based > long-lived branches
- **Environments:** parity across envs; ephemeral preview envs per PR, destroyed after QA
- **Approval gate:** prod target `requireApproval` + Pub/Sub notification
- **Verification after deploy:** smoke tests + analysis jobs (latency/error/SLO metrics) → halt/rollback on fail
- **Rollback:** redeploy last-good release/revision — Cloud Run traffic shift = instant rollback
- ⚠️ Exam cue: "build/test/package failed" = Cloud Build; "promote/approve/rollback across envs" = Cloud Deploy

### Deployment strategies — chooser

| Strategy | How it works | Rollback | Choose when |
|---|---|---|---|
| Standard | All traffic → new version at once | Redeploy previous | Low risk, internal tool, first deploy |
| Rolling (default GKE) | Gradually replace pods, surge/maxUnavailable | Roll back deployment | Default stateless services, zero-drop updates |
| Blue/green | Two full envs (blue=old, green=new), switch traffic/DNS/LB | Switch back to blue | Instant rollback needed, DB-safe releases |
| Canary | Small % traffic → new, watch metrics, ramp 1%→5%→25%→100% | Shift % back to 0 | High-risk prod change, measure real-user impact |
| Recreate | Kill old → start new (brief downtime) | Redeploy old | Tight resources, migration/incompatible change |
| Shadow/mirror | Copy live traffic to new, discard responses | n/a (no user traffic) | Load-test new version with real traffic safely |

- **Cloud Run canary:** traffic split between revisions by %
- ⚠️ Canary needs an existing deployed stable version — first deploy skips canary phase
- **Database during rollout:** backward-compatible migrations only (expand → migrate → contract); never break old code mid-rollout
- **Feature flags:** decouple deploy from release — deploy dark, enable per user/%
- **Progressive delivery** = canary + automated metrics analysis + auto-rollback

### API management (Apigee) — best practices

- **Apigee = full API lifecycle platform:** design, proxy, secure, analyse, publish, monetise
- **API proxy/facade:** sits in front of backend — hides backend, applies policies, routes by client/path
- Core objects:
  - **API proxy:** the gateway config forwarding to backend targets
  - **API product:** bundle of proxies/resources + method/quota limits sold/granted to apps
  - **Developer app:** registered client with API key + OAuth credentials
  - **Developer portal:** self-service docs, key signup, try-it console
  - **Environment/org:** deployment stages under one org

| Policy type | Key policies | Exam use case |
|---|---|---|
| Traffic management | **Quota** (per consumer/product counts) · **SpikeArrest** (smooth bursts to backend) · ResponseCache | "Backend overloaded by one noisy client" → Quota; "traffic spikes crash backend" → SpikeArrest + cache |
| Security | OAuth 2.0 / OpenID Connect · VerifyAPIKey · JWT/JWS · mTLS · HMAC · SAML | Partner/app auth at gateway, not in every backend |
| Message protection | OASValidation (OpenAPI 3 schema) · JSON/XML threat protection · regex protection | Reject malformed/oversized payloads before backend |
| Other | CORS · BasicAuth→token · AccessControl (IP allowlist) | Browser apps; legacy auth migration |

- **Quota ≠ SpikeArrest:** Quota = total allowed calls per consumer/product; SpikeArrest = burst rate smoothing queue
- **API key ≠ authorisation:** identifies app/project for quota/tracking; OAuth/JWT = actual user/app authorisation
- **Backend protection:** mTLS to backend, private VPC/peering or Interconnect path, Apigee NAT IPs for third parties
- **Layered front door:** External LB + Cloud Armor (WAF/DDoS/geo/IP, OWASP) → reCAPTCHA (bots) → CDN cache → Apigee → backend
  - = **WAAP** (Web Application & API Protection)
- **Cloud Armor ≠ Apigee:** Armor = L7 network/WAF at LB; Apigee = API lifecycle, per-developer quota/auth/products
- ⚠️ "Expose partner APIs with onboarding, keys, quotas, docs, analytics" → Apigee, not a plain LB or API Gateway

| Gateway option | Scope | Choose when |
|---|---|---|
| **Apigee** | External partner/public APIs, portal, monetisation, rich analytics | Public ecosystem APIs, many consumers, API products |
| **API Gateway** | Lightweight serverless gateway for GKE/Cloud Run/backends | Simple managed gateway, no portal/monetisation needed |
| **LB + Cloud Armor** | L7 routing/WAF only | Protect/secure web app — not API lifecycle mgmt |
| **Ingress/Gateway API (GKE)** | K8s-native L7 routing | In-cluster services, no external API programme |

### Testing frameworks

- **Testing pyramid:** many unit → fewer integration → fewest E2E (fast feedback, low cost at base)
- **Type chooser:**

| Test | Scope | Runs where |
|---|---|---|
| Unit | Single function/class, deps mocked | Local + CI on every commit |
| Contract/API | Consumer↔provider schema compatibility | CI pipeline |
| Integration | Real DB/Pub/Sub/API interaction (emulator or ephemeral svc) | CI + staging |
| E2E/system | Full user journey on deployed env | Staging/pre-prod, scheduled |
| Smoke | Basic "is it up?" checks post-deploy | Every rollout |
| Load/perf | Throughput/latency at target & peak load | Pre-prod replica, never prod spike |
| Security | SAST (code), SCA (deps), container scan, DAST (running app) | CI shift-left + Artifact Analysis/SCC |
| Chaos/fault | Kill pods/AZ, inject latency/errors | Controlled prod/staging (see 6.6) |

- **Shift-left:** test + scan in CI; failing gate blocks merge/deploy
- **Load testing tools:** k6, Locust, JMeter (external) against staging replica scaled to prod shape
- ⚠️ Load-testing prod / testing against prod data = exam anti-pattern
- **Synthetic/masked data** for test envs; never copy prod PII unmasked
- **Test data mgmt:** seed scripts, fixtures, ephemeral DBs per run
- **CI failure policy:** flaky test = fix/quarantine, not blind retry-to-green

### Data & system migration tooling

| Need | Tool | Trait / trap |
|---|---|---|
| Relational DB → Cloud SQL/AlloyDB/Spanner, minimal downtime | **Database Migration Service (DMS)** | Continuous replication (CDC), cutover with low downtime; MySQL/PostgreSQL/SQL Server/Oracle sources |
| VM image lift-and-shift (on-prem/AWS/Azure → Compute Engine) | **Migrate to Virtual Machines** | Replication agent → GCE disks; replatform later |
| VMware estate lift-and-shift | **Google Cloud VMware Engine** | Run VMware stack natively in GCP, migrate apps gradually |
| Object/file transfer cloud-to-cloud or on-prem → GCS | **Storage Transfer Service** | Scheduled, verified transfers; on-prem needs transfer agent |
| Very large/offline data (PB, poor bandwidth) | **Transfer Appliance** | Physical device shipped, data loaded offline |
| App/API integration (SaaS ↔ GCP) | **Application Integration** | Low-code connectors, data mapping, business flows |
| ETL/ELT pipelines (batch/stream data movement) | **Data Fusion / Datastream / Dataflow** | Datastream = CDC streaming current state → BigQuery/Spanner; Data Fusion = visual ETL |
| Container/K8s migration | Migrate to Containers; GKE import | Containerise VMs, then run on GKE |

- **Migration order:** assess/discover → pilot → wave migration → cutover → optimise (Migration Center)
- **Cutover:** replicate continuously, test reads on target, switch writes, keep rollback window
- ⚠️ Big-bang cutover + no rehearsal + no rollback plan = wrong answer
- **DMS ≠ dump & load:** DMS replicates live changes, so downtime is minutes, not a weekend copy
- **STS ≠ sync tool:** one-off/scheduled transfer between storages, not bidirectional live sync

### Gemini Cloud Assist

- **What:** AI agent in Console/CLI/IDE — uses project context, logs, metrics, config, code
- **Investigations:** start from log/error/alert → parallel hypothesis testing → root-cause + fixes
- **Proactive alert investigation:** alert fires → Cloud Assist auto-clusters + drafts root cause
- **Design help:** natural-language → architecture, Terraform/`gcloud`/`kubectl`, IAM role picker
- **Code → infra trace:** Cloud Run failure traced from infra signal to app code line
- **Database help:** slow SQL, slot/capacity, bottleneck diagnosis (Cloud SQL, AlloyDB, Spanner, BigQuery)
- **Cost help:** natural-language spend questions, anomaly root cause (product/SKU/user/SA)
- **Support handoff:** investigation attached to support case when human help needed
- **Agent identity:** dedicated SA (least-privilege) for background actions — audited in Cloud Audit Logs
- ⚠️ AI output can be wrong → verify before applying; Cloud Assist ≠ Google Support SLA, ≠ replacement for SRE
- ⚠️ Exam cue: "unknown prod error, team needs guided RCA fast" → Gemini Cloud Assist Investigations + Observability

---

## 5.2 Interacting with Google Cloud programmatically

### Cloud Shell · Cloud Shell Editor · Cloud Code

| Tool | What it is | Choose when |
|---|---|---|
| **Cloud Shell (Terminal)** | Browser terminal, temp VM, `gcloud` preinstalled, authenticated as you | Quick ops, run `gcloud`/Terraform, no local setup; session VM ephemeral, ~60 min idle timeout |
| **Cloud Shell Editor** | Browser IDE inside Cloud Shell (file explorer + editor + integrated terminal) | Edit/debug code in browser, nothing installed locally |
| **Cloud Code** | IDE extension (VS Code/IntelliJ) — local or in Cloud Shell | Develop/run/debug GKE/Cloud Run apps with Skaffold, Kubernetes manifests, Gemini assist; local dev loop |

- All three: same IAM identity/permissions as the user — no extra privilege
- ⚠️ Editor/Terminal = environment; Cloud Code = tooling inside IDE for GKE/Cloud Run lifecycle
- Exam phrasing "Cloud Shell Editor" → browser IDE, zero-setup dev

### Google Cloud CLI tools

| Tool | Domain | Key commands / trap |
|---|---|---|
| **`gcloud`** | Manage almost all GCP resources (compute, GKE, IAM, deploy…) | `gcloud run deploy`, `gcloud container clusters`, `gcloud projects …` |
| **`gcloud storage`** | Cloud Storage (modern replacement) | `gcloud storage cp/ls/rm` — **preferred over gsutil** |
| **`gsutil`** | Legacy Cloud Storage tool | Being deprecated (unavailable basis after Mar 2027) — exam may say "avoid gsutil, prefer `gcloud storage`" |
| **`bq`** | BigQuery CLI | `bq query`, `bq load`, `bq mk` dataset/table/job mgmt |
| **`kubectl`** | Kubernetes API | GKE workloads, manifests, deployments, pods (not a GCP-wide CLI) |

- `gcloud` is scriptable/CI-friendly — preferred over console clicks for repeatable ops
- ⚠️ Traps: storage ops → `gcloud storage` (modern) not `gsutil`; BigQuery → `bq`; cluster workloads → `kubectl`

### Emulators (local testing)

- Purpose: run same client libraries locally/in CI — **no cloud cost, no prod data, deterministic, fast**
- Set via env host var, e.g. `PUBSUB_EMULATOR_HOST`, `FIRESTORE_EMULATOR_HOST`, `BIGTABLE_EMULATOR_HOST`

| Emulator | Fidelity note |
|---|---|
| Pub/Sub | Topics/subs/messages locally; ordering/retention behaviour approximated |
| Firestore / Datastore mode | Queries/docs locally; Firebase Emulator Suite adds Auth/Storage/Functions |
| Bigtable | **In-memory** — data lost on restart; not for perf/scale testing |
| Spanner | Local instance emulation for SQL/API logic; not true global scale/latency |
| Cloud Storage / Datastore (legacy) | Objects/files locally via fake-gcs / Datastore emulator |

- ⚠️ Emulator proves **API logic**, not production performance, quotas, or multi-region behaviour → load/integration test on real staging env for that
- **Vs Testcontainers:** real containerised deps when emulator fidelity insufficient
- ⚠️ Never point emulator-configured tests at a prod project

### Infrastructure as Code (Terraform)

- **Declarative:** describe desired state → Terraform computes create/update/delete diff
- **Workflow:** `init → validate → fmt → plan → apply → destroy` (plan = review before apply)
- **State:** remote state in **GCS backend** (recommended) — team locking, no state file in Git; state may contain sensitive values
- **Modules:** reusable, versioned building blocks; keep root modules small/single-purpose
- **Variables:** `.tfvars` per env + defaults; secrets via env/Secret Manager, **never committed**
- **Provider pinning:** pin provider + Terraform version (reproducible builds)
- **CI/CD for IaC:** plan on PR → policy check (OPA/Sentinel, linters) → approval → apply on merge; drift detection on schedule
- **Workspaces ≠ environments:** prefer separate state/roots per env over workspace tricks for prod isolation
- ⚠️ Manual console edits cause drift → next apply reverts them; import existing resources instead of recreating
- **Alternatives by context:**

| Tool | Choose when |
|---|---|
| Terraform | Multi-cloud/portable IaC, most exam infra scenarios |
| Config Connector | K8s-native GCP resources declared in-cluster (GitOps) |
| Deployment Manager | Legacy — discontinued, don't recommend for new work |
| gcloud/Ansible scripts | Imperative/VM config tasks, not full infra lifecycle |

### Accessing Google APIs — best practices

- **Auth:** OAuth 2.0 access tokens (short-lived, ~1h) — via **Application Default Credentials (ADC)**
- **ADC order:** attached SA (GCE/GKE/Cloud Run) → env var key → `gcloud auth application-default login` (local dev only)
- **Service accounts:** per-workload identity, least-privilege roles; **never download user/SA keys** in prod (Workload Identity Federation for external)
- **API keys:** identify project/app for quota/billing/abuse limits — **not authentication/authorisation**; restrict by API + app (IP/Android/iOS)
- **Impersonation:** short-lived SA credentials with audit trail — preferred over long-lived keys
- **Scope/minimise:** request only needed APIs/scopes; VPC-SC + private access (PSC/PGA) for sensitive APIs
- **Resilience:**
  - Exponential backoff **with jitter** on retryable errors (429/5xx/timeouts)
  - Retry only **idempotent** operations (or use idempotency keys)
  - Respect `Retry-After`; cap retries; circuit-break downstream
  - Handle `429 RESOURCE_EXHAUSTED` / `rateLimitExceeded` → reduce concurrency, request quota increase
- **Efficiency:** reuse one client object/session (shares token cache — per-request clients hit auth rate limits), paginate, batch requests, regional endpoints, timeouts everywhere
- **Pin client library versions** in prod; upgrade deliberately (beta APIs change surface)

### Google API client libraries — chooser

| Option | Trait | Choose when |
|---|---|---|
| **Cloud Client Libraries** | Idiomatic per-language, built-in auth/retry/pagination/logging | App code calling GCP services (BigQuery, Storage, Pub/Sub…) — default exam answer |
| **Google API Client Libraries** | Generic discovery-based, all Google APIs (non-cloud too) | APIs without a Cloud client lib |
| **gcloud CLI** | Ops/scripting/CI, human-friendly | Admin automation, pipelines |
| **REST / gRPC / HTTP direct** | Full control, no SDK | Custom needs, unsupported surfaces, perf-critical streaming |

- ⚠️ "App in Python/Go/Java calls BigQuery" → Cloud Client Library + ADC, not hand-rolled REST + API key

---

## 6.1 Operational Excellence pillar — Google Cloud Well-Architected Framework

- **Purpose:** run workloads efficiently — deliver value, performance, security, reliability; continuously improve
- **Enablers:** automation (kill toil) + orchestration (coordinate complex flows) + data-driven insights
- **Culture:** blameless/failure-learning, experimentation, shared ownership — tech alone insufficient

| Core principle | Exam keywords |
|---|---|
| Operational readiness & performance via CloudOps | SLOs defined upfront, dashboards/alerts ready **before** launch, load/perf tests, capacity planning |
| Manage incidents & problems | Observability, clear incident process, runbooks, postmortems, prevention actions |
| Manage & optimise cloud resources | Right-sizing, autoscaling, lifecycle automation, cost monitoring/FinOps |
| Automate & govern change | IaC + CI/CD everywhere, policy guardrails, small reversible changes, audit trails |
| Continuously improve & innovate | Retrospectives, chaos/game days, adopting managed services, measuring outcomes |

- **Operational readiness review:** SLOs, alerting, runbooks, dashboards, rollback, capacity, support path — pre-launch gate
- **DORA metrics:** deployment frequency, lead time for change, change failure rate, time to restore (MTTR)
- ⚠️ Pillars trap: Operational Excellence ≠ Reliability (design for failure) ≠ Security ≠ Cost Optimisation — pick ops/culture/automation answer for 6.1

---

## 6.2 Observability solutions

### Monitoring vs Logging vs Tracing vs Profiling

| Signal | Tool | Answers | Trap |
|---|---|---|---|
| **Metrics** | Cloud Monitoring | "Is it healthy? How much?" — CPU, latency p99, error rate, custom metrics | Metrics = aggregated numbers, notindividual events |
| **Logs** | Cloud Logging | "What happened exactly?" — structured events, audit, error detail | Logs ≠ metrics; high volume/cost — filter/exclude noisy logs |
| **Traces** | Cloud Trace (+OTel/OpenCensus) | "Where is time spent across services?" — distributed request waterfall, latency breakdown | Tracing ≠ logging; sampling trade-off |
| **Profiles** | Cloud Profiler | "Which code burns CPU/mem?" — continuous, low-overhead in prod, flame graphs | Profiler ≠ load test; profiling runs on live system safely |
| **Errors** | Error Reporting | "Which exceptions, grouped, trended?" | Grouped stack traces, not raw log search |
| **Uptime checks** | Cloud Monitoring | External probe of public endpoints | Synthetic, outside-in view |

- **Three pillars:** metrics + logs + traces; profiling = fourth pillar for code-level perf
- **Structured logging:** JSON with severity, trace ID correlation (`logging.googleapis.com/trace`), consistent fields
- **Log sinks:** route to BigQuery (analytics), GCS (archive), Splunk/third-party, Pub/Sub
- **Log-based metrics:** turn log patterns into counters/distributions → alertable metrics
- **Log Analytics:** SQL-queryable logs in BigQuery-backed buckets
- **Custom metrics:** app emits via Monitoring API / Prometheus (Managed Prometheus for GKE)
- **Dashboards:** one pane per service — SLOs, RED (Rate/Errors/Duration) or USE, golden signals

### Alerting strategies

- **Alert on SLO burn, not raw CPU:** user-centric symptoms (error rate/latency vs SLO), not causes
- **SLI** = measured (e.g. % successful requests) · **SLO** = target (99.9% over 30d) · **Error budget** = 100% − SLO (allowed failure)
- **Burn-rate alerts:** fast-burn (page now, budget burning quickly) + slow-burn (ticket) — multi-window (1h+6h, 3d)
- ⚠️ Single CPU threshold alert = noisy + misses user impact → wrong answer
- **Alert policy:** condition (metric/log/SQL query) + duration/threshold + notification channel + auto-close
- **Severity routing:** page (urgent, 24×7) vs ticket (business-hours) vs log-only (info)
- **Anti-fatigue:** few, actionable alerts; every alert → runbook; tune/delete noisy alerts
- **Anomaly detection:** Monitoring auto-baseline for metrics with seasonality
- **Notification:** email/PagerDuty/Slack/webhook/Pub/Sub; escalation policies for unacked pages

### Profiling & benchmarking

- **Cloud Profiler:** continuous CPU/heap profiling in prod, near-zero overhead — find hot code paths before they page you
- **Benchmarking:** controlled load test in staging replica → baseline latency/throughput → compare regressions in CI
- ⚠️ Benchmark in prod with real load generators = risk; profile in prod (safe), load-test in staging

---

## 6.3 Deployment & release management

- **CI:** build → unit/integration tests → SAST/SCA/container scan → sign/attest → Artifact Registry
- **CD:** Cloud Deploy pipeline dev→staging→prod, immutable artifact promoted unchanged
- **Release stages:** render → verify (analysis jobs) → canary % ramp → full rollout → observe SLOs
- **Gates:** test pass, scan pass, Binary Authorization attestation, manual prod approval, policy checks
- **Automation:** auto-promote staging on success, scheduled prod windows, auto-rollback on SLO breach
- **Versioning:** immutable image digests + Git SHA; never `:latest` in prod pipelines
- **Rollback plan mandatory** for every release; feature flags decouple release from deploy
- **DB migrations:** expand-contract, backward compatible (see 5.1)
- **Config/secrets:** env-specific config via parameters/Secret Manager; no hard-coded env in image
- **Change mgmt:** change records, maintenance windows, comms — automated but governed
- ⚠️ Exam cue: "release broke prod, need fast safe fix forward/rollback" → canary + auto-rollback + feature flag off, not hotfix-by-console

---

## 6.4 Assisting support of deployed solutions

- **Incident lifecycle:** detect (alert) → triage (severity/impact) → mitigate → resolve → communicate → postmortem
- **Incident ≠ problem:** incident = restore service fast; problem = root-cause prevention so it never recurs
- **Runbooks/playbooks:** pre-written steps per alert/runbook-linked alert policy — on-call follows, doesn't improvise
- **On-call:** primary/secondary rotation, escalation policy, ack SLAs, handoff notes
- **Status comms:** internal + external status page updates at set intervals during major incidents
- **Postmortem:** blameless, timeline, root cause, action items with owners/dates; publish internally
- **Support plans:** Google Cloud Support tiers (e.g. Standard/Premium/Enterprise) — response times/escalation vary by tier; attach Gemini investigation + logs/metrics/dashboards link
- **SLA vs SLO:** SLO = internal target; SLA = contractual commitment to customers (credits if breached) — never promise SLA = SLO
- ⚠️ "Repeat incidents same cause" → problem management + postmortem actions, not faster firefighting alone

**Efficiency (SRE) cheat sheet:**

| Concept | Meaning |
|---|---|
| Toil | Manual, repetitive, automatable ops work — eliminate via automation |
| Error budget | Allowed downtime/failures; spent budget → freeze features, fix reliability |
| Golden signals | Latency, traffic, errors, saturation — monitor these first |

---

## 6.5 Evaluating quality control measures

- **Shift-left QC:** reviews, tests, scans earliest possible — cheapest defect
- **Gates in pipeline (fail = block merge/deploy):**
  - Unit/integration/E2E tests · coverage thresholds (trend, not vanity %)
  - SAST + dependency/SCA scan + container vulnerability scan (Artifact Analysis, SCC)
  - IaC lint/plan review + policy-as-code (OPA/Config Validator, org policies)
  - Binary Authorization + SLSA attestation ("built by trusted pipeline, unchanged")
- **Quality metrics:** DORA (above) + defect escape rate, MTTR, SLO compliance, change failure rate
- **Review points:** code review (2-person), architecture review, pre-prod readiness review (6.1), security review for external exposure
- **Compliance QC:** Audit Logs retained, VPC-SC/org-policy guardrails, periodic access reviews
- ⚠️ QC ≠ only testing: include process/policy gates + production SLO/error-budget gates on releases
- **Release freeze trigger:** error budget exhausted → halt risky deploys until reliability restored (SRE principle)

---

## 6.6 Ensuring reliability in production

### Reliability testing — chooser

| Method | Purpose | Environment / trait |
|---|---|---|
| **Chaos engineering** | Verify steady-state holds under injected failures (kill pod/AZ, latency, errors) | Controlled, small blast radius first; prod only with safeguards + rollback; hypothesis-driven |
| **GameDay / DiRT** | Full-scale failure drill incl. people/process | Disaster Recovery Testing (DiRT) — tests runbooks + humans, not just code |
| **Load testing** | Throughput/latency at expected + peak; find breaking point | Staging replica shaped like prod; soak (endurance), spike, stress variants |
| **Penetration testing** | Find exploitable flaws (app/infra config) | On **your** apps/assets; Google perm posture: pen testing of customer workloads generally allowed without prior approval under rules (no attacks on Google/other tenants) |
| **Fault/DR testing** | Failover, restore from backup/PITR, AZ/regional evacuation | Scheduled drills; untested backup = assumed broken |

- **Chaos principles:** define steady state → hypothesise → inject failure in controlled blast radius → observe → fix → widen scope
- **Blast radius control:** limit to % traffic/one AZ; abort switch ready; business-hours staffing
- ⚠️ Chaos ≠ random breaking in prod without hypothesis/guardrails; pen test ≠ load test; load test ≠ chaos
- **Resilience patterns to state in answers:** retries+backoff+jitter (idempotent only), circuit breaker, bulkheads, timeouts, graceful degradation, multi-AZ/region failover, health-check-driven traffic removal
- **Capacity:** headroom for peak + AZ loss (N+1); autoscaling tested under load, not assumed
- **Backup/restore drills:** regularly restore to isolated project, verify data integrity + RTO/RPO met
- ⚠️ Exam cue: "prove system survives AZ/pod failure in prod safely" → chaos engineering; "prove it handles Black Friday spike" → load test; "find security flaws ethically" → pen test

---

## ⚡ Last-minute traps (all of Sections 5–6)

- Cloud Build = CI build/test · Cloud Deploy = CD promotion/approvals
- Quota (per-consumer total) ≠ SpikeArrest (burst smoothing) ≠ Cloud Armor rate rules (edge WAF)
- API key identifies ≠ OAuth authorises · ADC + workload SA, never prod keys
- Emulator in CI for logic ≠ staging load test for performance
- `gcloud` = all GCP · `bq` = BigQuery only · `kubectl` = K8s only · `gcloud storage` > legacy `gsutil`
- Cloud Shell/Editor = browser environment · Cloud Code = IDE extension for local GKE/Cloud Run dev loop
- Terraform state → GCS remote backend; console edits = drift
- DMS = live replication (low downtime) ≠ one-time dump/load
- Alert on SLO burn rate (user impact), not CPU alone
- Canary gradual + auto-rollback for risky prod releases; blue/green for instant flip
- Incident = restore now · Problem = prevent recurrence (postmortem actions)
- SLO (internal target) ≠ SLA (contractual)
- Error budget spent → freeze releases, fix reliability first
- Gemini Cloud Assist helps investigate/design — verify output, not a support SLA
- Chaos (controlled failure) ≠ load (volume) ≠ pen test (security flaws)

---

## Sources (authoritative, accessed for this revision)

- Professional Cloud Architect Exam Guide v6.1 — <https://services.google.com/fh/files/misc/v6.1_pca_professional_cloud_architect_exam_guide_english.pdf>
- Well-Architected Framework — Operational Excellence pillar — <https://docs.cloud.google.com/architecture/framework/operational-excellence>
- Best practices for securing applications and APIs using Apigee — <https://cloud.google.com/architecture/best-practices-securing-applications-and-apis-using-apigee>
- Apigee rate-limiting (SpikeArrest/Quota) — <https://docs.cloud.google.com/apigee/docs/api-platform/develop/rate-limiting>
- Gemini Cloud Assist overview — <https://docs.cloud.google.com/cloud-assist/overview>
- Cloud Deploy deployment strategies / canary — <https://docs.cloud.google.com/deploy/docs/deployment-strategies>
- Client libraries best practices — <https://docs.cloud.google.com/apis/docs/client-libraries-best-practices>
- Cloud Shell Editor overview — <https://docs.cloud.google.com/shell/docs/editor-overview>
- Cloud Code overview — <https://cloud.google.com/code/docs/shell/overview>
- Terraform on Google Cloud best practices — <https://cloud.google.com/docs/terraform/best-practices/security>
- Google Cloud SDK / emulators overview — <https://cloud.google.com/sdk/docs/overview>
- Migration tools (Migration Center) — <https://docs.cloud.google.com/migration-center/docs/migration-modernization-tools>
- Cloud Monitoring alerting overview — <https://docs.cloud.google.com/monitoring/alerts>
- Alerting on SLO burn rate — <https://cloud.google.com/stackdriver/docs/solutions/slo-monitoring/alerting-on-budget-burn-rate>
- Reliability: create reliable operational processes & tools (chaos) — <https://cloud.google.com/architecture/framework/reliability/create-operational-processes-tools>
