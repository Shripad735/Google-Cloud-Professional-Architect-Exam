# Section 4 — Analyzing & Optimizing Technical & Business Processes (~15%) — Quick Revision

- Exam lens: **process + people + reliability**, not just product choice — pick the option that improves delivery, learning, adoption, or cost control
- Golden rule: automate repeatable work, make failures visible, fix the system not the symptom
- **Trap:** a technically elegant answer that ignores skills, stakeholders, cost, or testability loses
- **Trap:** manual one-off heroics vs repeatable automated process — exam almost always wants the repeatable process

## 4.1 Analyzing & Defining Technical Processes

### SDLC — Software Development Life Cycle

- Stages: requirements → design → build/develop → test → deploy/release → operate/monitor → maintain/retire
- **Waterfall:** linear, heavy upfront spec/sign-off — suits fixed-scope, regulated, hardware-like delivery
- **Agile/Scrum:** short iterations/sprints, working software feedback — suits changing requirements
- **DevOps:** development + operations shared ownership, automation, continuous feedback — suits cloud-native delivery
- SDLC artefact discipline: requirements traceability, code review, version control, release notes, rollback plan
- Environments mirror prod progressively: dev → test/QA → staging/pre-prod → prod — isolated projects/accounts, config/secrets externalised per env
- **Shift-left:** test, security scanning, IaC validation early in pipeline — cheaper than prod fixes
- **Trap:** SDLC ≠ deployment tool — SDLC is the end-to-end process; CI/CD is the automation inside it

### CI/CD on Google Cloud

- **CI (Continuous Integration):** every commit → automated build + unit tests + lint/security scans; fast feedback, broken main is stopped early
- **CD — Continuous Delivery:** CI artefact automatically promoted toward prod; prod release may still need a manual approval gate
- **CD — Continuous Deployment:** delivery fully automated to prod with no manual gate — needs strong automated tests/canary analysis
- Pipeline flow exam version: source (Cloud Source Repositories/GitHub/GitLab/Bitbucket) → build/test → artefact registry → deploy to target → verify → promote/rollback
- **Cloud Build:** managed build execution — compile, test, container build, IaC apply; triggered by webhook/push/PR/manual/schedule; `cloudbuild.yaml` steps/substitutions
- **Artifact Registry:** managed Docker/Maven/npm/Python image + artefact store — single versioned, scannable source for deploy; replaces deprecated Container Registry for new work
- **Cloud Deploy:** managed **delivery** (not build) — delivery pipelines, targets, promotion sequence dev→staging→prod, approvals, rollback; calls GKE/Cloud Run/Anthos clusters
- **Skaffold:** local/K8s dev loop — build/push/deploy/test in one command; pairs with Cloud Build/Deploy
- **Binary Authorization:** deploy-time policy — only images with valid attestation/provenance (SLSA-style) deploy to GKE; supply-chain security
- Immutable artefacts: build once, promote same image through envs — never rebuild per environment
- Secrets/config: Secret Manager + per-env config — never baked into image or committed to repo
- IaC in pipeline: Terraform plan in CI (reviewable diff) → apply in CD with approval/state locking; detect drift continuously

| Service/tool | Job | Use when exam says |
|---|---|---|
| Cloud Build | Build, test, package images/artefacts | "automate builds/tests on every commit" |
| Artifact Registry | Store/version/scan images & packages | "single secure image repository" |
| Cloud Deploy | Promote releases across targets with gates/rollback | "managed promotion dev→prod, approvals, rollback" |
| Skaffold | Local GKE dev build-deploy loop | "fast local Kubernetes iteration" |
| Terraform / Infra Manager | Declarative infrastructure provisioning | "repeatable infra as code" — see provisioning table below |

### Deployment Strategies

| Strategy | How it works | Strength | Risk / exam cue |
|---|---|---|---|
| All-at-once / big-bang | Replace all instances at once | Simplest, fast | Highest blast radius — avoid for critical prod |
| Rolling / wave | Replace instances gradually | Smooth capacity, partial rollback | Mixed versions coexist — needs backward-compatible APIs/data |
| **Canary** | Small % traffic to new version → ramp 1%→10%→100% on metrics | Limits blast radius, real-traffic validation | Needs metrics/auto-rollback — Cloud Deploy/Cloud Run traffic split |
| **Blue/green** | Two identical envs; flip traffic blue↔green | Instant rollback by flipping back | Double infra cost; DB schema must support both versions |
| Shadow | Send prod traffic copy to new version, discard results | Zero user impact testing | Costly, no real user feedback on writes |

- Progressive delivery = canary/blue-green + automated analysis (error rate, latency, SLO burn) + abort/rollback — preferred exam answer for risky releases
- **Trap:** blue/green rollback is fast only if data changes are backward-compatible — irreversible DB migration breaks the flip-back
- Feature flags decouple deploy from release — deploy dark, enable per user/cohort; trap: flags ≠ canary (flags = feature exposure, canary = version traffic %)

### Testing & Validation — Software

| Test type | Scope | Runs where | Exam cue |
|---|---|---|---|
| Unit | Single function/class, mocked deps | CI, seconds, cheapest | "fast feedback on every commit" |
| Integration | Services/DB/APIs wired together; contract tests | CI/staging with emulators or real services | "components work together" |
| System / End-to-end (E2E) | Full user journey in prod-like env | Staging/pre-prod | "checkout flow works end-to-end" |
| Acceptance / UAT | Business criteria sign-off with users | Pre-prod | "meets business requirements" |
| Regression | Re-run suite proving old behaviour intact | Every release | "change didn't break existing features" |
| Smoke / sanity | Shallow critical-path check after deploy | Prod/staging post-deploy | "is it basically alive?" |
| Load / performance | Expected peak users/requests; latency/throughput vs SLO | Staging, isolated | "handles Black Friday traffic" |
| Stress | Beyond capacity until break — find breaking point | Staging | "what breaks first, gracefully?" |
| Soak / endurance | Sustained load for hours-days — leaks, degradation | Staging | "memory leak over 48h" |
| Security: SAST/DAST/SCA | Static code, dynamic running app, dependency CVEs | CI (SAST/SCA), staging (DAST) | "shift-left vulnerability checks" |

- Testing pyramid: many fast unit tests (base) → fewer integration → few E2E (top) — inverted pyramid (all E2E) = slow, flaky, expensive
- Emulators (Datastore/Pub/Sub/Bigtable/Spanner) for local/CI integration tests — fast/cheap, but **trap:** emulator pass ≠ prod parity; still need staging validation
- Flaky tests: quarantine + fix; never ignore/delete silently — flaky suite destroys CI trust and release gates
- Test data: synthetic/masked — never copy raw prod PII into lower envs
- **Trap:** manual testing only at release = slow + missed edge cases — exam wants automated tests in CI on every change

### Testing & Validation — Infrastructure

- **IaC testing:** `terraform validate` / `plan` (review diff before apply) → policy checks (OPA/Organization Policies: allowed regions, labels, public IPs) → apply in sandbox/dev → verify with assertions (e.g. Kitchen-Terraform/Terratest)
- Policy-as-code gates in pipeline: deny non-compliant deployments before they reach prod
- Config drift detection: scheduled `terraform plan` comparing state vs reality; alert/remediate drift
- Infrastructure smoke tests after provisioning: ports open, IAM works, DNS resolves, health checks pass
- Load/perf validation before prod launch and after major change — capacity assumed ≠ capacity proven
- **Trap:** clicking through Console to verify infra manually doesn't scale — exam wants automated post-provision validation

### Troubleshooting & Root Cause Analysis (RCA)

- **Blameless postmortem:** focus on system/process contributors, not the person — naming/blaming individuals is always the wrong option
- Postmortem contents: timeline (what/when detected), customer impact, root/contributing causes, what went well/badly, corrective action items with owners + dates
- **5 Whys:** iterative "why?" down the causal chain — stop at actionable system fix, not surface symptom
- Root cause vs trigger vs contributing factor — fix all three: trigger (this time), root (why possible), contributors (why undetected/unmitigated)
- Corrective actions must prevent recurrence class-wide: add alert, automation, guardrail, test, runbook — "be careful next time" is not an action item
- Evidence first: logs/metrics/traces (Cloud Logging/Monitoring), change log correlation — most incidents correlate to a recent deploy/change
- Error budget (SRE): agreed acceptable failure rate per SLO period — budget exhausted → freeze feature releases, prioritise reliability; budget healthy → ship faster
- **Toil:** manual repetitive ops work — automate it; exam cue "engineers spend days on manual checks" → automate + alert
- Incident learning loop: detect → respond → mitigate → postmortem → automate/prevent → update runbooks/dashboards/tests
- **Trap:** restart/fix symptom and move on vs postmortem + preventive automation — exam wants RCA + prevention

### Service Catalog & Provisioning

- **Service Catalog:** approved, curated, self-service menu of solutions/templates — teams launch compliant stacks without bespoke builds or central-team tickets
- Value: standardisation + guardrails + speed — compliance embedded in template, not policed after the fact
- Golden paths / platform templates: opinionated paved-road stacks (network, DB, IAM, logging, labels) teams consume instead of assembling from scratch
- Provisioning building blocks: IaC templates/modules, golden images, Project Factory / landing-zone modules, Org Policies, VPC-SC/security baselines baked in
- Lifecycle: version templates, deprecate old versions, track launches/cost per solution — catalog is a product, needs owners
- **Trap:** self-service without guardrails = shadow sprawl — catalog solution must combine templates + IAM + policy + budget controls

| Provisioning approach | What it is | Use / trap |
|---|---|---|
| Terraform (+ modules/state) | Declarative, multi-cloud IaC, provider ecosystem | **Default exam answer** for new IaC provisioning; state locking, plan review |
| Infra Manager (managed Terraform) | Google-managed Terraform workspace/service | Managed alternative when team wants no self-run TF state infra |
| Deployment Manager | Legacy Google declarative IaC | **Deprecated** — support discontinued Apr 2026 (migration target: Infra Manager/Terraform); legacy exam scenarios may still name it, new designs choose Terraform |
| Service Catalog solution (Terraform/DM-based) | Packaged template users launch from catalog | "many teams need same compliant stack, self-service" |
| Console/manual clicks | Ad-hoc creation | **Trap:** unrepeatable, unauditable, drift-prone — wrong for repeatable provisioning |
| Cloud Deployment Manager template in Service Catalog | Older catalog pattern | Recognise it, but prefer Terraform-based for new builds |

- Org-level guardrails that make catalogs safe: Organization Policies (constraints), VPC Service Controls, labels/tags mandatory, budgets/alerts per project, audit logging

### Disaster Recovery (DR)

- **RPO (Recovery Point Objective):** max acceptable **data loss** measured in time — "how much data can we afford to lose?" (e.g. RPO 1h = lose ≤1h of writes)
- **RTO (Recovery Time Objective):** max acceptable **downtime** to restore service — "how fast must we be back?" (e.g. RTO 4h)
- RPO driven by backup/replication frequency; RTO driven by automation, pre-provisioned capacity, runbook simplicity
- **MTTR:** actual mean time to restore (observed) vs RTO target (required) — test to prove RTO is real
- Tier applications by criticality first (Tier 1 payments RPO/RTO≈0 → Tier 3 internal tools RPO/RTO hours-days) — one DR pattern for everything wastes money
- Retention/regulatory/legal-hold may force longer backup retention than RPO alone suggests
- Untested DR = no DR — schedule failover drills/game days, measure actual RTO/RPO achieved

#### DR Patterns — Cost vs Speed Trade-off

| Pattern | What runs in DR site | Typical RTO | Typical RPO | Cost | Exam cue |
|---|---|---|---|---|---|
| **Cold / Backup & Restore** | Nothing — backups only, build from scratch on disaster | Hours–days | Hours (backup interval) | Lowest | "lowest cost, tolerate long outage" |
| **Pilot Light** | Minimal core always-on (e.g. DB replica, DNS), app tier built on failover | ~1 hour | Minutes–hours | Low | "core data kept warm, app scales up on event" |
| **Warm Standby** | Scaled-down copy of prod running, scale up on failover | Minutes–~1h | Seconds–minutes (async replication) | Medium | "balance cost vs recovery speed" — most common exam answer for moderate RTO/RPO |
| **Hot / Active-Passive HA** | Full prod replica idle-but-ready, instant/promoted failover | Seconds–minutes | ~0–seconds | High | "failover in minutes, data replicated continuously" |
| **Active-Active (Multi-site)** | Both sites serve prod traffic simultaneously | ~0 | ~0 (sync/strongly consistent) | Highest | "zero/low RTO+RPO across region loss, global app" |

- **Trap:** backup alone does not meet a low RTO — restore+rebuild time usually dominates; low RTO needs pre-built standby
- **Trap:** hot standby with async replication still loses data on sudden region loss — RPO≈0 needs synchronous replication or strongly-consistent multi-region store
- HA vs DR vs backup: HA prevents failure impact; DR recovers after declared disaster; backup enables restore — complementary, not interchangeable

| Replication | Guarantee | Cost/latency | Use when |
|---|---|---|---|
| Synchronous | Write ack only after copies in both locations — no loss on failover | Higher latency/cost | RPO = 0 |
| Asynchronous | Ack after local write, replicate after — possible recent-data loss | Lower latency/cost | Small RPO acceptable (minutes) |

#### GCP DR Building Blocks

- **Zonal → Regional → Multi-regional scope escalates cost:** zonal resource (single zone) dies with zone; regional (multi-zone) survives zone loss; multi-region survives region loss
- Compute: regional MIGs + global HTTPS LB across zones/regions; instance templates/golden images for fast rebuild
- DB: Cloud SQL HA (multi-zone failover, same region) + read replica / cross-region replica (async, for region loss); **Spanner multi-region** for strong consistency + region survival (RPO≈0 pattern)
- Storage: Cloud Storage dual/multi-regional buckets for backup targets; cross-region replication; snapshot schedules on Persistent Disks
- **Backup and DR Service:** managed backup/restore for Compute Engine/GCVE/Filestore workloads — centralised policies, app-consistent recovery points
- GKE: multi-zone/multi-cluster with Velero backup/restore, GitOps redeploy (Argo CD/Cloud Deploy) — cluster rebuild from IaC/Git is the DR path
- Failover mechanics: Global LB + Cloud DNS health checks preferred over manual DNS IP swaps; automate promotion of replicas where possible
- **Failback matters:** exam overlooked step — re-sync data written during outage back to primary before switching back; split-brain prevention (single writer promotion)
- Locality/residency-constrained workloads: DR region must still satisfy data-residency law — cheapest secondary region may be illegal
- **Trap:** relying on control-plane APIs during region outage for critical-path recovery — design recovery to minimise manual/control-plane dependency where feasible

## 4.2 Analyzing & Defining Business Processes

### Stakeholder Management

- Identify stakeholders early: sponsors, end users, security/compliance, finance, ops/SRE, vendors — each with different success criteria
- Map by **power/interest:** high-power/high-interest = manage closely (deciders); high-power/low-interest = keep satisfied; low-power/high-interest = keep informed; low/low = monitor
- **RACI:** Responsible (does work), Accountable (owns outcome — exactly one), Consulted (two-way input), Informed (one-way updates)
- Influencing/facilitation: workshops, demos/prototypes, pilots — evidence beats opinions for resistant stakeholders
- **Trap:** designing in isolation then announcing a done solution — exam wants early involvement + feedback loops

### Change Management

- Change = people adoption problem as much as technical cutover — plan comms, training, support for the human transition
- Adopter-curve lens: champions/early adopters first → pilot → wider rollout; laggards need more support, not blame
- Effective pattern: clear why (vision/benefits) → what's changing & when → training/practice env → pilot with feedback → phased rollout → hypercare/support → reinforce new normal
- Resistance signals: workarounds, shadow processes, low adoption metrics — treat as design/feedback signal, fix usability/training
- Change freeze windows + CAB-style approval for high-risk prod changes; emergency change path for incidents
- **Trap:** big-bang cutover with no training/comms vs phased pilot + champions — exam wants phased

### Team Assessment & Skills Readiness

- Skills/gap assessment vs target architecture **before** committing to a design — design must match team's operable skills or budget training/managed services
- Skills matrix: current capability per person/team vs required (cloud, K8s, IaC, security, data) — gaps drive hiring/training/partner/managed-service choices
- **Cloud-managed services reduce ops skill burden** — team weak in DB patching → Cloud SQL/Spanner over self-managed DB on VMs
- T-shaped engineers + platform team enablement: central platform builds golden paths, product teams consume — don't make every team reinvent infra
- Conway's Law awareness: org communication structure shapes architecture — align team boundaries with service boundaries
- Training/certification/partnership levers when gaps are strategic; interim managed services when gaps are urgent
- **Trap:** choosing a fashionable hard-to-operate stack the org cannot run — exam penalises skill-blind designs

### Decision-Making Processes

- **ADR (Architecture Decision Record):** lightweight written record — context, options considered, decision, consequences; prevents re-litigation
- Decide with explicit criteria + trade-off matrix (cost, risk, compliance, time, operability, lock-in) scored against stated requirements
- Single accountable decider per decision (DACI/RACI) — consensus-seeking with no decider = stall; user voting ≠ accountability
- Time-box decisions; reversible decisions decide fast, irreversible (data model, vendor lock-in, residency) decide carefully
- Escalation path defined upfront for blocked decisions — who breaks ties and by when

### Customer Success Management

- Success = adoption + business outcome, not go-live date — define success metrics upfront (usage, KPI improvement, NPS/CSAT, cost savings)
- Health signals: low adoption, support ticket themes, feature usage drop, sponsor silence — intervene proactively, don't wait for churn
- QBRs/EBRs with outcome review: goals met? roadmap alignment? risks? — recurring value proof, not status theatre
- Onboarding/enablement drives adoption: training, docs, office hours, champions network
- Feedback loop into roadmap: feature requests + pain points prioritised by customer value
- **Trap:** "project delivered = success" — exam wants adoption/outcomes measured after launch

### Cost Optimization / Resource Optimization — CapEx vs OpEx

|  | CapEx | OpEx |
|---|---|---|
| Nature | Upfront capital spend on owned assets | Ongoing pay-per-use operational spend |
| On-prem example | Servers, storage, licences bought outright | Staff, power, maintenance contracts |
| Cloud equivalent | Reserved/committed capacity purchases, upfront | On-demand consumption billing |
| Exam lens | Cloud shifts CapEx→OpEx (no hardware purchase), but commitments reintroduce predictable spend | Cloud bill visibility/optimisation is an OpEx discipline (FinOps) |

- **FinOps loop:** Inform (visibility) → Optimize (right-size/commit/archive) → Operate (governance, budgets, culture) — repeat continuously, not once
- Visibility foundations: billing export to BigQuery, labels/tags per app/env/team/owner, project/folder hierarchy for showback→chargeback
- Budgets + alerts at 50/75/90/100% thresholds per project — surprise bills are a governance failure
- **Recommender / FinOps Hub:** idle-resource shutdown, right-sizing, storage/other config, CUD purchase recommendations
- Right-size: evaluate actual CPU/memory utilisation — oversized idle VMs are the #1 waste pattern
- Autoscale/schedule: scale-to-zero/schedules for dev/test/non-business-hours workloads
- Storage optimisation: lifecycle rules → cheaper classes (Regional→Nearline→Coldline→Archive), delete orphan snapshots/disks, compress

| Discount/mechanism | How it works | Best fit | Trap |
|---|---|---|---|
| **Sustained Use Discounts (SUD)** | Automatic for running >25% of month (mostly GCE/Core) | Steady baseline compute | Automatic but shallower than committed plans — don't buy commitment for SUD territory and double-count |
| **Committed Use Discounts (CUD) — resource/spend-based** | 1-yr or 3-yr commitment for discount (~37%/55% class) | Predictable baseline usage | Commitment sized to trough usage, not peak — oversized commitment wastes money |
| **Spot / Preemptible VMs** | Deep discount, interruptible with ~30s notice | Fault-tolerant batch, CI, stateless workers with checkpoints | **Trap:** never for stateful/interrupt-sensitive prod paths |

- Egress/network cost is a first-class lever: cross-region/multi-cloud replication and internet egress dominate surprise bills
- FinOps culture: engineers see cost dashboards for their project; cost per business transaction/customer is the KPI that matters
- **Trap:** cheapest-on-paper ≠ cheapest total — include staffing/ops burden, egress, dual-running, and support tiers in TCO

### Business Continuity (as a Process)

- **BCP** covers whole business (people, sites, suppliers, manual workarounds, comms) — **DR** is the IT-systems subset; never conflate them — **Trap**
- Business Impact Analysis (BIA): rank processes by impact of loss + maximum tolerable downtime/data loss → sets RTO/RPO tiers per process
- Continuity strategies beyond IT restore: alternate site/work-from-anywhere, manual fallback procedures, supplier contingencies, cross-training key roles
- Plan ownership + review cadence: named owner, scheduled updates after org/architecture changes, communicated to all staff
- Test like DR: tabletop exercises (talk-through) + functional failover tests — paper-only plan fails at contact
- Recovery order: people safety/comms → identity/network foundation → critical data → critical apps → remaining services
- Dependencies mapped: a "restored" app whose identity provider/DNS/payment dependency is down is not recovered

## 4.3 Reliability Procedures in Production

### Core Reliability Practices

- Define SLOs from user experience ("95% of checkouts < 2s, 99.9% success") → SLIs measure → error budget governs release pace
- Observability as procedure: dashboards + alerts on SLO burn rate (fast-burn paging, slow-burn tickets), not CPU-only alerts
- Runbooks for known failure modes + escalation/on-call rotation with clear severity and comms duties
- Graceful degradation: shed non-critical features (recommendations, analytics) to protect core transactions under stress
- Game days + chaos experiments on a schedule — reliability is drilled, not assumed

### Chaos Engineering

- **Chaos engineering:** deliberate controlled disruption in prod-like/prod env to surface hidden weaknesses before real incidents do
- Steady-state hypothesis first: define normal metrics/behaviour expected, then inject fault, compare — experiment without hypothesis = random breakage
- Principles: prod-like environment, small blast radius, automated abort/rollback criteria, hypothesis + steady-state metrics, minimal manual intervention, learn + fix, repeat
- Google practice: **DiRT (Disaster Recovery Testing)** — large-scale game days simulating region/service failures across teams
- Failure injections: kill instances/nodes/zones, add latency/packet loss, exhaust disk/memory, DNS failure, dependency outage simulation
- Tools/recipes: open-source chaos recipes (GoogleCloudPlatform/chaos-engineering), LitmusChaos/gremlin-style injectors, GKE node drain/kill drills
- **Trap:** chaos without guardrails/metrics/abort criteria in prod — exam wants hypothesis + bounded blast radius + rollback, ideally starting staging/pre-prod
- Chaos is **not** load testing and **not** pen testing — chaos tests resilience behaviour; load tests capacity; pen tests exploitability

### Penetration Testing & Adjacent Testing

| Procedure | Question it answers | Method | Notes |
|---|---|---|---|
| Vulnerability scanning | Known CVEs/misconfigs present? | Automated scanner (e.g. Web Security Scanner, container scanning) | Continuous hygiene; findings ≠ exploited risk proof |
| **Penetration testing** | Can an attacker actually exploit weakness to impact? | Authorised simulated attack by skilled testers (internal/red team/external) | Scoped rules of engagement, prod precautions, responsible handling of findings |
| Load/performance testing | Does it meet latency/throughput SLO at expected + peak load? | Synthetic traffic generators in staging (k6/JMeter-style) | Pre-launch + pre-peak + after major change |
| Chaos/game day | Does it degrade/recover gracefully under injected failure? | Controlled fault injection vs steady-state hypothesis | Resilience proof |

- Pen test findings feed remediation priority by exploitability + asset criticality, then re-test to verify closure
- Pair pen testing with detection testing: did monitoring/alerting catch the simulated attack? (purple-team idea)
- Web Security Scanner / Artifact Analysis container scanning for continuous checks between formal pen tests — formal test is periodic, scanning is ongoing
- **Trap:** choosing only scanning when exam asks "prove exploitable impact" — scanning lists holes, pen test demonstrates the path

### Quick Scenario Cues → Exam Answer Patterns

- Repeated incidents, same causes → blameless postmortems + tracked preventive actions + alerting/automation fixes
- Manual provisioning queues slow teams → Service Catalog golden paths + Terraform modules + policy guardrails
- Risky release, fear of outage → CI gates + canary with automated rollback via Cloud Deploy, not big-bang
- RPO 0 / RTO minutes + region loss → multi-region active/active-or-hot with sync/strong consistency (Spanner-class pattern), Global LB
- Tight budget, low criticality, hours of downtime OK → cold backup-and-restore, no standing DR fleet
- Surprise cloud bill → budgets/alerts + labels + billing export + Recommender right-sizing/idle shutdown + CUD sized to baseline
- Team cannot operate chosen stack → managed services + training/enablement + platform-golden-paths before hero architecture
- Stakeholder resistance/blocked rollout → stakeholder map + champions/pilot + comms/training plan, not more tech features
- "Prove we can survive zone/region failure" → scheduled DR drill/game day or chaos experiment measuring actual RTO/RPO vs targets

## Sources

- [Professional Cloud Architect Exam Guide — Google Cloud](https://cloud.google.com/learn/certification/guides/professional-cloud-architect)
- [Architecting disaster recovery for cloud infrastructure outages](https://cloud.google.com/architecture/disaster-recovery)
- [Disaster recovery scenarios for applications](https://docs.cloud.google.com/architecture/dr-scenarios-for-applications)
- [Overview of Cloud Deploy](https://cloud.google.com/deploy/docs/overview)
- [Use a canary deployment strategy — Cloud Deploy](https://docs.cloud.google.com/deploy/docs/deployment-strategies/canary)
- [Deployment Manager deprecation](https://docs.cloud.google.com/deployment-manager/docs/deprecations)
- [Getting started with chaos engineering — Google Cloud Blog](https://cloud.google.com/blog/products/devops-sre/getting-started-with-chaos-engineering)
- [Well-Architected Framework: Cost optimization pillar](https://cloud.google.com/architecture/framework/cost-optimization)
- [Well-Architected Framework: Operational excellence pillar](https://cloud.google.com/architecture/framework/operational-excellence)
- [Google SRE Book — Service Best Practices (error budgets, postmortems)](https://sre.google/sre-book/service-best-practices)
