# AI/ML Services — GCP Professional Cloud Architect — Quick Revision

## Vertex AI Model Garden

- Central catalog: Google first-party + partner + open models in one place
- Model card per model: modality, limits, deployment path, pricing clues
- **Google models:** Gemini, Imagen, Veo, Lyria etc. — usually managed API
- **Partner models:** e.g. Claude, Llama, Mistral — managed API or self-deploy
- **Open models:** e.g. Gemma, Llama — managed API or self-deploy to endpoint
- **Managed API / MaaS:** serverless, no infra to provision, pay per use/token
- **Provisioned Throughput:** reserved capacity for predictable latency/throughput
- **Self-deployed:** dedicated Vertex AI endpoint in your project/VPC
- Self-deploy: you choose region, machine type, GPU/TPU, replica count
- Self-deploy billing: compute/node-hours (+ model licence where applicable)
- Self-deploy exam cue: data isolation, custom weights, VPC/PSC, control
- Managed exam cue: fastest to adopt, no endpoint ops, pay-per-use
- Deploy via Console, `gcloud`, SDK/API — consistent pattern across models
- Tuning path: open notebook / tune supported models from model card
- Evaluation: compare models via same SDK/IAM surface, swap without redesign
- Governance: IAM, quotas per model/region, VPC-SC, CMEK, audit logging
- **Trap:** Model Garden ≠ consumer Gemini API in AI Studio — billing, quotas, enterprise controls differ
- **Trap:** self-deployed partner models are **not** serverless — must deploy first
- Exam cue — "no infra, scale fast": managed API; "own VPC endpoint + GPU choice": self-deploy

## Vertex AI Custom Model Runtimes

- **Custom training = `CustomJob`:** serverless job running your training code
- Runtime unit: Docker container image — code + dependencies, anywhere portable
- **Prebuilt container:** Google image by framework/version (TF, PyTorch, XGBoost…)
- Prebuilt + Python package: script packaged to GCS staging bucket, fastest path
- **Custom container:** your Docker image for non-standard deps/frameworks/binaries
- Custom container image stored/pulled from Artifact Registry
- **Worker pool spec:** machine type + accelerator (GPU/TPU) + replica count
- Replicas = parallel workers for distributed training (framework-dependent)
- Inputs via args/env/secrets; data in GCS/BigQuery, outputs model artifact to GCS/Registry
- Runtime identity = service account — least-privilege grants, never user keys
- `HyperparameterTuningJob`: parallel trials searching hyperparameters
- Serverless training: Google manages VMs/cluster — you submit job, pay for job runtime
- **Prediction — online:** deploy model to Vertex AI Endpoint for real-time inference
- Prebuilt prediction container: standard frameworks, Google serving stack
- **Custom prediction container:** your serving code/container on endpoint
- **Custom Prediction Routines:** Python transform code → SDK builds custom container
- Endpoint controls: machine/accelerator, min/max replicas, traffic split canary
- **Batch prediction:** offline large-volume jobs from GCS/BigQuery — not real-time
- Model Registry: versioned models deployed/swapped across endpoints
- Exam cue — "custom library not in prebuilt image": custom container
- Exam cue — "standard TF/PyTorch, minimal packaging": prebuilt container + Python package
- **Trap:** training job ≠ endpoint — train (`CustomJob`) then deploy + predict separately
- **Trap:** default service account over-privileges jobs/endpoints — set dedicated SA

## Vertex AI Pipelines

- **Serverless managed orchestration:** no KFP cluster to run/patch/scale
- Author with **Kubeflow Pipelines SDK** or **TFX**; compile to pipeline definition
- Pipeline = portable description of MLOps workflow as DAG of steps
- **Component:** self-contained step (own container); **task:** component instance with inputs
- Independent tasks run in parallel; dependencies define execution order
- **Google Cloud Pipeline Components:** prebuilt steps (AutoML training, deploy, etc.)
- Artifacts/metadata/lineage tracked automatically per run
- Caching: unchanged steps can reuse cached outputs
- Runs: one-off, recurring schedules, API/Scheduler-triggered
- Managed via Console/API/SDK — not self-managed Kubeflow UI on GKE
- Artifacts live in **Cloud Storage** (mounted via GCS FUSE) — not PVCs
- Pipeline root required; recursive components not supported
- Run identity = specified service account — avoid default Compute SA
- Typical flow: data prep → training → evaluation → deploy endpoint
- Params + compiled JSON/YAML make runs reproducible/versionable
- Exam cue — "reproducible ML workflow, no cluster ops": Vertex AI Pipelines
- Exam cue — "general data engineering / Airflow DAGs": Cloud Composer (Managed Airflow)
- **Trap:** Pipelines ≠ Cloud Run/GKE job scheduler — it's ML-specific orchestration
- **Trap:** self-managed Kubeflow on GKE = cluster ops burden, wrong default on GCP

## Gemini Cloud Assist

- AI assistant inside Google Cloud Console/App: design → deploy → troubleshoot → optimise
- **Cloud Assist chat panel:** conversational help with project + page context
- Page-context awareness reduces hallucination: current product page/URL/screen text
- Memory: retains conversation context across multi-turn interactions
- Multi-agent reasoning: iterative tool calls against Cloud/Kubernetes APIs
- **Design help:** natural-language app design, IaC (Terraform/`gcloud`/`kubectl`), IAM guidance
- **Investigations:** AI SRE diagnosing from logs, metrics, config, error messages
- Investigate in parallel hypotheses; traces root cause across topology layers
- **Proactive alert investigations:** alert policy auto-triggers analysis + next steps
- **Cost optimisation:** spend queries, FinOps insights, anomaly root-cause analysis
- Database help: slow queries/capacity across Cloud SQL, AlloyDB, BigQuery, Spanner
- Security help: SCC findings triage/remediation in plain steps
- Support assist: summarises context/logs into support case handoff
- Surfaces: Console, Cloud Mobile App, CLI/IDE integrations, MCP/third-party clients
- **Agent identity:** background actions run as dedicated service account, audit-logged
- Admin controls: setup, IAM requirements, custom instructions, grounding config
- Custom instructions: role/format/business context (e.g. strict SRE, naming rules)
- **Verify outputs:** can be plausibly wrong — validate before applying changes
- Preview features exist — check launch stage/support terms in exam caveats
- Exam cue — "natural-language help inside Console to design/troubleshoot/optimise": Cloud Assist
- **Trap:** Cloud Assist ≠ Gemini Code Assist (IDE coding) ≠ NotebookLM (research docs)

## NotebookLM

- AI research/writing tool: Q&A, summaries, synthesis over curated sources only
- **Notebook =** collection of sources on one topic + chat + generated notes
- Sources: PDFs, Google Docs/Slides, web URLs, YouTube, audio, images, copied text
- Static copy ingested at add-time — original file unchanged, answers use snapshot
- Outputs: summaries, citations to sources, study guides, FAQs, briefings
- **Audio Overview:** podcast-style discussion generated from sources
- Also: mind maps, reports, flashcards, quizzes (Enterprise limits apply)
- **Consumer NotebookLM:** personal Google account, Drive-style sharing, public links possible
- **NotebookLM Enterprise / Gemini Notebook Enterprise:** GCP project-bound, compliant
- Enterprise data stays in your Google Cloud project — not shared externally
- Enterprise sharing: only within same project, viewer/editor roles, **no public links**
- Enterprise sources add: DOCX, PPTX, XLSX (+ consumer source types)
- Enterprise controls: Cloud Identity/IdP (Entra ID, Okta, SAML/OIDC), VPC-SC, CMEK, data residency
- Enterprise roles: `notebookLmOwner` (admin), `notebookLmUser`, notebook Owner/Editor/Viewer
- Enterprise chat not saved — save answers to notes to persist them
- Enterprise limits: 500 notebooks/user, 300 sources/notebook, ~500 MB / 500k words/source
- Exam cue — "compliant doc Q&A/summaries over selected sources in GCP": NotebookLM Enterprise
- Exam cue — "personal research over own docs": consumer NotebookLM
- **Trap:** NotebookLM ≠ Colab Enterprise — no code execution, no runtimes, no training
- **Trap:** NotebookLM ≠ RAG app you deploy — managed notebook product, source-grounded chat

## Colab Enterprise

- **Managed collaborative notebooks** with GCP security/compliance — no infra to manage
- Part of Vertex AI / Agent Platform; embedded in Console, BigQuery, Agent Platform
- Sharing via IAM: individual user, Google Group, Workspace domain
- Runtimes auto-provisioned on demand, auto-shutdown when idle/done
- **Runtime template:** machine type + accelerators (GPU/TPU) + disk config
- Small/cheap runtime for tests → larger runtime for heavy jobs (template swap)
- Code runs with **user credentials by default** (ADC) — same access as notebook user
- Built-in BigQuery/agent-platform integration; SQL cells, visualisation cells
- Gemini in Colab: code completion/generation, error explanation/fix, chat
- **Schedule runs:** one-off/recurring; results stored in Cloud Storage
- Post-startup scripts for env setup; idle shutdown to control cost
- Reservations: Compute Engine capacity for guaranteed runtime availability
- Compliance: VPC-SC, CMEK, Access Transparency, org policies, regional storage
- Storage: regional Cloud Storage-backed — not consumer Drive storage
- Import limit ~20 MB per notebook — split/trim large notebooks
- **Vs consumer Colab:** IAM vs Drive sharing, GCP networking/security vs open internet, Cloud Support
- **Vs Workbench (VM JupyterLab):** Workbench = max control/custom containers/conda; Colab Enterprise = fast collaboration, zero server admin
- Exam cue — "team notebooks, enterprise IAM/compliance, no VM management": Colab Enterprise
- Exam cue — "persistent JupyterLab VM, custom env, full control": Vertex AI Workbench
- **Trap:** Colab Enterprise ≠ NotebookLM — executable code notebooks vs source-grounded research
