# Section 1 — Designing & Planning a Cloud Solution Architecture (~25%) — Quick Revision

- Exam weight: heaviest section — most questions are trade-off / best-fit choices, not product recall
- Method: extract constraints from stem → eliminate options violating a hard constraint → pick managed service when ops burden matters
- Hard constraints first: compliance/data residency, latency, RPO/RTO, licence, budget, deadline
- **Trap:** vendor-favourite technology that breaks a stated constraint loses, even if "best practice" generally

## 1.1 Design for Business Requirements

### Requirements & Product Strategy

- **Functional:** what system must do — features, workflows, integrations, user journeys
- **Non-functional (NFR):** how well — availability, scalability, latency, throughput, security, compliance, durability, portability, cost ceiling
- NFRs must be measurable: "99.95% uptime", "p95 < 200 ms", "RPO ≤ 1 h", "data stays in EU" — vague NFR = design smell
- Business use case first, technology second — no product choice without a driver
- Product strategy: target users, growth/adoption curve, time-to-market, build-vs-buy economics
- Users/regions/devices → drives region placement, latency budget, scale forecast
- Success criteria agreed upfront — before build, not after launch
- Constraints to surface early: regulatory, data residency, legacy dependencies, skills, budget, fixed deadline (e.g. data-centre exit date)

### Business Continuity Plan (BCP)

- **BCP:** whole-business continuity — people, process, site, suppliers, manual workarounds; broader than DR
- **DR:** technical recovery of systems/data — subset of BCP
- BCP elements: critical processes ranked, impact analysis, recovery priorities, roles/RACI, communications plan, manual fallback procedures, test schedule
- Test BCP/DR — untested plan = no plan; tabletop + actual failover exercises
- Recovery order matters: foundation (identity, network) → data tier → app tier → integrations
- **Trap:** BCP ≠ backup policy — backups alone don't restore people/process operations

### Cost Optimisation at Design Time

- Estimate early: Google Cloud Pricing Calculator → architecture-level estimate
- TCO comparison: on-prem (hardware, licences, staff, facilities) vs cloud (run + egress + migration + dual-running)
- Dual-running cost during migration is a real line item — often exam's hidden cost
- Cheapest design levers: managed/serverless (pay per use), right-sizing, storage class lifecycle, regional vs multi-regional scope, spot/CUDs (see 1.2/1.3)
- Cost drivers to name: egress, cross-region replication, always-on HA replicas, high-IOPS disks, retrieval fees, logging retention
- FinOps from day 1: billing export to BigQuery, labels/tags per app/env/team, budgets + alerts per project/folder
- Org/folder design enables chargeback/showback — cost governance is an org-structure decision
- **Trap:** cheapest unit price often loses to total cost — e.g. self-managed cheap VM + expensive staff/ops vs managed service

### Supporting Application Design

- Infrastructure must match app pattern: monolith vs microservices vs event-driven vs batch
- Stateless app tier → scale horizontally behind LB; state pushed to managed DB/cache/object storage
- Loosely coupled services → independent deploy/scale/fail; communicate via APIs/events, not shared DB
- Async where possible: queues/events absorb spikes, decouple slow consumers
- Design for failure: retries with backoff, timeouts, circuit breakers, graceful degradation, idempotency for retried operations
- No single point of failure on critical path: redundant LB/managed multi-zone services
- Configuration/secrets externalised — never baked into image; Secret Manager + config per environment
- Environments: dev/test/prod isolation — separate projects/folders, no shared prod credentials

### Integration Patterns with External Systems

| Pattern | Use when | GCP primitives |
|---|---|---|
| Synchronous API (REST/gRPC) | Real-time read/write needed in request path | API Gateway, Apigee, Cloud Endpoints, external HTTPS LB |
| Event-driven async | Decouple producer/consumer, spike absorption, fan-out | Pub/Sub, Eventarc, Cloud Run functions/jobs |
| Batch file exchange | Bulk feeds, partner files, legacy systems | Cloud Storage + notification → Dataflow/job, Storage Transfer Service |
| CDC / replication streaming | Near-real-time copy of DB changes | Datastream → BigQuery/Cloud Storage/Spanner |
| B2B / partner managed API | Monetised, governed, rate-limited external APIs | Apigee — policies, quotas, developer portal, security |
| Hybrid connectivity | Private, predictable traffic on-prem ↔ cloud | Interconnect/VPN (see 1.3) |

- Anticorruption layer / strangler pattern: wrap legacy system behind new API, migrate callers incrementally
- Contract first: schema/versioning on APIs and events — breaking change = consumer breakage
- AuthN/AuthZ across boundary: OAuth2/OIDC, workload identity federation, API keys only for low-sensitivity/public-client cases
- **Trap:** shared database between systems = tightest coupling — avoid; use API/event contract

### Movement of Data

- Choose by: dataset size, available bandwidth, downtime window, freshness needed, egress cost
- Online transfer: network-based — simple, but time = size ÷ bandwidth; egress charges apply
- Offline transfer: ship device when data too large / bandwidth too low — no network contention
- Replication/CDC: minimises cutover downtime and data loss vs big-bang copy
- Pre-seed then replicate: initial bulk copy offline/online, then CDC catch-up — classic large-DB pattern
- Data gravity: move compute to data (or vice versa) deliberately — cross-region chatty traffic = latency + egress bill
- **Trap:** "move everything then cut over" fails at scale — exam answer is usually replicate-then-cutover

### Design Decision Trade-offs (Know the Axes)

| Trade-off | Cheap/simple end | Expensive/robust end |
|---|---|---|
| Availability scope | Single zone | Regional → multi-regional → global active-active |
| Consistency | Eventual (Bigtable/Firestore cache) | Strong (Spanner, single-region Cloud SQL primary) |
| Latency | Single central region | Edge/regional placement near users, CDN |
| Managed vs control | Fully managed/serverless (GKE Autopilot, Cloud Run, Cloud SQL) | Self-managed on GCE (max control, max ops) |
| Durability vs retrieval cost | Archive storage (cheap store, costly/slow retrieve) | Standard storage (fast, pricier) |
| Durability vs availability | Backup/restore (low RPO/RTO) | Synchronous multi-zone/region replication |

- CAP in practice: partition tolerance assumed (network partitions happen) → consistency vs availability choice per workload
- Every HA/DR upgrade costs money + complexity — match level to stated RPO/RTO/SLO, never gold-plate
- Document decisions: Architecture Decision Record — context, options, decision, consequences
- Reversible vs irreversible decisions: prefer reversible (managed service swap) over locked-in formats/protocols

### Workload Disposition — Build / Buy / Modify / Deprecate

| Strategy | Meaning | Pick when |
|---|---|---|
| **Build** | Custom-build on cloud | Differentiator, no suitable product, full control needed |
| **Buy** | Buy SaaS / marketplace product | Commodity need, speed > customisation (e.g. CRM → SaaS) |
| **Modify** | Replatform/refactor existing app | Keep business logic, gain cloud benefits |
| **Deprecate** | Retire/replace workload | EOL, redundant, negative ROI, vendor unsupported |

- Map to migration Rs (1.4): Build≈Rebuild/Refactor · Buy≈Repurchase · Modify≈Replatform/Refactor · Deprecate≈Retire
- **Retain** is the 5th real option: stay put for now — legal hold, latency, licence, or no ROI yet
- Decide per workload, never one strategy for whole estate
- **Trap:** rewrite-everything is rarely correct — cost/time/risk usually favour rehost/replatform for commodity apps

### Success Measurements — KPIs, ROI, Metrics

- **KPI:** business outcome — revenue, conversion, active users, cost per transaction, churn
- **ROI:** (benefits − costs) ÷ costs; payback period = time to recoup investment
- **TCO:** build + migrate + run + licence + egress + support over chosen horizon (typically 3–5 yrs)
- Technical SLIs/SLOs: availability %, latency p50/p95/p99, error rate, throughput
- Efficiency metrics: utilisation %, cost per request/user, deployment frequency, lead time (DORA), MTTR
- Baseline before change — improvement claims need a pre-migration baseline (latency, cost, uptime)
- Measure post-launch against baseline at agreed review points; kill/iterate criteria set upfront
- **Trap:** vanity metric (raw CPU, VM count) ≠ KPI — tie metrics to business outcome

### Security & Compliance (Design Inputs)

- Shared responsibility: Google secures infrastructure; customer secures IAM, config, data, network rules
- Compliance drives architecture: data residency → region pinning; PCI → scope isolation/tokenisation; HIPAA → BAA-covered services + audit
- Least privilege IAM from design — no primitive Editor/Owner for workloads; service accounts per workload
- Encryption: Google-managed default; CMEK when customer must control keys/rotation/revocation; client-side/CSEK rarely required
- VPC Service Controls: data-exfiltration guardrail for supported services — perimeter, not a firewall substitute
- Auditability by design: org policies (preventive) + audit logs/alerts (detective) — Section 1 sets requirements, Section 2 enforces
- Data classification → controls: public / internal / confidential / restricted each gets encryption, access, retention rules
- **Trap:** compliance requirement is a hard constraint — beats cost/performance preference every time

### Observability

- Three signals: metrics (monitoring), logs, traces — design instrumentation before launch, not after first incident
- Cloud Operations: Cloud Monitoring (metrics, uptime checks, SLOs, alerting), Cloud Logging, Cloud Trace/Profiler
- SLI → SLO → error budget: budget exhausted = freeze feature deploys, fix reliability
- Alert on symptoms (user-facing SLO burn), page on actionable; ticket on non-urgent — avoid alert fatigue
- Dashboards per service owner; central logging sink to BigQuery/Cloud Storage for retention + analysis
- Cost-aware logging: sampled traces, log exclusions, retention tiers — observability itself is a bill line
- **Trap:** monitoring CPU ≠ observability — exam cue "detect user impact / burn rate" → SLO-based alerting

## 1.2 Design for Technical Requirements

### Google Cloud Well-Architected Framework (WAF)

- 6 pillars — know each pillar's one-line mission cold:

| Pillar | Core question |
|---|---|
| Operational excellence | Run it well? Automate ops, IaC, incident process, continuous improvement |
| Security, privacy & compliance | Protect it? Zero trust, defence in depth, least privilege, encryption, compliance |
| Reliability | Survive failure? SLO-based targets, redundancy, horizontal scale, graceful degradation, test recovery |
| Cost optimisation | Spend wisely? Match spend to value, optimise resources continuously |
| Performance optimisation | Fast enough? Right-size, elasticity, place resources near users, measure |
| Sustainability | Green? Low-carbon regions, efficient utilisation, optimise AI/storage energy |

- Cross-pillar perspectives: AI/ML lens, Financial Services lens — same pillars, domain-specific guidance
- Cross-cutting principles: design for change · document architecture · simplify + prefer fully managed · decouple components · stateless design
- Deployment archetypes: zonal → regional → multi-regional → global · hybrid · multi-cloud — pick cheapest archetype meeting SLO
- WAF is guidance for trade-off conversations, not a product — exam cues map pillar → recommendation
- **Trap:** "most reliable" option that ignores cost pillar loses when stem states budget constraint — balance pillars per requirements

### High Availability & Fail-over Design

- HA = survive component/zone failure without downtime; DR = recover from region/site disaster (1.2 Backup)
- Stateless tier behind LB + managed multi-zone data tier = baseline HA pattern
- Managed Instance Group (MIG): autohealing, rolling updates, multi-zone distribution
- Health checks drive traffic removal — unhealthy ≠ user-visible outage if pool has spare capacity
- Spread: >=2 zones per region for regional HA; anti-affinity/placement only where needed
- Failover types: automatic (managed DB failover, LB traffic shift) > manual runbook (slower, error-prone)
- Active-passive: standby ready, traffic switches on failure · Active-active: both serve, no switch needed
- **Trap:** multi-zone in one region does NOT survive regional outage — region-level DR needs second region

### Flexibility of Cloud Resources

- Decouple app from infra: containers/IaC (Terraform) → portable across projects/regions/clouds
- Right abstraction level: VM (full OS control) > containers (GKE/Cloud Run) > PaaS/serverless (least ops, most opinionated)
- Avoid cloud-lock-in only where portability is a stated requirement — otherwise managed service wins on ops cost
- Open standards reduce lock-in: Kubernetes, PostgreSQL-compatible (AlloyDB/Cloud SQL), standard SQL, OCI containers
- Multi-cloud/hybrid flexibility = common IaC + container platform + identity federation, not lowest-common-denominator design

### Scalability to Meet Growth

- **Horizontal scale-out:** add instances — preferred: stateless tier, partitioned data (Spanner/Bigtable), LB pools
- **Vertical scale-up:** bigger instance — simple, has ceiling, downtime or resize cost; use for monolith/DB stopgap
- Autoscaling signals: request rate, CPU, queue depth, custom metrics — scale on saturation signal, not calendar
- Partition/shard before single-node DB becomes bottleneck: Bigtable/Spanner scale horizontally by design
- Load-aware design: backpressure, queues between tiers, CDN/cache offload, read replicas for read-heavy OLTP
- Capacity headroom: autoscaler reaction time vs spike speed — pre-warm/min-replicas for predictable peaks
- **Trap:** "bigger VM" answer to growth usually loses to "stateless + autoscaled pool + horizontally scalable DB"

### Performance & Latency

- Latency budget: network distance dominates — place region near users/data; no tuning beats geography
- CDN at edge for static/cacheable content; cache tiers (Memorystore) before DB
- Regional services (Cloud SQL) vs global (Spanner, global LB anycast) — global LB routes users to nearest healthy region
- Connection pooling + fewer chatty round-trips; batching/async for non-interactive paths
- Provisioned IOPS/throughput disks (Hyperdisk) only where measured I/O-bound — else balanced disks
- Measure p95/p99, not averages — averages hide tail pain users actually feel
- Performance testing before launch: load test to forecast peak + headroom, not production guesswork

### Gemini Cloud Assist

- AI assistant embedded in Google Cloud console/operations — natural-language help for operators/architects
- Uses: explain resources/configs, troubleshoot incidents, cost optimisation recommendations, design guidance, IaC help
- Audience: cloud operators/developers — improves ops productivity, does NOT serve end-users of customer's app
- **Trap:** Cloud Assist (Ops copilot) ≠ Gemini models in Vertex AI (app feature) ≠ Agent Builder (build agents) — classic exam confusion trio

### Backup & Recovery

- **RPO:** max data loss tolerated — recovery point objective (how recent)
- **RTO:** max downtime tolerated — recovery time objective (how fast back)
- Lower RPO/RTO = more replication, more cost — RPO/RTO come from business, not IT preference
- Backup types: scheduled snapshots/backups (periodic), continuous replication/CDC (near-zero RPO), PITR (point-in-time restore)

| DR strategy | RPO/RTO | Cost | Pattern |
|---|---|---|---|
| Backup & restore | Hours–days | Lowest | Restore backups into DR region on disaster |
| Pilot light | Cold standby, deploy on failover | Low | Minimal core always-on, scale up at DR |
| Warm standby | Minutes–hours | Medium | Scaled-down live copy + replicated data |
| Hot standby / active-passive | Minutes | High | Fully running replica, traffic switch |
| Active-active | Near-zero both | Highest | Both regions serve traffic continuously |

- Exam cue mapping: "cheap, hours acceptable" → backup/restore or pilot light · "near-zero loss" → synchronous replication + active-active/hot
- Managed backup: Backup and DR Service (GCE, Cloud SQL, AlloyDB, VMware/GKE); Cloud SQL automated backups + PITR + cross-region replicas
- Spanner: synchronous multi-region replication = near-zero RPO by design
- Test restores — backup success ≠ restore success; test failover regularly, measure actual RTO/RPO
- Immutable/air-gapped copies defend against ransomware — backups on same account/region = shared fate risk
- **Trap:** snapshots alone in same region ≠ DR — region loss takes snapshots with it unless copied cross-region

## 1.3 Network, Storage & Compute Resources

### Hybrid / Multi-cloud Integration

- Connectivity ladder: public internet (TLS) < VPN (encrypted, fast to set up) < Interconnect (private, high bandwidth/SLA)
- Identity federation across clouds/on-prem: Workload Identity Federation, SAML/OIDC IdP — one identity model, no synced passwords
- Anthos/GKE fleet: manage clusters across on-prem/other clouds from one control plane (Fleet/Config Management)
- Data residency per jurisdiction can force per-country deployment — residency is architecture driver, not afterthought
- Egress/bandwidth cost between clouds is recurring — co-locate chatty workloads, replicate async otherwise

### Cloud-Native Networking

- **VPC:** global container; subnets are regional; firewall rules are VPC-level, stateful, implied deny ingress
- Routing: system routes + custom static; Cloud Router for BGP dynamic routes with VPN/Interconnect
- **Shared VPC:** host project owns network; service projects attach subnets — central sec/network/IAM control, projects share it
- **VPC peering:** private VPC↔VPC connectivity (same/cross project/org/cloud), non-transitive, no overlapping IP ranges
- **Network Connectivity Center (NCC):** hub-and-spoke, transitive routing between VPCs/on-prem via hub — scale beyond peering mesh
- **Private Service Connect (PSC):** privately access Google managed services (producer) via endpoint IP in YOUR VPC — no peering, works cross-project/on-prem consumers
- Private Google Access: private access to Google APIs from VPC without public IP — often confused with PSC; PGA ≠ PSC

| Connectivity | Reach | Transitive? | Use when |
|---|---|---|---|
| Shared VPC | Projects share one VPC | N/A (same VPC) | Org centralises networking/security, many service projects |
| VPC peering | VPC ↔ VPC direct | No | Few VPCs, simple private app↔app connectivity |
| NCC hub | Many spokes via hub | Yes (via hub) | Hub-spoke at scale, on-prem + many VPCs |
| PSC | Consumer VPC → producer service | N/A | Private access to managed service (e.g. SQL, GKE API) without peering/public IP |

- Firewall layers: VPC firewall (L3/L4 allow/deny), Cloud Firewall policy (org-level, hierarchical), Cloud Armor (L7 WAF/DDoS at LB edge), VPC SC (data perimeter)
- Load balancers — proxy L7 vs passthrough L4; external (internet-facing) vs internal (private VPC):

| LB type | Layer / traffic | Scope | Pick when |
|---|---|---|---|
| External Application LB | L7 HTTP/S, proxy | Global | Public web/API, multi-region, CDN + Cloud Armor, path/host routing |
| Internal Application LB | L7 HTTP/S, proxy | Regional | Private HTTP services inside VPC, microservices ingress |
| External Passthrough Network LB | L4 TCP/UDP | Regional/global | Non-HTTP, preserve client IP, low latency |
| Internal Passthrough Network LB | L4 TCP/UDP | Regional | Private TCP/UDP, clustering, gaming/telemetry |
| Proxy Network LB | L4 TCP/UDP terminated | Regional/global | TLS termination for non-HTTP L4 |

- Global external App LB: anycast entry, routes to nearest healthy region — multi-region active from user side
- Health checks + session affinity only when app truly requires stickiness (prefer stateless + shared session store)
- Container networking (GKE): VPC-native clusters, alias IP ranges per pod/service CIDR, Network Policies (L3/L4 pod rules), Gateway API/GKE Gateway for L7 routing
- Cloud NAT: outbound internet from private VMs without public IPs
- DNS: Cloud DNS private zones scoped to VPC — name resolution is part of network design, plan zones early

| Hybrid link | Bandwidth/SLA profile | Pick when |
|---|---|---|
| HA VPN | Encrypted IPsec over internet, fast setup, ~99.99% SLA (redundant tunnels), throughput-limited | Quick/secure hybrid, moderate bandwidth, DR/backup link |
| Dedicated Interconnect | Private physical link at colo facility, high bandwidth, higher SLA | Sustained high throughput, predictable latency, prod hybrid |
| Partner Interconnect | Via service provider, smaller increments, no Google colo visit | No colo presence, lower bandwidth increments |

- **Trap:** VPN = encrypted but internet-path (variable latency); Interconnect = private path, still encrypt if required — "private" ≠ "encrypted"

### Google ML/AI Solutions

| Offering | What it is | Pick when |
|---|---|---|
| Gemini models | Frontier multimodal LLMs (reasoning, code, text/image/audio/video) | Build GenAI features via API without training |
| Vertex AI (Agent Platform) | ML platform: train, tune, deploy, govern models; Model Garden access | Custom ML training, enterprise MLOps, governed deployment |
| Model Garden | Catalog of 200+ foundation + partner models in Vertex AI | Need model choice (Gemini, third-party) in one place, fine-tune/deploy |
| Agent Builder (Gemini Enterprise Agent Platform) | Low-code platform to build/deploy enterprise agents with grounding/RAG on company data | Chatbots/agents over enterprise data, fast, governed |
| AI Hypercomputer | Infra for training/serving large models at scale: TPUs/GPUs, high-speed interconnect, optimised storage/networking | Frontier-scale training (thousands of accelerators) |

- API-first path (Gemini API/Vertex access): fastest GenAI adoption; custom training only if data/model differentiator demands it
- RAG pattern: ground LLM on enterprise data (Vertex AI Search / Vector Search / AlloyDB vectors) — reduces hallucination, keeps data current
- Data + infra for AI: Cloud Storage + Managed Lustre/FUSE for training throughput; GPUs/TPUs on GCE/GKE (accelerator-optimised families)
- Governance: Model Armor/agent identity/gateway controls, data residency for prompts/data, VPC-SC — AI design still obeys 1.1 security inputs
- **Trap:** "train our own foundation model" is almost never exam answer — use Gemini/foundational model unless stem demands custom training

### Choosing Data Processing Solutions

| Service | Model | Pick when |
|---|---|---|
| Dataflow | Serverless Apache Beam, unified batch + streaming | Continuous/large parallel transforms, auto-scaling pipelines, exactly-once needs |
| Dataproc | Managed Spark/Hadoop clusters | Existing Spark/Hadoop code, cluster control, notebooks, ML prep at scale |
| Dataform | SQL transformations inside BigQuery (ELT) | Warehouse-native transforms, dbt-like SQL workflow, no custom code |
| Cloud Data Fusion | GUI-managed ETL/ELT pipelines | Low-code integration, many sources/sinks, non-engineer builders |
| BigQuery | Serverless OLAP warehouse/query engine | Analytics/BI on large data — query, not general ETL engine |
| Pub/Sub | Ingestion/messaging backbone | Decoupled ingestion feeding Dataflow/BigQuery — not a processor itself |

- Batch vs streaming: latency need + data arrival pattern decide — streaming for seconds-fresh, batch for hourly/daily aggregates (cheaper, simpler)
- ELT (load raw → transform in warehouse with Dataform/SQL) vs ETL (transform en route → load clean) — warehouse-centric estates favour ELT
- Exam cue "existing Spark jobs/Hadoop code" → Dataproc · "serverless streaming+batch unified" → Dataflow · "SQL-only in BigQuery" → Dataform
- **Trap:** BigQuery chosen for OLTP/app serving loses — it's OLAP; Dataflow chosen for simple scheduled SQL loses on over-engineering

### Choosing Storage — File / Object / Block / Database

- First classify data: file (NFS hierarchy) vs object (flat, API access) vs block (disk) vs structured (DB) — then product

| Need | Service | Key traits / pick when |
|---|---|---|
| Object, global scale | Cloud Storage | Auto-scaling, durable, classes: Standard→Nearline→Coldline→Archive (+Rapid); buckets regional/multi/dual-region; lifecycle policies |
| Block, persistent premium | Hyperdisk | Google's recommended persistent block; independent perf/capacity scaling; Balanced/Extreme/Throughput/ML/HA variants |
| Block, general/legacy VM | Persistent Disk | pd-balanced (default), pd-ssd/extreme (IOPS), pd-standard (cheap sequential); regional PD for multi-zone HA |
| Block, ephemeral fastest | Local SSD | Scratch/cache only — data LOST when VM stops/deletes; never primary data store |
| File, NFS POSIX | Filestore | Managed NFS for GCE/GKE; zonal or regional tiers |
| File, NFS/SMB + enterprise | NetApp Volumes | NFS/SMB/block, Windows/EDA, regional/zonal, replication |
| File, parallel HPC/AI | Managed Lustre | Low-latency parallel filesystem for AI training/HPC bursts |
| Cache / in-memory | Memorystore (Redis/Memcached) | Sub-ms cache, session store, leaderboards — complements DB, not replaces it |

- Cloud Storage classes: Standard (frequent) · Nearline (30-day, backup/DR) · Coldline (90-day, archive) · Archive (365-day, deep archive) — lifecycle-automate transitions
- **Trap:** Local SSD for durable data loses — ephemeral; Filestore for object/backup loses — it's shared POSIX file, not archive
- Encryption options everywhere: Google-managed default, CMEK (customer-managed keys), CSEK (customer-supplied encryption keys) on Cloud Storage where required

| Database | Type / strengths | Pick when |
|---|---|---|
| Cloud SQL | Managed relational MySQL/PostgreSQL/SQL Server | Easiest lift-and-shift RDBMS, moderate scale, vertical scaling acceptable |
| AlloyDB for PostgreSQL | PostgreSQL-compatible, high-performance OLTP/HTAP | Demanding Postgres scale/perf beyond Cloud SQL; HTAP mixed load |
| Cloud Spanner | Global relational, strong consistency, horizontal scale, SQL + schemas + ACID | Global prod apps needing strong consistency + unbounded scale, multi-region |
| Bigtable | Wide-column/NoSQL, very high throughput, low latency | Time-series, IoT, ad-tech, millions ops/sec, key-value at massive scale |
| Firestore | Document, realtime sync, offline mobile | Mobile/web realtime apps, document model, offline-first clients |
| BigQuery | Serverless columnar OLAP warehouse | BI/analytics, huge aggregations — never OLTP serving |
| Memorystore | In-memory Redis/Memcached cache | Cache/session layer in front of DB |

- Consistency/scale trade: single-region strong (Cloud SQL primary) → global strong + scale (Spanner) → massive throughput per-key (Bigtable) → flexible docs (Firestore)
- OLTP (Cloud SQL/AlloyDB/Spanner/Bigtable/Firestore) vs OLAP (BigQuery) — single most-tested database split
- **Trap:** BigQuery for transactional writes / Spanner for analytics scans / Firestore where relational integrity + complex joins required — all wrong-fit

### Mapping Compute Needs to Platform Products

| Platform | Control / ops | Pick when |
|---|---|---|
| Compute Engine (GCE) | Full VM/OS control, you patch/manage | Lift-shift VMs, custom OS, licensed software, special hardware, DB on VM |
| GKE Standard (Google Kubernetes Engine) | Full Kubernetes control, you manage nodes | Existing K8s, custom node/addon control, complex microservices platform |
| GKE Autopilot | Managed nodes/control plane, K8s semantics | Kubernetes without node ops; secure-by-default, cost-optimised |
| Cloud Run | Containers, fully managed, request-driven autoscale (incl. to zero), scale-to-zero economics | HTTP services/APIs/containers without cluster ops; spiky/variable traffic |
| Cloud Run functions | Event/function snippets, fully managed (ex-Cloud Functions gen2) | Single-purpose event handlers, glue code, Cloud Storage/Pub-Sub triggers |
| App Engine | Managed PaaS runtimes (Standard/Flex) | Legacy PaaS apps; prefer Cloud Run for new containerised services |
| Cloud Batch / Dataproc (compute-adjacent) | Managed batch/HPC or Spark jobs | Large batch/HPC jobs, checkpoint-heavy workloads (see processing table) |

- Decision ladder exam loves: event snippet → Cloud Run functions · containerised HTTP service, no K8s need → Cloud Run · portable multi-service K8s → GKE · raw VM/legacy → GCE
- GKE vs Cloud Run: GKE = control/flexibility (custom networking, sidecars, StatefulSets); Cloud Run = simplicity/elasticity (no cluster, sub-second starts)
- **Trap:** GKE for one simple web service = over-engineered ops; Cloud Run functions for long-running stateful service = wrong abstraction

### Choosing Compute Resources (VM level)

- **General-purpose (E2/N2/Tau T2D etc.):** balanced vCPU/memory — default web/app tiers
- **Compute-optimised (C2/C3/C4):** CPU-bound — HPC, rendering, transcoding, databases analytics
- **Memory-optimised (M/HC high-memory):** large RAM per core — in-memory DBs, SAP, analytics
- **Accelerator-optimised / specialised workload (A2/A3/A4 GPU, TPU VMs, AI Hypercomputer nodes):** ML training/inference, graphics
- **Custom machine types:** exact vCPU:memory ratio off-catalog — avoids over-provisioning when standard ratio wastes resource = cost trap fix
- **Spot VMs:** deepest discount, interruptible (preempted with short notice) — batch, fault-tolerant, restartable, checkpointed jobs only
- **Committed Use Discounts (CUD):** 1-yr/3-yr commitment discount for steady usage — predictable baseload; combine CUD baseline + Spot/on-demand burst
- **Trap:** Spot for prod web tier / customer-facing DB loses — interruption is feature, priced in; CUD for spiky-unused capacity loses — commitment wasted

## 1.4 Creating a Migration Plan

### Plan Artefacts — Documents & Diagrams

- Current-state architecture diagram + inventory (apps, servers, DBs, dependencies, licences)
- Target-state architecture diagram (landing zone: org/folders/projects, network, IAM, security, logging)
- Migration plan doc: scope, waves, sequence, timeline, owners/RACI, risks, rollback per wave
- Dependency map/diagram — drives wave grouping and sequencing (never migrate in isolation blind)
- Test plan: functional, performance, security, UAT, cutover rehearsal — evidence required before prod cutover
- Architecture Decision Records + runbooks — why chosen, how to operate/recover

### Assessing & Migrating Systems and Data

- **Migration Center:** unified assess/plan platform — discovery, dependency analysis, sizing, TCO/cost estimates, target recommendations, wave grouping
- Discovery sources: agent-based continuous discovery, CLI/offline inventory, imports (spreadsheets, RVTools, other-cloud inventory)
- Assessment outputs: technical fit, utilisation/performance baseline, dependency graph, right-sizing + cost estimate per target service
- Execution tools (separate from planning): Migrate to Virtual Machines (VM rehost), Database Migration Service (DB), Storage Transfer Service (objects), Datastream (CDC), Transfer Appliance (offline bulk)
- Migration journey phases: Assess → Plan foundation → Deploy/migrate → Optimise (Google adoption path)
- Foundation first: landing zone (IAM, org, network, security, logging/billing) before any workload wave
- Pilot wave: one low-risk workload end-to-end — validates network, IAM, runbooks, tooling before scale-out
- Cutover pattern: replicate/sync → test in target → cutover window → validate → decommission source (keep rollback until validated)

### Methodologies, Testing, Network & Dependency Planning

- Sequence by dependency: migrate foundations + shared services first; group tightly-coupled apps in same wave
- Network planning early: IP addressing (avoid overlaps with on-prem/peering), subnet/VPC design, hybrid link procurement lead time (Interconnect installs take weeks — order first)
- Workload testing: replicate prod-like load in target, verify latency/throughput meets NFRs before cutover commitment
- Rehearse cutover + rollback — timed rehearsal exposes DNS, cert, firewall, data-sync surprises
- Parallel run where risk high: both environments live, compare outputs, then switch
- Hypercare after cutover: heightened monitoring, issue triage, then hand to steady-state ops

### Licences & Financial Impact

- Licence audit before move: OS (Windows/SQL Server licence-included vs BYOL rules), Oracle restrictions, per-core counting in cloud — licence terms can veto target
- Unsupported-on-cloud software → retain, replatform to supported equivalent, or SaaS replacement — licence decides Rs
- Financial model: migration cost + dual-running + egress + training/change + licence deltas vs run-cost savings — TCO/ROI per wave, not just estate total
- Exit costs of source data centre: contract penalties, stranded assets — timing waves to contract dates saves real money
- **Trap:** technically perfect target that violates licence terms (e.g. Oracle on unsupported cloud) loses — check licence before architecture

## 1.5 Envisioning Future Solution Improvements

- Design for change (WAF principle): loosely coupled, stateless, IaC — future swaps stay cheap
- Evolution triggers to re-plan against: user/region growth, new regulations, AI capabilities, vendor service launches, utilisation/cost trends
- Cloud-first default for new workloads: managed/serverless unless constraint proves otherwise — don't lift legacy constraints into cloud
- Modernisation roadmap post-migration: rehost → replatform → refactor/SaaS incrementally as ROI proves — migration is journey, not event
- Re-evaluate periodically: right-sizing/Recommender, new machine families/storage classes, CUD renewals, sustainability (low-carbon regions)
- Feedback loop: SLOs/FinOps/product KPIs (1.1) reviewed on cadence — improvements proposed from measured pain, not fashion
- Avoid over-engineering for hypothetical futures: MVP first, scale/HA added when metrics/requirements demand (WAF simplicity)
- **Trap:** future-proofing by choosing exotic/portable-everywhere stack loses when present needs favour managed native services

## Rapid Cross-Checks (60-second scan before answering)

- Hard constraint check: residency/compliance? licence? RPO/RTO? deadline? budget? — eliminate violators first
- Managed-first check: does stem penalise ops burden? → managed/serverless wins
- Scale check: growth spiky/global? → horizontal/stateless/global service, not bigger single VM
- Data check: OLTP vs OLAP? structured vs file vs object? durability vs ephemeral? — classify before product
- Network check: private-to-Google-service? → PSC · share one VPC across projects? → Shared VPC · transitive hub? → NCC
- AI check: operator copilot? → Cloud Assist · app GenAI feature? → Gemini/Vertex · agents over enterprise data? → Agent Builder · giant training? → AI Hypercomputer/GPU-TPU
- **Trap:** any option solving un-stated problem (multi-cloud, custom ML, global active-active) at high cost usually loses to simplest fit

## Sources

- Exam guide: [Google Cloud Professional Cloud Architect](https://cloud.google.com/learn/certification/guides/professional-cloud-architect)
- [Well-Architected Framework](https://docs.cloud.google.com/architecture/framework)
- [Migrate to Google Cloud: Getting started](https://cloud.google.com/architecture/migration-to-gcp-getting-started)
- [Storage advisor](https://docs.cloud.google.com/architecture/storage-advisor)
- [Choose compute options](https://docs.cloud.google.com/docs/compute-area/choose-compute-options)
- [Choosing a load balancer](https://cloud.google.com/load-balancing/docs/choosing-load-balancer)
- [Choosing a Network Connectivity product](https://docs.cloud.google.com/network-connectivity/docs/how-to/choose-product)
- [Data transfer options](https://docs.cloud.google.com/storage-transfer/docs/transfer-options)
- [Gemini Cloud Assist overview](https://docs.cloud.google.com/cloud-assist/overview)
- [Database options explained](https://cloud.google.com/blog/topics/developers-practitioners/your-google-cloud-database-options-explained)
