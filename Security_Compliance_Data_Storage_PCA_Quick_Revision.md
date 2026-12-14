# Security & Compliance + Data & Storage — GCP Professional Cloud Architect — Quick Revision

## HSM Mode in Cloud KMS

- **Cloud KMS:** managed creation, storage, rotation, and audit of cryptographic keys
- **CMEK:** customer-managed keys in Cloud KMS encrypting a Google service's data
- **Envelope encryption:** data encrypted with a DEK; Cloud KMS key (KEK) encrypts/translates the DEK
- **Protection level `SOFTWARE`:** operations in software (BoringCrypto); lowest cost; FIPS 140-3 validated module
- **Protection level `HSM`:** multi-tenant Cloud HSM; keys generated/stored/used inside Google-operated HSMs
- **HSM certification:** FIPS 140-2 Level 3 validated HSMs — main exam cue for "FIPS 140-2 Level 3"
- **Cloud HSM is fully managed:** no HSM cluster to provision, patch, or operate yourself
- **Protection level `HSM_SINGLE_TENANT`:** dedicated HSM partition cluster in a region, managed by you as instance admin
- **Single-tenant benefit:** cryptographic isolation from other Google Cloud customers; extra cost vs multi-tenant HSM
- **Protection level `EXTERNAL`:** Cloud EKM — key material in external partner KMS, reached over the internet; most expensive
- **Protection level `EXTERNAL_VPC`:** Cloud EKM via VPC for higher availability, regional locations only
- **EKM exam cue:** "Google must never access key material / keep keys outside Google Cloud" → Cloud EKM
- **HSM exam cue:** "regulatory requirement for hardware-backed keys" → Cloud HSM (`HSM`)
- **HSM locations:** regional key rings only — no global/multi-region Cloud HSM keys
- **Same API for all levels:** use Cloud KMS API/client libraries or a CMEK integration — no HSM-specific code
- **Key purposes:** encryption/decryption, asymmetric sign/verify, asymmetric decrypt, MAC, key encapsulation
- **Generate or import:** Google-generated or bring-your-own key (wrapped import) at any protection level
- **Attestation:** every Cloud HSM key has an attestation statement + certificate chain proving HSM properties
- **Key versions:** state managed per version — enabled / disabled / destroyed
- **Disable a version:** immediately stops cryptographic use of that version — fastest compromise response
- **Destroy a version:** scheduled, irreversible after pending period — data encrypted with it becomes unrecoverable
- **Rotation:** automatic rotation period per crypto key; new version encrypts future data
- **IAM on keys:** `cloudkms.admin`, `cloudkms.cryptoKeyEncrypterDecrypter` — separate key admins from data users (separation of duties)
- **Audit:** key operations in Cloud Audit Logs; enable Data Access logs for use auditing
- **Autokey:** services auto-create/use a key in a configured key ring — less key-management overhead per resource
- **Exam trap:** `SOFTWARE` is default and cheapest — not compliant when hardware-backed/FIPS 140-2 L3 keys are mandated
- **Exam trap:** single-tenant HSM ≠ EKM — single-tenant still runs on Google-operated HSM partitions
- **Exam cue — "prove keys never leave customer control":** Cloud EKM with external key manager

## Service Perimeters (VPC Service Controls)

- **Purpose:** prevent data exfiltration to outside the perimeter — even with stolen credentials or malicious insider access
- **Perimeter =** set of projects (+ optionally VPC networks) using allowed/restricted Google services
- **Restricted services:** APIs whose data/resources are protected when the project is inside a perimeter
- **One project belongs to only one service perimeter** — use perimeter bridges or ingress/egress rules for cross-perimeter flows
- **Created via:** Access Context Manager access policy (org-level policy, or scoped policies at folder/project)
- **Modes:** `Enforced` (denies violating requests; default) vs `Dry-run` (logs violations only, blocks nothing)
- **Dry-run first:** test impact of a new perimeter or change before enforcing it in production
- **Ingress policy:** allows specific outside callers in — identity, access level, IP range, VPC network, target service/method/resource
- **Egress policy:** allows specific inside callers out — identity, access level, destination service/project/method
- **Both sides needed:** cross-perimeter data flow typically needs egress on source perimeter + ingress on destination perimeter
- **Perimeter bridge:** preconfigured ingress+egress pair linking two perimeters for secure data exchange
- **Access levels:** context-aware conditions (IP subnet, device/OS attributes, region, identity) referenced by ingress/egress rules
- **VPC-accessible services:** also restrict which Google APIs VMs *inside* the perimeter can reach (outbound from inside)
- **Private Google Access / PSC:** recommended private paths to Google APIs from inside VPC/Perimeter — console from outside may then be denied
- **Shared VPC trap:** host project and all service projects in the Shared VPC must be added to the perimeter
- **Violation dashboards/Analyzer:** dry-run and enforced-mode violations visible for troubleshooting false blocks
- **Not a firewall:** VPC-SC controls API-level data movement, not network packet filtering — still need VPC firewalls/IAM
- **IAM still applies:** VPC-SC is an extra boundary on top of IAM, not a replacement for least-privilege roles
- **Supported services only:** only listed restricted services are enforceable; check support before designing around it
- **Exam cue — "prevent exfiltration even if credentials are compromised":** VPC Service Controls perimeter
- **Exam cue — "test perimeter without breaking prod access":** dry-run mode, review violations, then enforce
- **Exam cue — "allow corporate IP only to reach protected project":** access level + ingress policy
- **Exam trap:** putting a project in an enforced perimeter without ingress rules breaks outside admin/console/API access
- **Exam trap:** perimeter ≠ Organization Policy / VPC network perimeter — different layer, different question cue

## Conditional IAM Policies

- **What:** role grant applies only when a CEL condition expression evaluates to `true`
- **Where:** on a role binding in an allow policy — `condition` with required `title`, optional `description`, required `expression`
- **Expression language:** CEL subset; combine statements with `&&`, `||`, `!`
- **Purpose:** fine-grained, attribute-based access — time windows, resource scope, network/device context
- **Request attributes:** `request.time`, `request.auth.access_levels`, destination IP/port (IAP), host/path (IAP)
- **Resource attributes:** `resource.type`, `resource.name`, `resource.service`, resource tags
- **Time expressions:** temporary access — e.g. `request.time < timestamp('...Z')`; RFC 3339 + IANA timezones
- **Resource-based access:** e.g. only objects in one bucket via `resource.name.startsWith('projects/_/buckets/.../')`
- **Tag-based access:** `resource.matchTag('.../env', 'prod')` gates access by resource tags
- **Access-level conditions:** `'accessPolicies/.../accessLevels/CorpNet' in request.auth.access_levels`
- **Limit (~100):** keep ≤ ~100 conditional bindings per policy — policy size/perf limit
- **Cannot condition basic roles:** Owner/Editor/Viewer (`roles/owner` etc.) cannot carry conditions
- **Cannot condition public grants:** no conditions for `allUsers` / `allAuthenticatedUsers`
- **Unconditional binding wins:** if the same principal also has an unconditional grant for the role, the conditional grant adds nothing
- **Partial resource support:** only some resource types accept conditions at resource level — grant at folder/project/org to inherit
- **Cloud Storage:** bucket-level conditions require Uniform Bucket-Level Access enabled on the bucket
- **Deny policies:** separate guardrail policies — a deny overrides any allow grant, including via roles
- **Conditional deny:** deny rule applies when its condition is `true` (or cannot be evaluated); not applied when `false`
- **Deny conditions:** only resource tag functions supported in deny-rule conditions
- **Deny exceptions:** `exceptionPrincipals` excluded from a deny rule; `deniedPrincipals` + `deniedPermissions` define the rule
- **PAM + conditions:** Privileged Access Manager entitlements can grant roles with conditions attached
- **Propagation:** IAM changes are eventually consistent — allow a short propagation window for new grants/conditions
- **Exam cue — "access only during business hours / only from corp network":** conditional IAM (+ access levels)
- **Exam cue — "nobody, not even admins, may do X on prod-tagged resources":** deny policy with tag condition
- **Exam trap:** conditional binding does not revoke/restrict an existing unconditional binding — remove that too
- **Exam cue — "temporary break-glass access with expiry":** time-based condition or PAM entitlement

## AlloyDB

- **What:** fully managed, PostgreSQL-compatible database for demanding OLTP + mixed transactional/analytical (HTAP) workloads
- **Architecture:** disaggregated compute and storage — scale compute nodes and storage independently
- **Storage layer:** Google-built distributed file system; data survives instance failure in the durable storage layer
- **Hierarchy:** cluster (all databases/logs/metadata in one region/VPC) → instances (connection points) → nodes (VMs running the engine)
- **Primary instance:** read/write endpoint; one per cluster
- **HA primary:** active + standby node in different zones, automatic failover — default for production
- **Basic instance:** single node, no standby — cheaper, for non-production only
- **Read pool instances:** 1+ load-balanced read-only nodes (up to 20 read nodes per cluster) — scale reads without touching primary
- **Exam cue — "scale reads / offload reporting from primary":** read pool instance (not a separate replica cluster)
- **Exam cue — "PostgreSQL + high throughput + analytics in one database":** AlloyDB over Cloud SQL for PostgreSQL
- **Vs Cloud SQL:** AlloyDB PostgreSQL-only; Cloud SQL also serves MySQL/SQL Server and simpler/smaller workloads
- **Columnar engine:** in-memory columnar storage accelerates large analytical scans on the same primary (HTAP)
- **Columnar exam cue:** "fast dashboards/analytics without a separate warehouse replica" → AlloyDB columnar engine
- **Index Advisor:** auto-discovers indexes from query patterns
- **Query Insights:** monitor/slow-query analysis and execution-plan tooling built in
- **Adaptive autovacuum:** tuned automatically to workload — less manual maintenance than vanilla PostgreSQL
- **Resizing:** change vCPU/memory or node count with minimal downtime; no data risk (data lives in storage layer)
- **Backups:** continuous PITR to any point within retention → restore as new cluster; plus on-demand/scheduled full backups
- **Enhanced backups:** longer retention/managed backup options beyond standard backup schedules
- **Cross-region replication:** async secondary cluster(s) in other regions; promote a secondary for disaster recovery
- **Encryption:** Google-managed by default; CMEK supported at cluster creation (applies to backups too)
- **Connectivity:** private IP via Private Services Access ranges or Private Service Connect; public IP option exists
- **Secure connection:** AlloyDB Auth Proxy / language connectors with IAM authentication; SSL enforcement available
- **IAM database authentication:** Google identities as DB users — plus standard PostgreSQL roles/password auth
- **Maintenance:** near-zero-downtime updates — brief disconnect on primary swap; read pools stay available
- **AlloyDB AI:** built-in vector search (`vector`/`pgvector` variant, ScaNN ANN indexes), model endpoints, natural-language-to-SQL
- **AlloyDB Omni:** downloadable self-hosted edition for on-prem/Linux — exam distinction vs managed AlloyDB
- **Migration:** Database Migration Service + Cloud SQL→AlloyDB migration path
- **Exam trap:** AlloyDB primary HA ≠ multi-region — HA is within-region across zones; cross-region needs replication/secondary cluster
- **Exam cue — "minimal downtime scaling storage or compute independently":** AlloyDB disaggregated architecture

## Filestore Service Tiers

- **What:** fully managed NFS file storage for GKE, Compute Engine HPC/app workloads — POSIX file sharing, not block/object storage
- **Protocols:** NFSv3 broadly; NFSv4.1 on Zonal/Regional (and enterprise single-share) tiers
- **Current tiers:** Zonal, Regional, Multishares for GKE (Enterprise); legacy Basic HDD/SSD for compatibility/new GKE CSI minimums
- **Zonal tier:** single-zone availability, low latency — HPC and zone-local workloads
- **Regional tier:** regional availability — survives a zone outage; higher availability choice
- **Zonal/Regional capacity:** 100 GiB–10,239 GiB in 1 GiB steps; 10–100 TiB in 2.5 TiB steps; scale up *and* down
- **Zonal/Regional performance:** custom performance (fixed IOPS or IOPS/TiB, min 2,000 IOPS; ratio 4,000–17,000 IOPS/TiB)
- **Zonal/Regional data protection:** backups, snapshots, and replication; CMEK supported
- **Multishares for GKE (Enterprise):** 1–10 TiB, 256 GiB steps, regional, multiple shares for HA GKE workloads; performance scales with capacity
- **Multishares limits:** multi-share instances exclude NFSv4.1/backup/snapshot/replication (single-share enterprise only)
- **Legacy Basic HDD (~Standard):** 1 TiB–63.9 TiB (100 GiB min via GKE CSI, but consumes 1 TiB quota), zonal, NFSv3, backups only
- **Basic HDD performance:** fixed standard — read 100 MiB/s ≤10 TiB / 180 MiB/s >10 TiB; read IOPS 600 / 1,000
- **Basic HDD scaling:** scale up only, 1 GiB steps; no CMEK, no non-disruptive maintenance
- **Legacy Basic SSD (~Premium):** 2.5 TiB–63.9 TiB minimums, zonal, NFSv3, backups only, scale up only
- **Basic SSD performance:** fixed premium — read 1,200 MiB/s, write 350 MiB/s, read 60,000 IOPS, write 25,000 IOPS
- **Legacy High Scale SSD:** existing instances only; largest-scale tier (10 TiB+) — new instances use Zonal/Regional instead
- **Performance scales with capacity** on legacy Basic tiers — bigger provisioned capacity = more throughput/IOPS headroom
- **Client access control:** allow-list by client IP; deletion protection available
- **GKE access:** Filestore CSI driver provisions Dynamic PVs; mount options + node locality affect latency
- **Exam cue — "shared filesystem for GKE stateful/HPC workloads":** Filestore (not PD/Cloud Storage)
- **Exam cue — "cheapest large shared file store, latency tolerant":** Basic HDD
- **Exam cue — "high IOPS/throughput file sharing, cost secondary":** Basic SSD (legacy) / Zonal with custom performance
- **Exam cue — "survive zone failure for file storage":** Regional tier
- **Exam cue — "many GKE shares, HA, regional":** Multishares for GKE (Enterprise)
- **Exam trap:** legacy Basic tiers are zonal-only and scale-up-only — cannot shrink, support no CMEK
- **Exam trap:** Filestore ≠ zonal PD — choose Filestore for multi-client POSIX sharing; PD for single-instance block storage
- **Snapshots vs backups:** snapshots = in-place point-in-time file restore; backups = longer-term copies restorable to new instances

## Bigtable Schema Design

- **Model:** sparse, distributed key-value store — wide-column, sorted by row key; not relational (no joins)
- **Transactions:** atomicity only within a single row — design so one entity's data lives in one row
- **Only index:** the row key — queries must be row-key scans/prefix/range reads to avoid full scans
- **Design rule #1:** design the row key around the planned read queries first, hotspots second
- **Row key order:** lexicographic (bytewise) — prefix determines which rows are physically adjacent
- **Row key format:** `segment#segment#segment` — general/low-cardinality segments first, specific segments later
- **Pad integers with leading zeros:** lexicographic order breaks numeric order (`20` > `3` but `03` < `20`)
- **Reverse timestamps** (Long.MAX_VALUE − ts): newest-first reads — but never as the leading segment alone
- **Avoid timestamp/sequential-ID prefixes:** monotonic keys → all writes hit one tablet/node → hotspot
- **Avoid hotspotting:** spread writes evenly across the key space; watch Key Visualizer "hot tablets"
- **Fix hotspotting:** prepend high-cardinality segment (user/device ID), salting/random prefix, or reverse sequential IDs
- **Avoid hashing row keys:** destroys sort order/prefix locality and hurts Key Visualizer debugging
- **One table for similar data:** use distinct row-key prefixes per dataset/tenant — don't create tables per customer/year
- **Multi-tenancy:** tenant ID as first row-key segment; delete a tenant via drop-row-range on its prefix
- **Column families:** group related columns; keep ≤ ~100 per table; short family names (sent with every request)
- **Garbage collection:** per column family (max versions or max age/TTL) — separate families for different retention needs
- **Columns:** unlimited/sparse — unused columns cost nothing; millions of columns per table are fine
- **Column qualifier as data:** e.g. friend ID as qualifier, circle as value — compact, avoids one row per relationship
- **Row size:** keep <100 MB ideal (hard max 256 MB/row); cell <10 MB; row key ≤4 KB
- **Too many cells/row:** Bigtable processes each cell — serialize related fields into one protobuf/JSON cell when always read together
- **Protobuf/Avro columns:** store structured blob in one column; server-side SQL filtering with schema, BigQuery external-table analytics
- **Time series — time buckets (recommended):** row = hour/day/week bucket; new column or new cell per event inside the bucket row
- **Time series — single-timestamp rows:** one row per event, timestamp as suffix — simpler but lower perf, still hotspot-prone
- **Never update one hot row repeatedly** (e.g. per-second counters) — write new rows; aggregate in app memory or aggregate cells
- **Aggregate cells/column families:** atomic write-time aggregation for counters/sums inside a cell
- **Avoid PII in row keys/family names:** keys are treated as customer + service data (logging/encryption may expose them)
- **Reversed domains:** store domains reversed (`com.google.drive`) so related domains sort adjacently for range reads
- **Replication:** multi-region replication with app-profile routing/failover for multi-region reads and DR
- **Access control:** IAM per table; Authorized Views restrict a principal to a row/column subset of a table
- **Exam cue — "hotspotting/slow writes on sequential keys":** redesign prefix — high-cardinality or salted segment first
- **Exam cue — "time-series metrics at high ingest rate":** time-bucket rows, wide rows, GC policy per family
- **Exam cue — "query by date across all users is slow":** date is in suffix — redesign key so query dimension is the prefix
