# GCP Professional Cloud Architect — Section 2: Managing & Provisioning a Solution Infrastructure (~18%)

- 🎯 2.1 Networking · 2.2 Storage · 2.3 Compute · 2.4 Vertex AI pipelines + Hypercomputer · 2.5 Prebuilt AI APIs / Model Garden

---

## 2.1 Configuring network topologies

### VPC fundamentals
- VPC = global; subnets = regional; zones sit inside regions
- Custom subnet mode > auto mode — predictable ranges, production default
- Secondary ranges on subnet → GKE pods/services (alias IPs), proxy-only subnet for internal LB / PSC backends
- Routes: priority 0–65535, lower = wins; system routes + static + dynamic (BGP)
- VPC Flow Logs: sampled 5-tuple network telemetry → troubleshoot, audit, cost
- Packet Mirroring: copy traffic to NVA/security appliance — not routing
- No VM external IP → no direct internet/Google APIs by default

### Connect VPCs / on-prem / other clouds — chooser

| Pattern | Use when | Key trait / trap |
|---|---|---|
| Shared VPC | Central network team owns networking, many service projects consume | Host project owns VPC/subnets; service projects attach; org policy + subnet IAM |
| VPC Network Peering | 2 VPCs, direct private traffic, no overlapping ranges | **Non-transitive** — A↔B, B↔C ≠ A↔C; subnet routes auto, custom routes need export/import |
| Network Connectivity Center (NCC) | Many VPCs/sites, need transitive hub-and-spoke | Hub + spokes (VPN, Interconnect, router appliance, PSC endpoint, VPC); transitive via hub |
| Private Service Connect (PSC) | Consume/publish a service privately, overlapping IPs, no peering | Producer ILB service attachment + consumer forwarding-rule endpoint (internal IP); accept/reject per connection |
| PSC for Google APIs | Private `googleapis.com` access, deny public ingress | Endpoint/backends in your VPC → Google APIs; supports all APIs (endpoint mode) |
| Private Google Access | VM w/o external IP → Google APIs via default internet gateway | Domains: `googleapis.com`, `restricted.googleapis.com`, `private.googleapis.com` |
| Private services access | Managed VPC-hosted service (e.g. Cloud SQL private IP) | Via peering to producer VPC (Service Networking); reserved peer range needed |
| Cloud Router | Dynamic BGP routing + Cloud NAT gateway control | Required peer for VPN/Interconnect dynamic routes |

- 🔁 GCP→GCP multi-project: Shared VPC (central) or NCC hub (transitive, many spokes) — peering alone does not scale transitively
- 🌐 Multi-cloud: each cloud its own VPC; join via NCC spokes, Cross-Cloud Interconnect, or VPN mesh

### Hybrid: on-prem ↔ Google Cloud

| Option | Mechanism | Bandwidth / trait | Choose when |
|---|---|---|---|
| HA Cloud VPN | IPsec tunnels over public internet, ≥2 tunnels/interfaces, BGP via Cloud Router | Low $/Mbps; ~1.25 Gbps per tunnel; 99.99% SLA (redundant config) | Quick/low bandwidth, dev, migration start |
| Dedicated Interconnect | Physical private link at colo to Google PoP, VLAN attachments | 10/100 Gbps links, 50 Mbps–50 Gbps VLANs; no internet transit; end-to-end SLA topologies | High predictable throughput, low latency, prod |
| Partner Interconnect | Via supported provider network, VLAN attachment | 50 Mbps–50 Gbps; no own colo hardware | No colo PoP access, lower bandwidth, faster than Dedicated build |
| Cross-Cloud Interconnect | Google-provisioned physical link Google ↔ AWS/Azure/OCI/Alibaba | Buy pair (primary + redundant) per other-cloud provider | Direct private GCP↔other-cloud, no internet |
| HA VPN over Interconnect | IPsec encryption **on top of** Interconnect VLAN | Encrypted + private (never traverses internet on Google side) | Compliance needs encryption + private path |
| Direct / Carrier Peering, Verified Peering Provider | Edge peering to Google public services (Workspace/APIs) | Only public-IP services; **no** private-IP VPC access, no routes into VPC | Only need Workspace/public Google APIs |

- ⚠️ Interconnect/VPN path is private on Google side — traffic still needs VPC firewall rules + Cloud Router BGP
- ⚠️ Classic VPN = legacy; use HA VPN
- ⚠️ Cross-Site Interconnect = Layer-2 site-to-site (VPC cannot see traffic) — not a VPC extension

### Private access & outbound internet

- Cloud NAT: outbound-only SNAT for VMs w/o external IP; per-region Cloud Router; static IPs for partner allowlists; NAT logging
- Cloud NAT ≠ inbound access, ≠ load balancer, ≠ firewall
- Serverless → VPC: Direct VPC egress (preferred, Cloud Run / Functions) vs Serverless VPC Access connector (legacy, needs subnet, extra hop)
- On-prem → Google APIs privately: Private Google Access for on-prem (via VPN/Interconnect + PGA domains) or PSC endpoints
- Default egress to internet from private VMs = denied unless NAT/proxy — exam trap

### Security protection

- VPC firewall (stateful, distributed): priority-ordered, allow/deny ingress+egress, target = tags / service accounts / all
- Service-account targeting > tags for strict control (tags are forgeable by instance admin)
- Implied rules (undeletable, lowest): deny all ingress, allow all egress
- Hierarchical firewall policies: attach at org/folder/network, evaluated before VPC rules — org-wide guardrails
- Cloud Armor: L7 WAF/DDoS on backend service (global ext. App LB / proxy NLB) — allow/deny IPs, geo, rate rules, preview mode, adaptive protection
- Cloud Armor ≠ VPC firewall (L7 HTTP policy) ≠ VPC Service Controls (data exfiltration perimeter)
- Identity-Aware Proxy (IAP): authenticate users/devices at LB — preferred over source-IP auth with proxy LBs
- Egress controls: org policy `restrict egress via PSC` / direct VPC egress policies, deny-all egress firewall + explicit allows
- NVA insertion: route via Panorama/appliance (ILB next-hop or routed path) when deep inspection/custom routing needed

### Load balancing — chooser

| LB | Layer / traffic | Scope | Terminates client conn? | Choose when |
|---|---|---|---|---|
| Global external Application LB | L7 HTTP(S), Envoy/GFE | Global, single anycast IP, Premium tier only | Yes (TLS termination at edge) | Internet-facing web/API, URL routing, multi-region backends, CDN, Cloud Armor |
| Regional external Application LB | L7 HTTP(S) | One region | Yes | Data-residency: TLS must terminate in-region; single-region app |
| Internal Application LB (regional / cross-region) | L7 HTTP(S), private IP | Regional or multi-region | Yes | Private microservices/API gateway inside VPC/peered/on-prem |
| Proxy Network LB (TCP/SSL proxy) | L4→TCP, optional SSL offload | Global or regional | Yes — new conn to backend | Non-HTTP TCP needing SSL offload, global anycast TCP |
| Passthrough Network LB | L4 TCP/UDP (+ESP/GRE/ICMP) | **Regional only** | **No** — direct server return, preserves src IP/ports | UDP, gaming/VoIP, need real client IP, low overhead |
| Internal passthrough NLB | L4 TCP/UDP | Regional | No | Private TCP/UDP, HAProxy-style, preserve source IP |

- Backends: managed/unmanaged MIG, NEG (zonal / serverless / hybrid / internet), GCS bucket (App LB only)
- Global LB routes user → closest healthy backend; regional LB failover = DNS/global LB in front
- Network tiers: Premium = Google backbone, entry near user (default, global LBs only Premium); Standard = entry near region via ISP, cheaper, higher latency
- Health checks drive backend removal; connection draining on scale-in/update
- ⚠️ Proxy LB does not preserve client IP by default (X-Forwarded-For at L7) — passthrough does
- ⚠️ Classic LB / target-pool NLB = legacy — new designs use backend-service LBs

---

## 2.2 Configuring individual storage systems

### Storage chooser

| Need | Service | Type | Key trait |
|---|---|---|---|
| Unstructured blobs, lake, media, backup, archive | Cloud Storage (GCS) | Object | Flat buckets, REST API, auto-scales, global access |
| Boot / DB disk attached to VM | Persistent Disk / Hyperdisk | Block | Persistent, zonal (or regional), snapshots |
| Fastest scratch/cache, data can be lost | Local SSD | Block, ephemeral | Physically attached; lost on VM stop/delete; not shareable |
| Shared POSIX files, many VMs same files | Filestore (NFS) | File | Managed NFS, GKE/CE mount |
| Enterprise NFS/SMB, Windows, lift-and-shift NAS | NetApp Volumes | File/block | NFS + SMB + block protocols |
| Parallel HPC/AI file IO | Managed Lustre | Parallel file | Low-latency striped FS for thousands of clients |
| In-memory cache/session | Memorystore (Redis/Valkey) | Cache | Sub-ms latency; not durable source of truth |

### Cloud Storage (GCS)

- Location types: multi-region, dual-region, region, zone (Rapid buckets only) — pick for residency + latency + cost
- Object max 5 TiB (composite uploads); bucket size effectively unlimited (Standard classes)
- Consistency: strong read-after-write for new/updated objects

| Class | Min storage duration | Retrieval fee | Access pattern |
|---|---|---|---|
| Standard | None | None | Hot / frequent, short-lived |
| Nearline | 30 days | Yes | ~Monthly (backup, long-tail media) |
| Coldline | 90 days | Yes | ~Quarterly |
| Archive | 365 days | Yes, higher | <Yearly (DR, compliance, legal hold) |
| Rapid (zonal bucket) | None | None | Ultra-low latency, co-located with compute (AI/analytics) |
| Autoclass | — | Cold transitions may incur retrieval | Auto hot→cold by access; new objects start Standard |

- ⚠️ Early-delete fee if deleted/moved before min duration (Nearline/Coldline/Archive)
- ⚠️ All classes online — Archive retrieval in ms/min, not hours (unlike Glacier-style) — but retrieval fees apply
- Lifecycle rules (one action each): `Delete`, `SetStorageClass`, `AbortIncompleteMultipartUpload` — conditions: age, daysSinceCustomTime, isLive, storageClass, numNewerVersions
- Bucket retention policy (+ Bucket Lock): blocks delete/overwrite until period ends — **lock is irreversible**
- Object holds / retention lock: legal/compliance per-object hold
- Object versioning: keep prior generations; soft delete: recover deleted objects/buckets within soft-delete window (default 7 days)
- Encryption: Google-managed default · CMEK (your KMS key, revoke = crypto-shred) · CSEK (you supply key per request)
- Access: Uniform bucket-level access (IAM only, preferred) > ACLs; public access prevention; signed URLs for time-limited private sharing; VPC-SC perimeter; bucket IP filtering
- Hierarchical namespace buckets: real folders, fast rename/move/delete of prefixes
- GCS FUSE: mount bucket as filesystem — convenience/compat, not POSIX-perfect; latency ≠ real FS

### Block storage

| Disk | Type | Choose when |
|---|---|---|
| pd-standard | HDD | Cheap bulk, sequential, boot for non-perf VMs |
| pd-balanced | SSD | General-purpose balanced cost/perf (default workhorse) |
| pd-ssd | SSD | High IOPS general workloads |
| pd-extreme | SSD, provisioned IOPS | Max IOPS DB; IOPS tied to size — legacy choice |
| Hyperdisk Balanced | Network SSD | Default modern block; perf scales w/ + independent of size |
| Hyperdisk Extreme | Network SSD | Highest IOPS/throughput DB |
| Hyperdisk Throughput | HDD-optimized | Sequential streaming, analytics scan, cold data disk |
| Hyperdisk ML | Read-only shared | Same dataset at high throughput to many reading VMs (training) |
| Hyperdisk Balanced HA | Multi-zone (2 zones, 1 region) | Multi-writer / survives zone loss, same-region |
| Local SSD / Titanium SSD | NVMe attached | Scratch, cache, flash-optimized DB temp data |

- Persistent Disk: perf scales with disk size + vCPU; detach/move between VMs; share read-only/w context limits
- Hyperdisk: provision IOPS/MB/s independent of capacity; required by latest machine families
- Regional PD / Hyperdisk HA: sync-replicated across zones in a region — zonal disk ≠ zone-failure safe
- Async replication: cross-region (PD) for DR copy — lag tolerated, not sync
- Snapshots: incremental, forever-forward, schedule + manual; images = bootable goldens; clone = new disk from disk/snapshot
- ⚠️ Local SSD data lost when VM stops/deletes — never sole copy of durable data

### File storage

- Filestore tiers: Basic (HDD/SSD), High Scale SSD, Enterprise (regional, snapshots/replication) — perf generally scales with capacity unless custom-performance
- Filestore use: lift-and-shift NAS, shared config/tools/logs, GKE RWX volumes
- NetApp Volumes: Flex (regional unified NFS/SMB/block) vs Standard/Premium/Extreme zonal; snapshots, replication, backup built-in
- Managed Lustre: parallel FS for AI/HPC checkpoint + dataset streaming; zonal
- ⚠️ Need SMB/Windows protocol → NetApp Volumes, not Filestore (NFS only)

### Access, security, transfer, protection

- Least-privilege service accounts per workload; IAM on bucket/disk/volume — no user keys, no broad Editor
- Co-locate compute + storage in same region/zone → lowest latency + avoids egress charges
- Online transfer: Storage Transfer Service (cloud-to-cloud, on-prem agent, scheduled, checksums) — petabyte-scale without shipping media
- Offline transfer: Transfer Appliance (shipped device) — huge data / poor bandwidth / air-gap
- Parallel Composite Uploads / sliced downloads: accelerate large-object transfer
- Egress cost traps: internet + cross-region > intra-region/internal; check location before moving data
- Growth planning: GCS auto-scales; block = resize disk (online) + provision perf; file = resize instance/volume (may need tier change)
- Protection stack: versioning + soft delete (GCS) · snapshots/images (PD) · Filestore-instance replication + Backup & DR service for VM/file backup across projects
- Retention ≠ lifecycle: retention *prevents* deletion; lifecycle *causes* transition/deletion (retention still wins)

---

## 2.3 Configuring compute systems

### Compute chooser

| Option | Control you keep | Orchestration | Choose when |
|---|---|---|---|
| Compute Engine (CE) | Full OS/kernel/VM | Manual or MIG | Custom OS, legacy lift-shift, GPU/TPU VMs, bare metal needs |
| GKE Standard | Node pools (VMs under containers) | Kubernetes (you manage nodes) | Custom nodes/images, max K8s control |
| GKE Autopilot | Pods only — Google manages nodes | Kubernetes (Google manages clusters/nodes) | Standard microservices, less ops, secure-by-default pods |
| Cloud Run (service) | Container only | Serverless, scale-to-zero | HTTP/container apps, jobs, no cluster ops |
| Cloud Run functions (2nd gen Functions) | Function code | Event/HTTP-triggered serverless | Event-driven glue (Pub/Sub, hooks, GCS events) |
| App Engine Standard/Flex | App code (PaaS) | Managed runtime/scaling | Classic PaaS web apps — legacy choice for new builds |
| Batch | Job script/container | Managed queue, VMs provisioned per job | HPC, render, ML batch, non-interactive |
| Google Cloud VMware Engine | VMs inside VMware stack | vSphere/vCenter/vSAN/NSX-T (Google-run infra) | Lift-shift VMware with minimal change (HCX) |
| Bare Metal Solution | Physical server in Google region | You / partner | Oracle/other certified bare-metal workloads |

### Provisioning (Compute Engine)

- Machine families: E/N (general purpose) · C (compute-optimized) · M (memory-optimized) · A (accelerator: A2/A3/A4 GPU) · G (GPU G2/G4) · T (TPU VMs)
- Pick by bottleneck: vCPU-bound → C/E; RAM-bound large DB → M; GPU/TPU → accelerator family, verify zone availability
- Custom machine types: right-size vCPU/RAM ratios vs preset
- MIG: zonal (single zone) / regional (burst across zones) — autoscaler, autohealing, rolling updates, health checks
- Instance templates + instance groups = immutable, reproducible fleets; startup scripts/metadata server for bootstrap
- Shielded VM (Secure Boot, vTPM, integrity monitoring), Confidential VMs (memory encryption), sole tenancy (compliance/isolation)
- Images: public / custom goldens / Container-Optimized OS for container hosts (minimal attack surface)
- Local SSD attach for scratch — see 2.2

### Volatility & pricing models

| Model | Price trait | Availability | Use / trap |
|---|---|---|---|
| On-demand (standard) | List price | No preemption | Production baseline, singletons |
| Spot VM (ex-preemptible) | Up to ~91% off; price can change daily | Can be stopped/deleted anytime (~30 s notice) | Stateless MIG fleets, batch, CI, fault-tolerant only |
| Committed use discounts (CUD) | 1-yr / 3-yr commitment, resource-based | Guaranteed capacity in scope | Steady baseline workloads; flexible across machine types in family/region |
| Sustained use discounts | Automatic (legacy machine types) | — | Mostly superseded by CUD — don't rely for new math |
| Reservations / Flex-start / Dynamic Workload Scheduler | Reserved or scheduled capacity blocks | Atomic whole-job capacity | Large AI training needing all nodes at once |

- ⚠️ Spot VM in a MIG with recreations ≠ cheap singleton — app must tolerate interruption + stateless/checkpointed
- ⚠️ CUD discount is on usage (vCPU/RAM/GPU), not tied to a specific VM — overcommit = waste

### Cloud-native networking for compute

- CE: VPC interfaces, alias IPs, multiple NICs, internal/external LB backends
- GKE VPC-native (default): pods get secondary-range IPs routable in VPC; Dataplane V2 / NetworkPolicy for pod isolation
- GKE exposure: Gateway API (modern) / Ingress → (internal/external) Application LB; Service types ClusterIP/NodePort/LoadBalancer/ILB
- Cloud Run / Functions → VPC: Direct VPC egress (preferred) or Serverless VPC Access connector; PSC egress controls available
- VMware Engine: private-cloud VLANs/subnets, HCX tunnels to on-prem VMware, Interconnect/VPN to VPC, NSX-T edge services
- Workload Identity: GKE pods/Cloud Run use GCP service accounts — no node-wide credentials, no downloaded keys

### Orchestration, configuration, patching

- IaC: Terraform (preferred) > Deployment Manager (deprecated) · GKE Config Connector (K8s-native GCP resources) · Cluster Toolkit blueprints (AI/HPC clusters)
- VM Manager: OS patch jobs, guest policies (patch schedules compliant), OS inventory — patch by label/zone filter
- OS Login: SSH keys via IAM, 2FA, deactivate on disable — no shared keys
- Startup scripts + metadata: bootstrap + config injection at boot; Ansible/Puppet agents for heavy config
- GKE: release channels (stable/regular/rapid), node auto-upgrade + auto-repair, Autopilot upgrades nodes for you; Standard = you manage node pools/upgrades
- GKE scaling: HPA (pods), VPA (requests), Cluster Autoscaler / node auto-provisioning (nodes); Kueue for batch/AI job queueing
- Cloud Run scaling: request-driven autoscaling, min instances (kill cold starts, cost trap), max instances, concurrency, CPU throttling when idle unless always-allocated
- Anthos/GKE fleets: multi-cluster management, config sync/policy — when spanning GKE + on-prem/edge clusters

### Containers & serverless — traps

- Autopilot: no SSH to nodes, restricted privileged pods, Google sets secure defaults — cannot do everything Standard allows
- Standard: full node control, custom images/node pools, but you own node patching/upgrades/shutdowns
- Cloud Run: scale-to-zero; cold-start latency vs min-instances tradeoff; no TPU; limited GPUs only (L4 / RTX PRO 6000 class)
- Cloud Run jobs: parallel batch tasks with retries — different from long-running service
- Functions 2nd gen = deploy on Cloud Run; pick Functions for event triggers, Cloud Run service for full container/HTTP control
- App Engine Flex = custom runtimes on VMs (billed always-on) vs Standard = sandboxed, scale-to-zero-ish

---

## 2.4 Leveraging Vertex AI end-to-end ML workflows

- 📛 Naming: Vertex AI → **Gemini Enterprise Agent Platform** (developer platform); exam text may still say Vertex AI
- Platform: data → train/tune → evaluate → deploy → monitor, one IAM/VPC-SC/CMEK perimeter

### Vertex AI Pipelines (orchestration)

- Pipeline = DAG of components (tasks) on Kubeflow Pipelines; outputs feed inputs; compile to PipelineJob, run serverless on Google infra
- Google Cloud Pipeline Components (GCPC): prebuilt — BigQuery, Dataflow, CustomJob (training), BatchPredictionJob, import data/model ops
- Custom components: your container/code as a step; loops/conditions/parallel tasks supported
- Caching: reuse step outputs if inputs/code unchanged — reproducibility + cost
- Use Pipelines when: multiple dependent steps, scheduled/triggered retraining, auditability needed — not for one-off notebook jobs

### Data preparation & integration

- Vertex AI Workbench: managed Jupyter (Colab Enterprise) linked to GCS/BigQuery datasets, curated ML images
- Datasets: Vertex AI Datasets (vision/text/video/tabular structured) or bring BigQuery/GCS data directly
- Prep at scale: BigQuery SQL, Dataflow (Beam), Pandas/Spark on clusters — Workbench is interactive, not petabyte ETL
- Feature Store: online (low-latency serving) + offline (training) features, point-in-time correct joins — prevents training/serving skew
- Embeddings / Vector Search (Matching Engine): ANN similarity over embeddings for retrieval/RAG/recommendation
- Data residency + VPC-SC + PSC/private endpoints + CMEK apply to datasets/models/endpoints equally

### Training, tuning, evaluation

- Paths: AutoML-style managed training (less code) · Custom training (your TF/PyTorch/sklearn/XGBoost code in container) · Fine-tune foundation models · Deploy Model Garden models
- CustomJob: specify worker pool machine type, GPU/TPU count, container image, args/env — distributed training built in
- Hyperparameter tuning: Vertex AI Vizier search space, parallel trials — optimize metric, not by hand
- Experiments + Vertex AI TensorBoard: track runs/metrics/lineage, compare trials
- Evaluation: held-out metrics pre-deploy; generative evaluation service for LLM/RAG quality (groundedness etc.)

### Deployment & lifecycle

- Model Registry: versioned models with lineage (training data, code, metrics), stages (staging/production/archived)
- Endpoint deployment: online prediction (autoscaling replicas, traffic split % between versions = canary/A-B), batch prediction (offline large jobs)
- Model Monitoring: prediction drift + training-serving skew detection, alerting — continuous after deploy
- Explainable AI: feature attribution for tabular/text/image models — audit/compliance

### AI Hypercomputer (large-scale AI infra)

- Integrated system: performance-optimized infra + open software + flexible consumption — goal = maximize **goodput** (useful training throughput)
- Accelerators: NVIDIA GPUs (general = async maintenance vs clustered = tightly-coupled, synced maintenance) and Google TPUs (matrix-optimized, HBM, connected in slices)
- Networking: high-bandwidth/low-latency interconnect between accelerators (RoCE/Ethernet GPU fabrics, TPU ICI) — bottleneck for multi-node training
- Storage: Managed Lustre (parallel IO), Cloud Storage Rapid + GCS FUSE (dataset streaming), Hyperdisk ML (shared read-only dataset), local Titanium SSD scratch (Z4M)
- Orchestrators: GKE Autopilot/Standard (container serving), Slurm (HPC batch scheduling), Cluster Director (Google-managed Slurm/MIG clusters), Cluster Toolkit (IaC blueprints, you manage)
- Pathways on Cloud: single-controller JAX workloads across many TPU/GPU hosts, resilient training/checkpointing — advanced option

| Consumption model | Trait | Choose when |
|---|---|---|
| On-demand | Immediate, list price | Prototyping, inference serving |
| Spot VMs | Deep discount, interruptible | Checkpointed/resilient training that can restart |
| Flex-start | Scheduled interruptible capacity | Training that can wait a window, cheaper than on-demand |
| Reservations | Pre-bought capacity in zone | Guaranteed GPU/TPU availability for large runs |
| Dynamic Workload Scheduler | Atomic provisioning of whole node block | Massive training — all-or-nothing, no partial cluster starvation |

- ⚠️ Large training ≠ one big VM — parallelism (data/tensor/pipeline) across slices/nodes + frequent checkpoints to fast storage
- ⚠️ Cloud Run functions/services: small GPU only, **no TPU** — wrong home for large training; right for lightweight inference/API fronts
- ⚠️ Accelerator choice follows framework + availability quota: CUDA/PyTorch ecosystem → GPU; JAX/XLA + TPU slices → TPU — neither is universally “the answer”

---

## 2.5 Pre-built solutions / APIs with Vertex AI

### Prebuilt AI APIs — chooser

| API / service | Input → action | Choose when | ⚠️ Trap |
|---|---|---|---|
| Cloud Vision API | Image → labels, objects, faces, landmarks, OCR text, safe-search | Generic image tagging/OCR in photos/products | Not structured document extraction |
| Video Intelligence API | Video → shot/frame objects, speech transcript, labels, logos | Searchable video metadata at scale | Batch/async analysis, not live frame captioning |
| Document AI | Document → parsed fields (forms, invoices, contracts, IDs) | Structured extraction from docs — specialized parsers | Vision OCR ≠ Document AI field extraction |
| Speech-to-Text | Audio → transcript (streaming/batch, diarization) | Call transcription, subtitles, voice input | Opposite direction of TTS |
| Text-to-Speech | Text → natural speech audio | Voice replies, accessibility, IVR output | Opposite direction of STT |
| Translation API | Text → translated text, language detection | Localization of app content/UI strings | Commodity MT — not LLM reasoning/chat |
| Natural Language API | Text → entities, sentiment, syntax, moderation, classification | Analyze existing text semantics | Not translation, not generation |
| Gemini (foundation models) | Multimodal prompt → generated text/image/audio | Summarize, reason, code, chat, multimodal tasks | Generative — verify/ground when accuracy-critical |
| Vertex AI Search (Agent Search) | Enterprise data → grounded search + chat answers (RAG) | “Ask our docs/intranet” with citations | Retrieval over *your* data — not general web chat alone |
| Dialogflow CX / Customer Experience Agent Studio | Multi-turn conversation agent (intents + LLM, telephony/messaging) | Contact-center / transactional chat+voice agents | Conversation ≠ search — agent takes actions via tools |
| Recommendation / Commerce APIs | User signals → personalized ranking/search | E-commerce product discovery | Legacy/specialized — verify current offering |

### Gemini Enterprise, agents, NotebookLM

- Gemini Enterprise (employee-facing app): company-wide AI assistant + prebuilt agents over org data (Drive, Workspace, internal apps) — not the developer platform
- Gemini Enterprise Agent Platform (ex-Vertex AI): build/deploy agents & ML — Agent Garden (prebuilt agents), ADK (code-first agents), Agent Runtime (hosting/scaling/security)
- Agents connect tools/data via integrations (MCP/A2A patterns), grounded in enterprise sources with citations
- NotebookLM: source-grounded research notebook — upload docs/sites/Drive/YouTube → summaries, Q&A with citations, notes, audio overviews
- ⚠️ NotebookLM = analyst/productivity tool — not a production API runtime, not model training data
- ⚠️ Gemini Enterprise app ≠ Agent Platform ≠ Gemini model API — same name family, three different layers

### Model Garden integration

- Catalog of 200+ models: Google (Gemini/Gemma) + partners/open models (Llama, Mistral, Claude, etc. availability varies)
- Three consumption paths: (1) API-only foundation model — call immediately, no deploy; (2) Deploy open/partner model to Vertex endpoint — managed scaling; (3) Tune/fine-tune supported models on your data
- One-click deploy to endpoint/GKE; pay per prediction/GPU-hour depending on model terms
- Choose Model Garden when: need a model type you won't train (LLM, vision, embedding) — licensing + region + data-use terms differ per model

### Integration decision rule

- Commodity task, no labeled data → prebuilt API (Vision, STT, Translate…)
- Structured documents → Document AI parser first
- Answers over *your* documents → Vertex AI Search + Gemini grounding (RAG), cite sources
- Multi-step transactional assistant → agent platform / Dialogflow CX + tools/APIs, human handoff
- Proprietary accuracy edge → fine-tune/train custom model in Vertex AI, deploy to endpoint
- ⚠️ Prebuilt APIs are region/endpoint services — check data residency, VPC-SC/PSC support, quotas before committing regulated data

---

## ⚡ Trap round-up (all of Section 2)

- Peering non-transitive → NCC/Shared VPC for transitive/many-to-many
- Global LB = Premium + anycast + TLS at edge; regional LB = residency/in-region termination
- Passthrough NLB preserves client IP; proxy/App LB terminates (use IAP, don't IP-auth)
- Cloud NAT = outbound only; private VMs need PGA/PSC/NAT to reach Google APIs
- Archive class: cheapest storage, ms retrieval, but 365-day minimum + retrieval fees
- Lifecycle deletes/transitions; retention policy *prevents* deletion (lock = irreversible)
- Local SSD ephemeral; regional disk survives zone loss, zonal disk does not
- Spot = interruptible — MIG scale-out/batch only, never singleton prod
- GKE Autopilot (Google nodes) vs Standard (your nodes) vs Cloud Run (no cluster at all)
- Direct VPC egress preferred over Serverless VPC Access connector for Cloud Run/Functions
- Hypercomputer: atomic capacity (Reservations/DWS) for giant training; Spot only if checkpointed
- Vision OCR ≠ Document AI extraction; STT ≠ TTS; Search (RAG) ≠ Conversation (agent); NotebookLM ≠ agent runtime
- Vertex AI renamed Gemini Enterprise Agent Platform — same platform, new label

## Sources

- [Professional Cloud Architect exam guide](https://cloud.google.com/learn/certification/guides/professional-cloud-architect)
- [Choosing a network connectivity product](https://cloud.google.com/network-connectivity/docs/how-to/choose-product)
- [Private access options for services](https://cloud.google.com/vpc/docs/private-access-options)
- [Choosing a load balancer](https://cloud.google.com/load-balancing/docs/choosing-load-balancer)
- [Design an optimal storage strategy](https://cloud.google.com/architecture/storage-advisor)
- [Cloud Storage classes](https://cloud.google.com/storage/docs/storage-classes)
- [Choose compute options](https://cloud.google.com/docs/compute-area/choose-compute-options)
- [Spot VMs](https://cloud.google.com/compute/docs/instances/spot)
- [Vertex AI Pipelines introduction](https://cloud.google.com/vertex-ai/docs/pipelines)
- [AI Hypercomputer overview](https://cloud.google.com/ai-hypercomputer/docs/overview)
- [Google AI APIs](https://cloud.google.com/ai/apis)
- [Model Garden](https://cloud.google.com/model-garden)
