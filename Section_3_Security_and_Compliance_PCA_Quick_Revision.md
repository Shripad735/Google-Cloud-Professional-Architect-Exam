# GCP Professional Cloud Architect — Section 3: Designing for Security and Compliance
## Quick-Glance • Pre-Exam Revision • ~19% in brief (recent guides weight ~17.5–18%)

> Sources checked: [PCA Exam Guide v6.1 (PDF)](https://services.google.com/fh/files/misc/v6.1_pca_professional_cloud_architect_exam_guide_english.pdf) • [Cloud KMS deep dive](https://docs.cloud.google.com/docs/security/key-management-deep-dive) • [CMEK](https://cloud.google.com/kms/docs/cmek) • [VPC Service Controls](https://docs.cloud.google.com/vpc-service-controls/docs/overview) • [Org Policy constraints](https://docs.cloud.google.com/organization-policy/reference/org-policy-constraints) • [Workload Identity Federation](https://docs.cloud.google.com/iam/docs/workload-identity-federation) • [Audit Logs best practices](https://docs.cloud.google.com/logging/docs/audit/best-practices) • [Model Armor](https://docs.cloud.google.com/model-armor/overview) • [Sensitive Data Protection](https://cloud.google.com/sensitive-data-protection/docs/sensitive-data-protection-overview) • [Software supply chain](https://docs.cloud.google.com/software-supply-chain-security/docs/overview) • [HIPAA on GCP](https://docs.cloud.google.com/docs/security/compliance/hipaa) • [Resource hierarchy access control](https://docs.cloud.google.com/iam/docs/resource-hierarchy-access-control)

---

# 3.1 Designing for Security

## 3.1.1 IAM — Identity and Access Management

- **Principal** = who acts: user, group, service account, Workload Identity principal
- **Permissions** = `service.resource.verb` from roles (e.g. `storage.objects.get`)
- **Roles:** predefined (Editor/Viewer/Owner/Custom) > custom (least-privilege, reusable)
- **Grant to groups, not individuals** — joiners/leavers, audit, scale
- **Service accounts for workloads**, never personal user accounts for apps/CI
- **⚠️ Trap:** Long-lived SA keys = risk → use attached SA, impersonation, or WIF
- **Conditional IAM (conditions):** time, resource name/label, IP — temp elevation, expiry
- **IAM Policy Types:** allow policies (grant) vs deny policies (explicit block, precedence) vs UAPs
- **Least privilege:** custom role > predefined > basic (Owner/Editor/Viewer) — basic roles = exam wrong answer unless legacy sandbox
- **Primitive roles (Owner/Editor/Viewer):** avoid in prod; Editor = broad write
- **⚠️ Trap:** Project Editor cannot grant IAM at org/folder — inheritance flows down only
- **Admin Resource Manager:** org-level `roles/resourcemanager.organizationAdmin` needed for org policies, VPC-SC perimeters (org perimeter), domain restricted sharing

### IAM principals — when to use which

| Principal | Use when | Key trait |
|---|---|---|
| User account | Human employee/admin | MFA, Workspace/Cloud Identity |
| Google Group | Team/department grant | Membership = access; audit-friendly |
| Service account | Workload (VM, GKE, Cloud Run, CI) | No human login; scoped per-workload SA |
| Workload Identity (external) | AWS/Azure/on-prem/K8s external workload | Short-lived token, **no SA key file** |
| Service account impersonation | Human/CI temporarily acts as SA | `iam.serviceAccounts.getAccessToken`/`actAs`; audited, no key download |
| Impersonated SA via `gcloud --impersonate-service-account` | Short-lived CLI access | Token expiry minutes–1h |

## 3.1.2 Resource Hierarchy — Organization > Folder > Project > Resources

- **Organization:** root; 1 per Workspace domain; billing, org policy, VPC-SC perimeter, domain-restricted sharing
- **Folder:** grouping under org; policy inheritance boundary, teams/env (Prod/Non-Prod, Security, Shared VPC)
- **Project:** resource container; billing, quota, APIs enabled, IAM, VPC-SC perimeter membership — **project = isolation boundary**
- **Inheritance:** allow policies at higher level **inherit down** to children (org → folder → project → resource)
- **⚠️ Trap:** Deny policy / org policy at org **overrides** allow at project — child cannot loosen parent constraint
- **Org policy:** enforced at org/folder/project; most restrictive wins (`list` = allow-list union/intersection rules vary by constraint type)
- **Design pattern:** Folders by environment + Shared VPC host project separated from service projects
- **Billing:** project → billing account (folder/org can restrict which billing account)
- **⚠️ Trap:** Folders ≠ security boundary alone — projects + IAM + VPC-SC = boundary; folder for policy/grouping
- **Labels/tags:** resource metadata for cost/condition — tags (org policy) stronger than labels

| Level | Holds | Exam cue |
|---|---|---|
| Organization | Org policy, VPC-SC (org perimeter), CAI logs, domain sharing | “Enforce across whole company” |
| Folder | Team/env policy, aggregated sinks, CMEK org policy | “Finance vs Eng separate policy” |
| Project | VPC-SC service perimeter project, APIs, budget alerts, SA per app | “Isolate prod data / billing” |
| Resource | Bucket-level IAM, dataset ACL, KMS key policy | “Only this bucket/table” |

## 3.1.3 Data Security — Encryption, KMS, Secrets

- **All data encrypted at rest by default** (AES-256, Google-managed) — “not encrypted” is never correct
- **In transit:** TLS 1.2+ everywhere; Private Google Access / PSC keeps Google API traffic off public internet
- **Envelope encryption:** DEK encrypts data → KEK (in KMS) encrypts DEK; plaintext DEK never stored
- **Cloud KMS:** create/manage KEKs, rotation, IAM; key rings → crypto keys → versions
- **Secret Manager:** passwords, API keys, certs — versioned, IAM per-secret, rotation, audit; **not for bulk data encryption**
- **⚠️ Trap:** Secret in code/env var/Git = compromised even if deleted — rotate + Secret Manager + Workload Identity
- **Query at runtime:** Secret Manager API from workload SA, never bake into image
- **Confidential Computing:** memory encryption in use (Confidential VMs) — niche exam mention

### Encryption keys — comparison (HIGH YIELD)

|  | Google-managed (default) | CMEK manual (Cloud KMS) | CMEK Autokey | CSEK | EKM / HYOK |
|---|---|---|---|---|---|
| Who controls key | Google | Customer in Cloud KMS | Customer, auto-provisioned by Autokey | Customer supplies per-request | Customer/external partner (Thales/Fortanix) |
| Key material in GCP? | Yes (Google) | Yes (KMS, software/HSM) | Yes (KMS HSM default) | **No — hash only stored** | **Never sent to Google** |
| View metadata / rotate / disable / destroy | ❌ No | ✅ Yes | ✅ Yes | ❌ Customer-side | ✅ Customer-side |
| Audit per decrypt (Data Access logs) | ❌ | ✅ (enable Data Access) | ✅ | ❌ | ✅ via external KMS logs |
| Separate duties (admin ≠ user) | ❌ | ✅ | ✅ auto to service agent | Partial | ✅ strongest |
| Availability risk | None | Revoke key = data inaccessible | Low | Lose key = data lost | External KMS down = GCP down |
| Cost/effort | Free, zero config | Per key version/operation | Low ops, scales | High ops, GCE/GCS only | Highest ops/cost |
| **Choose when** | Default, no compliance need | Need rotation/audit/revoke, HIPAA/PCI/SOC2 | Many resources need CMEK, IaC-friendly | “Google must never store key” + GCS/GCE only | “Key must never enter GCP” / sovereignty / HYOK law |

- **Cloud HSM:** KMS keys in FIPS 140-2 Level 3 HSMs — choose when regulation/policy requires **hardware** protection
- **Single-tenant HSM:** dedicated HSM cluster — contractual isolation, subset of regions
- **BYOK import:** generate outside → import wrapped key material into Cloud KMS (key then lives in GCP)
- **⚠️ Trap BYOK ≠ HYOK:** BYOK imported = in GCP; HYOK/EKM = stays outside GCP
- **Autokey:** auto-creates CMEK + grants use to **service agent** (not requester) — exam answer for “100s of buckets need CMEK without manual keys”
- **Key rotation:** new version; old versions decrypt-only until destroy; rotation ≠ re-encryption needed (envelope)
- **Destroy key version:** scheduled destruction (≥24h delay) — crypto-shredding; **disable/revoke = instant deny access**
- **Protection levels:** `SOFTWARE` < `HSM` < `HSM_SINGLE_TENANT` < `EXTERNAL` (EKM)
- **CMEK services support:** GCS, BigQuery, Compute Engine disks, Cloud SQL, etc. — check service compatibility (not all services)
- **⚠️ Trap:** CMEK on bucket ≠ CMEK on copied data elsewhere; copies inherit target bucket/key policy

### CMEK with Cloud KMS — exam specifics

- **KMS hierarchy:** Key Ring (per region/location) → CryptoKey (purpose: encrypt/decrypt, sign) → Versions
- **Location matters:** key ring location must match resource region/multi-region
- **Service agent needs:** `Cloud KMS CryptoKey Encrypter/Decrypter` on the key — otherwise CMEK resource creation fails
- **⚠️ Trap:** User with bucket access but **no KMS decrypt** → cannot read CMEK data (separation by design)
- **Org policy to enforce CMEK:** `constraints/gcp.resourceLocations` + `constraints/cloudkms` custom constraints / `cmek.enforce` style policies (service-specific)
- **Labels on keys, rotation period:** Autokey default 1 year rotation; set per crypto key
- **Asymmetric keys:** signing (Binary Authorization attestation, code signing) vs symmetric encrypt/decrypt for data

### Secrets vs keys — do not confuse

|  | Secret Manager | Cloud KMS |
|---|---|---|
| Stores | Passwords, API keys, certs, tokens | Encryption/signing keys (KEKs) |
| Use | App fetches at runtime | Service/app encrypts data or signs artifact |
| Rotation | Secret version + app reload | Key version rotation, old decrypts |
| Exam cue | “DB password in code” → Secret Manager | “Customer-controlled encryption / revoke access” → CMEK/KMS |

## 3.1.4 Separation of Duties (SoD)

- **Rule:** no single principal holds all permissions for a malicious complete action
- **KMS SoD (classic exam):**
  - **Key Admin** (`Cloud KMS Admin`): create/rotate/disable/destroy keys — ❌ should NOT decrypt data
  - **Key User** (`CryptoKey Encrypter/Decrypter`): encrypt/decrypt/sign — ❌ should NOT manage key lifecycle
  - **Grant KMS use only to service agent/SA**, not humans; use IAM **deny policies** to strip decrypt from admins
- **Governance models:** centralized (security owns all keys, regulated) vs delegated (guardrails + app teams own keys in-folder — Autokey fits)
- **Storage models:** dedicated key project (central team, no access to data projects) vs same-project keys (requires strict IAM deny)
- **Security Command Center finding:** `KMS role separation` — same principal admin+use on same key = finding
- **General SoD patterns:** requester ≠ approver; deployer ≠ prod approver; log admin ≠ log viewer with delete; billing admin ≠ resource owner
- **⚠️ Trap:** Project Owner implicitly gets everything incl. KMS — restrict Owner, use custom roles

## 3.1.5 Security Controls

### Cloud Audit Logs — know types cold

| Log type | Default | Chargeable | Records |
|---|---|---|---|
| Admin Activity | **Always on, cannot disable** | Free | Config/metadata changes: create VM, change IAM, delete bucket |
| Data Access | **Off by default** (excl. BigQuery) — must enable | Yes (volume/cost ⚠️) | Read/write user data: `storage.objects.get`, BigQuery query data |
| System Event | Always on | Free | Google-initiated: VM failure, billing actions |
| Policy Denied | On, can exclude | Yes if kept | Access denied by policy (IAM/VPC-SC/org policy) |

- **Admin Activity ≠ Data Access** — exam trap: “who read the PHI? who downloaded object?” needs Data Access enabled
- **Org/folder aggregated sink:** route all projects → central logging project / BigQuery / GCS / SIEM; prevent project admin deleting evidence
- **`_Required` bucket:** compliance logs, 400-day retention, cannot delete/modify
- **Retention:** custom log buckets 1–3650 days; export before expiry for long-term audits
- **Log-based alerts/metrics:** alert on IAM changes, firewall changes, VPC-SC violations
- **⚠️ Trap:** Enabling Data Access everywhere = cost explosion — enable selectively (sensitive services/projects), exclude dev

### VPC Service Controls (VPC-SC)

- **Purpose:** API-level perimeter — stop exfiltration/copy even by authorized user to outside perimeter
- **Service perimeter:** projects + supported services (GCS, BigQuery, Storage, SQL…) inside; identity + context checked at API
- **Ingress/egress policies:** allow specific identities/projects/services cross perimeter (careful: wide egress = hole)
- **⚠️ Trap:** VPC-SC ≠ VPC firewall — works at **Google API/service layer**, not VM network traffic; does **not** block VM→internet packets
- **⚠️ Trap:** User inside perimeter ≠ safe to copy to personal project outside — VPC-SC blocks copy/download outside perimeter
- **VPC accessible services:** restrict which APIs reachable from VMs inside perimeter
- **Dry-run mode:** test perimeter before enforce (exam: “roll out without breaking prod”)
- **Limits:** only supported services; not all GCP services; break-glass access needed for perimeter admins

### Context-Aware Access (CAA) + Access Levels

- **Access Level:** reusable conditions — device posture (managed Chrome), IP, user identity, region, VPC-SC perimeter
- **Applied via:** IAP, Access Context Manager perimeters — binds user/device/network to sensitive apps/APIs
- **⚠️ Trap:** Access Level alone does nothing — must attach to IAP/perimeter/resource policy
- **Device signal:** Chrome Enterprise Premium / managed device cert = stronger than IP alone

### Organization Policy

- **Controls what** resources can be (vs IAM controls **who** can do) — exam distinction
- **Inherits down; child cannot override stricter parent** (allow-list narrows, deny-list expands downward)
- **High-yield constraints:**
  - `iam.disableServiceAccountKeyCreation` — block SA key creation (force WIF/impersonation)
  - `iam.disableServiceAccountKeyUpload`, `iam.allowServiceAccountCredentialLifetimeExtension`
  - `constraints/iam.allowedPolicyMemberDomains` — domain-restricted sharing (no external gmail grants)
  - `constraints/gcp.resourceLocations` — data residency (only EU/US regions)
  - `constraints/compute.vmExternalIpAccess` — no external IPs (private VMs only)
  - `constraints/storage.uniformBucketLevelAccess`, `constraints/storage.publicAccessPrevention`
  - `constraints/sql.restrictPublicIp`, `constraints/compute.disableSerialPortAccess`
  - `constraints/iam.disableWorkloadIdentityCreation`, service usage constraints (`constraints/serviceuser.services`)
- **⚠️ Trap:** Org policy deny ≠ IAM allow conflict — org policy wins; removing IAM doesn't loosen org policy

### Hierarchical Firewall Policy

- **Org/folder-level firewall rules** applied to all VPCs beneath — global deny (e.g. block bad egress, force IAP SSH)
- **Destination:** org or folder; priority: hierarchical > VPC-level rules; cannot be overridden by project VPC rules
- **⚠️ Trap:** VPC firewall = per-VPC/project; hierarchical = org-wide baseline (exam: “ensure all projects block X”)
- **Cloud Armor:** L7 WAF/DDoS at load balancer — complements, does not replace VPC-SC/IAP

### Security controls — comparison (HIGH YIELD)

| Control | Layer | Stops | Does NOT stop |
|---|---|---|---|
| IAM | Identity/API | Unauthorized principal acting | Authorized insider copying out |
| VPC-SC perimeter | Google API/service | Copy/exfiltrate outside perimeter, even by authorized user | VM internet egress, unsupported services |
| Org Policy | Resource config | Public IP, external sharing, wrong region, SA keys | Data read by authorized user |
| Hierarchical FW | VPC network (L3/L4) | Network traffic patterns org-wide | API calls via Google APIs from browser |
| Context-Aware Access | Identity+device+network context | Unmanaged device / wrong IP accessing app | — |
| IAP | App/TCP access proxy | Direct network access to SSH/RDP/web app | API data-plane exfiltration (use VPC-SC) |
| Audit Logs | Detection/evidence | Undetected config change after fact | Prevention (detective, not preventive) |

## 3.1.6 Secure Remote Access

### Identity-Aware Proxy (IAP)

- **Web apps (IAP for HTTPS):** user → Google front-end auth (IAM + context) → company app; **no VPN, no public IP needed**
- **TCP forwarding (IAP tunnels):** SSH/RDP to VMs via `gcloud compute ssh --tunnel-through-iap`; firewall: **deny 22 from internet, allow only IAP range** (`35.235.240.0/20`)
- **⚠️ Trap:** IAP ≠ VPN — per-app/per-identity auth, BeyondCorp model vs network-level VPN trust
- **IAP + CAA:** require managed device / corp IP in addition to IAM for admin apps

### Service Account Impersonation

- **No key download:** principal with `serviceAccountTokenCreator` gets short-lived SA token
- **Flow:** human/CI → impersonate SA → SA permissions apply, audit shows both identities
- **Use:** Terraform/CI on GCP needing deploy SA; break-glass without keys
- **⚠️ Trap:** Impersonation needs permission **on the SA resource** (`actAs`/`TokenCreator`), not just project role

### Chrome Enterprise Premium (formerly BeyondCorp Enterprise)

- **Zero-trust browser:** managed Chrome, device signals, DLP (block copy/paste/upload to personal), context-aware access to internal apps
- **Use when:** employees access internal web apps + SaaS from unmanaged/personal devices; need device posture without VPN client

### Workload Identity Federation (WIF)

- **External workload (AWS/Azure/on-prem/GitHub Actions/k8s) → GCP SA** via OIDC/SAML token exchange
- **No SA key file stored anywhere** — short-lived Google access token (≤1h)
- **Setup:** Workload Identity Pool + Provider (OIDC issuer, attribute mapping/conditions) → principal `principalSet://iam.googleapis.com/...`
- **⚠️ Trap:** WIF is for **external** workloads; GCP-internal workloads use **attached service account / Workload Identity for GKE** (node SA), not WIF pool
- **GitHub Actions → GCP deploy:** WIF (exam classic) — not SA JSON key in secrets

### Remote access — comparison

| Method | For whom | Network change? | Key file? | Exam cue |
|---|---|---|---|---|
| IAP HTTPS | Human → internal web app | No VPN/exposed IP | No | “Access internal app without VPN” |
| IAP TCP tunnel | Human → VM SSH/RDP | Block direct 22, allow IAP only | No | “Secure SSH to prod VM” |
| SA impersonation | Human/CI on GCP → act as SA | No | No (short token) | “CI needs deploy rights, no keys” within GCP |
| WIF | External workload → GCP SA | No | **No** | “AWS/GitHub workload calling GCP API” |
| Chrome Enterprise Premium | Human browser → SaaS/internal app with device trust | No client VPN | No | “Unmanaged device + DLP + context” |
| VPN/bastion host | Network-level legacy | Yes, bastion is target | Sometimes keys | Legacy only — IAP preferred over bastion |

## 3.1.7 Securing Software Supply Chain

- **Threat:** tampered artifact after build, vulnerable OSS, unsigned image, compromised CI
- **Chain:** Source → **Cloud Build** (trusted, isolated build + SLSA provenance) → **Artifact Registry** (store) → **Artifact Analysis** (scan) → sign/attest (Cloud KMS asymmetric) → **Binary Authorization** (deploy gate) → **Cloud Deploy** (CD)
- **Artifact Analysis (Container Analysis successor):** continuous vulnerability + metadata scanning of images/packages in Artifact Registry
- **Binary Authorization:** GKE/Cloud Run admission policy — **deny deploy** unless image has valid attestation/signature from authorized builder (KMS key)
- **SLSA:** maturity levels for build provenance (hermetic, tamper-resistant build, signed provenance) — Cloud Build can generate SLSA provenance
- **SBOM:** software bill of materials generated/stored with artifact — inventory of dependencies
- **Assured OSS:** Google-built, scanned/fuzzed OSS packages mirrored to vetted private registry — reduce OSS supply risk
- **Private worker pools / VPC-SC for Cloud Build:** no public egress builds for regulated code
- **⚠️ Trap:** Scanning alone ≠ enforcement — need Binary Authorization policy to **block** unscanned/unsigned images in prod (dev clusters can allow)
- **⚠️ Trap:** Sign image ≠ scan clean — both: scan (no critical CVE policy) **and** attest (built by trusted CI)

| Stage | Service | Exam role |
|---|---|---|
| Build + provenance | Cloud Build | Reproducible, SLSA provenance, log builder identity |
| Store | Artifact Registry | Private, immutable tags/digests, IAM |
| Scan | Artifact Analysis | CVE/metadata findings, continuous rescan |
| Sign | Cloud KMS (asymmetric) / cosign-style attestation | Attester identity verifiable |
| Enforce | Binary Authorization | Admission deny if unattested/vulnerable |
| Deploy | Cloud Deploy | GKE/Cloud Run promotion with gates |

## 3.1.8 Securing AI

### Model Armor — runtime guardrail for LLM apps

- **Where:** screens **prompts (input) + responses (output)** in real time, stateless, any cloud
- **Filters:** Responsible AI (hate/harassment/sexual/dangerous), **prompt injection & jailbreak**, CSAM, malicious URLs, Sensitive Data Protection (PII/IP in prompts/responses), custom topic/brand rules
- **Templates:** per-app filter sets + confidence thresholds (`HIGH` = few false positives, `LOW_AND_ABOVE` = catch-all, more false positives)
- **Enforcement:** `Inspect only` (log to Cloud Logging, test/tune) vs `Inspect and block` (block prompt/response)
- **Floor settings:** org/project minimum baseline all templates must meet
- **Separate templates:** input template (injection, upload PII) ≠ output template (leak, harmful generation)
- **⚠️ Trap:** Model Armor is **runtime** filter — does not train/secure model weights; secure deployment still needed (IAM, VPC-SC, private endpoints)
- **Limits:** single-turn, no conversation memory; does not decode Base64/encoded payloads; no audio/video

### Sensitive Data Protection (SDP, formerly DLP)

- **Discover/classify/de-identify** sensitive data at rest/in transit/in use: GCS, BigQuery, Cloud SQL, documents, streams
- **InfoTypes:** credit card, SSN, email, IBAN, secrets patterns; likelihood scores
- **Actions:** inspect (find), de-identify (mask/redact/tokenize), re-identify risk assessment
- **Use in AI:** redact PII **before** prompt reaches LLM + redact model output before user sees it (often via Model Armor SDP filter)
- **BigQuery:** inspect jobs over tables; Cloud Storage jobs over buckets

### Secure AI deployment — other controls

- **Vertex AI / model endpoints:** VPC-SC perimeter, private service connect, IAM per endpoint/model, CMEK for training data/models
- **Data grounding/RAG:** VPC-SC + IAM on data stores — model cannot leak data user lacks access to (per-user ACL enforced)
- **Logging:** prompt/response logging opt-in (privacy!) — Model Armor content not stored unless Cloud Logging enabled
- **⚠️ Trap:** Sending PII to external LLM API without SDP redaction/logging review = compliance fail

### AI security — comparison

|  | Model Armor | Sensitive Data Protection |
|---|---|---|
| When | Runtime, per prompt/response | Offline/streaming, data at rest |
| Job | Block injection/harmful/PII in LLM flow | Find/classify/mask PII in datasets/files |
| Output | Allow/block/redact live request | Job report + de-identified copy |
| Exam cue | “Chatbot jailbreak / prompt injection” | “Find credit cards in BigQuery/GCS buckets” |

---

# 3.2 Designing for Compliance

## 3.2.1 Legislation and Regulation

- **Shared responsibility — always:** Google secures infrastructure; **customer secures config, IAM, data classification, access** — Google cert ≠ customer compliant
- **Health — HIPAA (US):**
  - ePHI (electronic protected health info) only on **HIPAA-eligible services** (allow-list shrinks by service)
  - Requires **signed BAA** (Business Associate Agreement) with Google before ePHI — no BAA = no HIPAA claim ⚠️
  - Controls: audit logs (Data Access on ePHI services), CMEK, VPC-SC, org policy region locks, least privilege
- **Children's privacy:**
  - **COPPA (US, <13):** verifiable parental consent, data minimization, deletion
  - **GDPR Art.8 (EU, 16 / member-state 13–16):** consent age varies by country
  - Design: age gate, consent records, no behavioral ads, retention/deletion workflows
- **General data privacy — GDPR (EU) / UK GDPR / CCPA-CPRA (California) / DPDP (India) etc.:**
  - Lawful basis, purpose limitation, data subject rights: access, erasure (right to forget), portability, rectification
  - Breach notification: GDPR 72h to authority; document processor contracts (DPA with Google)
  - **Personal data types:** identifiers, location, biometrics, health, financial — classify before choosing region/encryption/logging
- **Data ownership:** customer owns data; Google processor only; exit/portability, deletion on termination per DPA
- **Data sovereignty / residency:**
  - **Residency** = where data stored/processed (region pinning)
  - **Sovereignty** = which jurisdiction's laws apply (EU data boundary, US CLOUD Act exposure) — stronger than region choice alone
  - Controls: org policy `resourceLocations`, regional buckets/datasets, VPC-SC, CMEK/EKM (key location), Assured Workloads (sovereignty controls) ⚠️ region pin ≠ sovereignty guarantee

## 3.2.2 Commercial — Cards, PII, Sensitive Data

- **PCI DSS (payment cards):**
  - Cardholder data environment (CDE) scope minimization — tokenize PAN, never store sensitive auth data (CVV/track)
  - Google provides PCI DSS-compliant services (Level 1) — **customer still must configure** segmentation, logging, vuln scans
  - Controls: VPC-SC/network segmentation, CMEK, Data Access logs, WAF (Cloud Armor), SDP to find PAN sprawl
- **PII handling:**
  - Classify: public / internal / confidential / restricted (PII, PHI, PAN)
  - Minimize collection, encrypt (CMEK for restricted), mask in logs, SDP de-identification for analytics/ML training
  - Retention: delete when purpose ends (lifecycle rules GCS, BigQuery table expiry, TTL)
- **Secrets in logs:** never log tokens/PAN/PHI; field-level log access controls; redact via SDP/logging exclusions

## 3.2.3 Industry Certifications — SOC 2 and peers

- **SOC 2 Type II (most exam-relevant):** Trust Services Criteria — security, availability, confidentiality (+ processing integrity, privacy)
  - **Type I** = design at point in time; **Type II** = operating effectiveness over period (auditor tests months of evidence)
  - Google issues SOC 2 reports for GCP; **customer must produce own evidence** (IAM reviews, log retention, change mgmt)
- **Peers:** SOC 1 (financial controls), SOC 3 (public summary), ISO/IEC 27001 (ISMS), ISO 27701 (privacy), FedRAMP (US gov), HITRUST (health)
- **⚠️ Trap:** “GCP is SOC 2 certified so we are compliant” = wrong answer — shared responsibility gap is the exam point
- **Customer evidence responsibility:** access reviews, patching of guest OS/containers, backup tests, incident response, vendor mgmt

| Framework | Scope | Google provides | Customer must still do |
|---|---|---|---|
| SOC 2 II | Security process trust | Audited infra reports | IAM, logging, change control evidence |
| HIPAA | US health ePHI | BAA + eligible services | Workload scoping, audit, risk analysis |
| PCI DSS | Card data | L1 compliant infra | CDE segmentation, tokenization, scans |
| GDPR | EU personal data | DPA, EU boundary options | Lawful basis, DSAR/erasure, residency config |
| ISO 27001 | ISMS global | Certified services | Own ISMS scope + controls |

## 3.2.4 Audits (Including Logs)

- **Auditor asks:** who, what, when, from where — for config (Admin) **and** data (Data Access)
- **Enable before incident:** Data Access logs cannot be retroactively created ⚠️
- **Centralize:** org/folder aggregated sink → dedicated security logging project (separate admin team), locked retention, IAM deny delete
- **Retention by regulation:** PCI 1 year (3 mo hot), HIPAA 6 years docs, GDPR purpose-based, SOC 2 operating period — set bucket retention ≥ requirement
- **Evidence automation:** Security Command Center findings, Policy Controller/Organization Policy audit, CMEK inventory, IAM recommendations, SCC `KMS role separation`
- **Access reviews:** periodic: remove stale users/SAs, unused permissions (Recommender), orphaned keys/secrets
- **⚠️ Trap:** Project-level logs deletable by project admin = audit fail — use org sink + separate security project + retention lock

---

# ⚡ Exam Traps — Rapid Fire

- **Basic roles in prod** → custom/predefined least-privilege; grant groups, not users
- **SA key in Git/env/CI secret** → WIF (external) / impersonation (internal) / attached SA + org policy `disableServiceAccountKeyCreation`
- **Editor can do IAM/KMS everything** → split KMS Admin vs CryptoUser; deny policies for SoD
- **CMEK = encrypted, Google-managed = not** → both encrypted; CMEK = control/audit/revoke/rotate
- **CSEK for BigQuery** → CSEK not supported broadly; CMEK is BigQuery answer
- **BYOK = key never in GCP** → BYOK imported into GCP; HYOK/EKM = never in GCP
- **VPC firewall stops BigQuery copy-out** → VPC-SC perimeter stops API copy-out
- **VPC-SC stops VM internet traffic** → it doesn't; use VPC firewall/NAT controls for packets
- **IAP replaces VPC-SC for data exfil** → IAP guards app access; VPC-SC guards data-plane APIs
- **Org policy = IAM** → org policy = what config allowed; IAM = who can act; org policy wins
- **Folder IAM loosens org** → inheritance only down; org deny/constraint cannot be loosened below
- **Admin Activity shows who downloaded file** → need Data Access audit log (off by default, enable)
- **Enable all Data Access logs everywhere** → cost/volume trap; enable selectively on sensitive services
- **Bastion host SSH** → IAP TCP tunneling + deny direct SSH; no public bastion IP
- **VPN for internal web app** → IAP HTTPS (per-user) — BeyondCorp zero trust
- **Shared Editor SA for all apps** → per-workload SA, least privilege, keyless
- **Scanning images = safe to deploy** → Binary Authorization must block unsigned/unattested in prod
- **Model Armor trains model** → runtime prompt/response filter only
- **SDP = Model Armor** → SDP finds/masks data at rest; Model Armor blocks live LLM abuse (uses SDP inside)
- **Region pin = data sovereignty** → sovereignty = jurisdiction controls (Assured Workloads/EKM/EU boundary), region is only part
- **Google SOC2/HIPAA cert = customer compliant** → BAA + customer config evidence required (shared responsibility)
- **Secrets in Secret Manager = encrypted data solution** → Secret Manager for credentials; KMS/CMEK for data encryption
- **Destroy KMS key instantly** → scheduled destruction delay; **disable** key for immediate revoke
- **Autokey grants key admin to developer** → Autokey grants use to service agent only (SoD by design)

## Keyword → Answer Cheat Line

- “No service account keys for external CI” → **Workload Identity Federation**
- “No VPN, internal web app, per-user” → **IAP (+ Context-Aware Access)**
- “Managed/unmanaged device signal” → **Chrome Enterprise Premium / CAA access level**
- “Stop copy to project outside company even by admin” → **VPC Service Controls perimeter**
- “Block public IPs / wrong region everywhere” → **Organization Policy**
- “Firewall baseline all VPCs cannot override” → **Hierarchical firewall policy**
- “Key never enters Google Cloud” → **Cloud EKM (HYOK)**
- “Hardware-backed keys, FIPS L3” → **Cloud HSM**
- “Hundreds resources need CMEK auto” → **Autokey**
- “Who read the data?” → **Data Access audit logs** (enable first)
- “Only signed images in prod GKE” → **Binary Authorization + Artifact Analysis + KMS signing**
- “Chatbot prompt injection / PII leak live” → **Model Armor**
- “Find PAN/PII in buckets/tables” → **Sensitive Data Protection**
- “Health data US” → **HIPAA + BAA + eligible services only**
- “EU personal data residency” → **Org policy resourceLocations + regional services (+ DPA/GDPR)**
- “Cards” → **PCI DSS: tokenize, minimize CDE, SDP find sprawl**
- “Key admin also decrypts — audit finding” → **Separation of duties: split Admin vs CryptoUser, deny policy**
