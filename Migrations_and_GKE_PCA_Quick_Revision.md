# Migrations, Resilience & GKE — GCP Professional Cloud Architect — Quick Revision

## Migration Center

- Unified platform for end-to-end migration to Google Cloud — assess, plan, execute
- Sources: on-premises, AWS, Azure, other clouds
- **Discover:** automated asset discovery — servers, VMs, SQL Server, MySQL, PostgreSQL
- Discovery client: agent-based continuous collection + auto-upload to Google Cloud
- Discovery client CLI (`mcdc`): offline/one-time inventory + guest discovery
- Manual import: spreadsheets, RVTools export, AWS inventory import
- **Assess:** performance data, utilisation, dependencies, technical fit
- **Groups:** group related/interdependent assets — migrate together
- **Insights:** sizing, target product recommendations, estimated Google Cloud cost
- **Migration preferences:** business constraints/goals drive recommendations
- **Cost estimation reports:** quick estimate + detailed TCO report
- **Dependency map:** application/network dependencies — sequence waves safely
- **Migration waves:** batches of grouped workloads migrated in planned sequence
- Foundation first: landing zone, networking, IAM, security before waves
- **Trap:** Migration Center plans/assesses — migration execution uses separate tools
- Exam cue — "unknown estate, dependencies, cost before moving": Migration Center discovery/assessment

## Implementation of Cloud Migrations

- **6 Rs:** rehost, replatform, refactor/rebuild, repurchase, retire, retain
- **Rehost = lift-and-shift:** move VM/app with minimal/no change — fastest exit from data centre
- **Replatform:** lift-and-shift + minor optimisation — e.g. VM → GKE containers, self-managed DB → Cloud SQL
- **Refactor/rebuild:** re-architect for cloud-native managed services — slowest, highest value/effort
- **Repurchase:** drop app → buy SaaS replacement
- **Retire:** decommission redundant/end-of-life workload
- **Retain:** keep on-premises/other cloud for now — compliance, latency, licensing constraints
- Choose per workload: business driver, urgency, dependency, licence, risk, TCO
- **Migrate to Virtual Machines:** rehost on-prem/other-cloud VMs → Compute Engine
- **VMware HCX:** rehost VMware VMs → Google Cloud VMware Engine
- **Migrate to Containers:** VM/physical/GKE workloads → GKE, Autopilot, Cloud Run
- **Database Migration Service (DMS):** serverless homogeneous/heterogeneous DB migration → Cloud SQL/AlloyDB
- **Datastream:** CDC replication → BigQuery/Cloud Storage; feeds DMS/Spanner loads
- **Storage Transfer Service:** cloud/object/local data → Cloud Storage
- **Transfer Appliance:** offline shipment for very large data (~20 TB–1 PB range) — low bandwidth/high volume
- **Image import:** VMDK/VHD golden image → Compute Engine image/VM — one-off, not continuous replication
- Cutover pattern: discover → assess → group/wave → pilot → replicate → test → cutover → optimise
- Pilot migration: one low-risk workload first — validates networking, IAM, runbooks
- Replication-sync before cutover minimises downtime/data loss at switch
- Test in target: functional, performance, security, DR — before production cutover
- Rollback plan per wave: keep source until cutover validated
- Optimise after migration: right-size, managed services, discounts, FinOps
- Exam cue — "move fast, no app change": rehost; "small cloud optimisation": replatform; "cloud-native rewrite": refactor

## VMware Engine

- Fully managed VMware stack running in Google Cloud — ESXi, vCenter, vSAN, NSX, HCX
- **Private cloud:** isolated VMware environment in a Google Cloud region/VPC
- Purpose: lift-and-shift VMware workloads with no app/tool/process change
- Keep VMware skills, vSphere/vMotion/HCX operations — minimal retraining
- **HCX migration:** live/cold VM migration from on-prem/other-cloud VMware → VMware Engine
- HCX abstracts source + destination vSphere as one continuous hybrid resource
- Native access to Google Cloud services alongside VMware workloads
- Hybrid connectivity: connect private cloud to VPC/on-premises networks
- Use when: VMware estate, licensing/tools dependency, fast data-centre exit, low change tolerance
- Exam cue — "migrate VMware VMs unchanged, keep vSphere": VMware Engine + HCX
- **Not** Compute Engine rehost — chosen when VM conversion to GCE is not desired/feasible
- Treat as intermediate/landing stage for many estates — modernise later to GCE/GKE/managed services
- Plan: sizing/nodes, network, HCX replication, test cutover, rollback
- **Trap:** VMware Engine ≠ native GKE/Cloud Run — still VMware VMs
- **Trap:** bringing licences/using own VMware stack ≠ moving to bare Compute Engine

## Backup and DR

- **RPO:** max data loss tolerated — how recent recovery point must be
- **RTO:** max downtime tolerated — how fast service must be restored
- Lower RPO/RTO = higher cost, complexity, replication frequency
- **Backup/restore:** periodic snapshots/backups — highest RTO/RPO, cheapest
- **Pilot-light/cold standby:** minimal/standby infrastructure in DR site — deploy/scale on failover
- **Warm standby:** scaled-down running copy + replicated data — faster failover, medium cost
- **Hot standby/active-passive:** fully running replica, traffic switch on failover — low RTO, high cost
- **Active-active:** both sites serve traffic — lowest RTO/RPO, highest complexity/cost
- Exam cue — "cheap, hours to recover": backup/restore or pilot-light
- Exam cue — "minutes to recover, data replicated": warm/hot standby
- Exam cue — "near-zero loss/downtime": synchronous replication + active-active/hot
- **Backup and DR Service:** managed backup for GCE, Cloud SQL, AlloyDB, VMware/GKE workloads
- Backup/recovery appliance: central management console + appliances — policy-based protection
- **Policy template:** schedule + retention + copy/replication rules per workload
- **Production-to-snapshot:** frequent short-term snapshots — fast operational recovery
- **Snapshot-to-OnVault:** long-term copy to cloud storage pool — retention, DR, cyber recovery
- Recovery: restore VM/disk/database to original or alternate project/zone/region
- Cross-region backups/replication protect against regional failure
- **3-2-1 principle:** 3 copies, 2 media types, 1 off-site/off-cloud copy
- Immutable/air-gapped copies + isolated backup credentials — ransomware protection
- Centralise backup admin away from production admins — limit blast radius
- Test restores regularly: integrity, RTO, RPO — untested backup = no backup
- DR ≠ HA: HA = continue through component failure; DR = recover from disaster/outage
- Multi-zone/regional managed services reduce DR need — design HA first where possible
- Exam cue — "scheduled snapshots, restore deleted/corrupt VM": Backup and DR
- Exam cue — "replicate to second region, failover app+data": warm/hot standby + managed replication

## Monitoring GKE

- Default: system metrics + system/audit/app logs → Cloud Monitoring/Logging
- **Observability tab:** cluster/workload health — CPU, memory, requests, events, errors
- **Cloud Monitoring:** metrics dashboards, alert policies, uptime/SLOs, notifications
- **Cloud Logging:** stdout/stderr + GKE system/audit logs — Log Analytics queries
- **Cloud Trace:** request latency/distributed traces across services
- **Error Reporting:** grouped application errors from logs/traces
- **Managed Service for Prometheus:** managed Prometheus collection — no self-hosted Prometheus at scale
- Prometheus metrics: Pod/service annotations scrape → Cloud Monitoring PromQL/alerts
- **Control plane metrics:** API server, scheduler, controller health
- **Kube-state-metrics:** Deployment/Pod/Node/HPA desired-vs-actual state objects
- **cAdvisor/kubelet metrics:** container CPU/memory/filesystem usage per Pod/node
- Custom/external metrics: application/Pub/Sub/Cloud Monitoring metrics → HPA/alerts
- Dashboards: GKE system dashboards + workload dashboards + custom Monitoring dashboards
- Alert on: Pod restarts/OOMKilled, node pressure, API latency, 5xx rate, saturation, SLO burn
- Logs vs metrics: logs = discrete events/debug; metrics = trends/alerts/autoscaling
- Traces vs metrics: traces = per-request path/latency; metrics = aggregated rates
- Workload Identity + least-privilege monitoring access — no node credentials in Pods
- Cluster usage metering: per-namespace/Pod resource cost attribution for FinOps/showback
- Exam cue — "Google-managed Prometheus, no Prometheus server to run": Managed Service for Prometheus
- Exam cue — "is the Deployment/Pod actually at desired replicas?": kube-state-metrics
- **Trap:** self-hosted Prometheus/ELK on GKE = extra ops burden — default to managed Google observability

## Vertical vs Horizontal Pod Autoscaler

- **HPA = horizontal:** changes Pod **replica count** — more/fewer Pods, same size each
- **VPA = vertical:** changes Pod **CPU/memory requests/limits** — bigger/smaller Pods, replica count unchanged conceptually
- **Cluster Autoscaler:** changes **node count** — adds/removes nodes for pending/running Pods
- **Node Auto-Provisioning (NAP):** auto-creates node pools for unschedulable Pods — Standard clusters
- Exam chain: HPA adds Pods → Cluster Autoscaler adds nodes if needed
- **HPA metrics:** CPU/memory utilisation, custom Prometheus, external (e.g. Pub/Sub queue depth)
- HPA CPU/memory % = usage ÷ **requests** — no requests set = HPA CPU/memory does not work properly
- HPA needs `minReplicas`/`maxReplicas` + target metric — caps cost, protects downstream
- HPA reacts in seconds/minutes — best for spiky/variable request load
- Best for: stateless, replicated services — web tiers, APIs, workers
- Poor for: single-instance/stateful Pods, licence-per-Pod, bottleneck elsewhere (DB)
- **VPA use:** right-size requests/limits — fixes OOMKilled, CPU throttling, over-provision waste
- VPA learns from historical usage — recommendations improve over time
- **VPA `Off`:** recommendations only, no changes applied — safe starting mode
- **VPA `Initial`:** applies recommendations only at Pod creation
- **VPA `Auto`/`Recreate`:** evicts/restarts Pods to apply new requests — brief interruption, default in classic docs
- **VPA `InPlaceOrRecreate`:** in-place resize when possible, evict/recreate fallback
- VPA + HPA together: VPA rightsizes, HPA scales replicas — recommended pairing, guard target utilisation
- Foundational CPU boost: VPA temporarily over-provisions CPU at startup to reduce cold-start latency
- **MPA (Multidimensional Pod Autoscaler):** single GKE resource combining HPA + VPA behaviour
- **Trap:** VPA does **not** add replicas for traffic spikes — use HPA
- **Trap:** HPA does **not** fix a Pod requesting too little memory — use VPA/right-sizing
- **Trap:** HPA ≠ Cluster Autoscaler — Pods pending with no node capacity = cluster scaling problem
- Exam cue — "traffic surge, scale stateless replicas fast": HPA
- Exam cue — "Pods OOM/throttle or waste resources, requests wrong": VPA
- Exam cue — "Pods pending, nodes full": Cluster Autoscaler/NAP
