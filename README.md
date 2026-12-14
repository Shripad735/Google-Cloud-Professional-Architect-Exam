# Google Cloud Professional Cloud Architect (PCA) - Exam Preparation

My personal preparation material for the **Google Cloud Professional Cloud Architect** certification exam. This repository contains the quick-revision notes and the official exam guide/case studies I used while preparing. Sharing it in case it helps you prepare too.

> **Visual study hub:** [shripad735.github.io/Google-Cloud-Professional-Architect-Exam](https://shripad735.github.io/Google-Cloud-Professional-Architect-Exam/) - search across all the notes, read the Markdown in-page, and open the PDFs and sample-question links from one place.

> This is an unofficial study repository and is not affiliated with or endorsed by Google. Exam scope changes over time. Always check [Google's official certification page](https://cloud.google.com/learn/certification/cloud-architect) and the latest [exam guide](https://cloud.google.com/learn/certification/guides/professional-cloud-architect) before your exam.

## Start here - Official Google preparation material

Google itself provides the exam guide, sample questions and a full learning path (courses + hands-on labs + skill badges) for this certification. Use these as your primary sources:

- **[Professional Cloud Architect certification page](https://cloud.google.com/learn/certification/cloud-architect)** - exam overview, registration, quick links and current exam version.
- **[Official exam guide](https://cloud.google.com/learn/certification/guides/professional-cloud-architect)** - exam sections, weights and objectives. The v6.1 PDF is also included in this repo: [v6.1_pca_professional_cloud_architect_exam_guide_english.pdf](v6.1_pca_professional_cloud_architect_exam_guide_english.pdf).
- **[Google Skills - Professional Cloud Architect Certification learning path](https://www.skills.google/paths/12)** - Google's official, curated path with ~24 activities: on-demand courses, **hands-on labs/skill labs and skill badges**. Complete the labs and at least a few skill badges; the exam tests applied design decisions, not product definitions.
- **[Official sample questions](https://docs.google.com/forms/d/e/1FAIpQLSf54f7FbtSJcXUY6-DUHfBG31jZ3pujgb8-a5io_9biJsNpqg/viewform?usp=sf_link)** - start with these to see the question style before anything else.
- **Official case studies** (included in this repo and linked from the exam guide):
  - [Altostrat Media](https://services.google.com/fh/files/misc/v6.1_pca_altostrat_media_case_study_english.pdf) - annotated copy: [altostrat_media_case_study_english.pdf](altostrat_media_case_study_english.pdf)
  - [Cymbal Retail](https://services.google.com/fh/files/misc/v6.1_pca_cymbal_retail_case_study_english.pdf) - annotated copy: [Cymbal_retail_case_study_english.pdf](Cymbal_retail_case_study_english.pdf)
  - [EHR Healthcare](https://services.google.com/fh/files/misc/v6.1_pca_ehr_healthcare_case_study_english.pdf) - annotated copy: [ehr_healthcare_case_study_english.pdf](ehr_healthcare_case_study_english.pdf)
  - [KnightMotives Automotive](https://services.google.com/fh/files/misc/v6.1_pca_knightmotives_automotive_case_study_english.pdf) - annotated copy: [knightmotives_automotive_case_study_english.pdf](knightmotives_automotive_case_study_english.pdf)
- **[Google Cloud Well-Architected Framework](https://docs.cloud.google.com/architecture/framework)** - the pillars (operational excellence, security, reliability, performance optimization, cost optimization, sustainability) are woven through the exam.

> The exam guide is mirrored here for offline study; the case study PDFs are annotated copies. The linked Google pages above always have the latest version.

> **About the case studies:** The four case study PDFs in this repository are annotated copies, not plain versions of Google's documents. Key points are highlighted and notes are added throughout, so go through each PDF in full rather than relying on a summary.

## Practice tests are a must

**Do not walk into this exam without practice tests.** Take at least **3-4 full-length practice tests** from any reputable provider, built on the same exam guide and syllabus as the real exam, under timed conditions. This builds question familiarity, multi-select discipline, case-study speed and stamina, and exposes weak topics while you still have time to fix them.

- Choose fresh question sets that cover the current exam guide and the four current case studies.
- After each mock: log every wrong answer and every lucky guess (topic, missed constraint, why the right option wins). An error log is worth more than another question dump.

## Sample questions

- **[ExamTopics - Google Professional Cloud Architect](https://www.examtopics.com/exams/google/professional-cloud-architect/view/)** - community-shared sample questions and answers for this exam. Use it to see question styles and practise individual questions; **verify every explanation against the official Google docs and exam guide**, since scope and correct answers change. This is a sample-question resource, not a full-length practice test.

## Videos I used

- [Professional Cloud Architect new case studies deep dive - GCP Study Hub](https://youtu.be/miUrtntMLR4)
- [How to pass the new Professional Cloud Architect exam - GCP Study Hub](https://youtu.be/q1stRHJVSVo)

## My tool for reading these notes - Loom (Windows only)

I built **Loom** to go through multiple `.md` files quickly. It opens instantly, is a ~1.4 MB native Rust app (WebView2 UI, no Electron, no installer), and supports:

- rendered **Read**, source **Edit**, and **Split** views for Markdown with tabs and a Contents outline
- Find across the current view, keyboard-first shortcuts, and live JSON validation/formatting
- reading `.md` files the way you'd read a document, without waiting for an IDE to boot

- Website / install instructions: **https://shripad735.github.io/loom/**
- Source code (MIT licensed): https://github.com/Shripad735/loom

Loom runs on **Windows 10/11 only**. The quick-revision notes in this repo are plain Markdown, so any editor works; feel free to use Loom while studying.

## What's in this repo

### Quick-revision notes (Markdown)

| File | What it covers |
| --- | --- |
| [Section_1_Designing_and_Planning_PCA_Quick_Revision.md](Section_1_Designing_and_Planning_PCA_Quick_Revision.md) | Designing and planning a cloud solution architecture (heaviest weight) |
| [Section_2_Managing_Provisioning_PCA_Quick_Revision.md](Section_2_Managing_Provisioning_PCA_Quick_Revision.md) | Managing and provisioning infrastructure: networking, storage, compute, Vertex AI |
| [Section_3_Security_and_Compliance_PCA_Quick_Revision.md](Section_3_Security_and_Compliance_PCA_Quick_Revision.md) | Designing for security and compliance |
| [Section_4_Technical_Business_Processes_PCA_Quick_Revision.md](Section_4_Technical_Business_Processes_PCA_Quick_Revision.md) | Analyzing and optimizing technical and business processes |
| [Section_5_6_Managing_Implementation_and_Operations_Excellence_PCA_Quick_Revision.md](Section_5_6_Managing_Implementation_and_Operations_Excellence_PCA_Quick_Revision.md) | Managing implementation; ensuring solution and operations excellence |
| [AI_ML_Services_PCA_Quick_Revision.md](AI_ML_Services_PCA_Quick_Revision.md) | Vertex AI Model Garden, custom training/serving, Pipelines, Gemini Cloud Assist, NotebookLM, Colab Enterprise |
| [App_Dev_and_Deployment_PCA_Quick_Revision.md](App_Dev_and_Deployment_PCA_Quick_Revision.md) | Cloud Run, Cloud Build vs Cloud Deploy, Application Integration, testing strategies, Direct VPC egress |
| [Migrations_and_GKE_PCA_Quick_Revision.md](Migrations_and_GKE_PCA_Quick_Revision.md) | Migration Center, migration approaches, VMware Engine, backup & DR, GKE monitoring, HPA/VPA |
| [Security_Compliance_Data_Storage_PCA_Quick_Revision.md](Security_Compliance_Data_Storage_PCA_Quick_Revision.md) | Cloud KMS/HSM, VPC Service Controls, conditional IAM, AlloyDB, Filestore tiers, Bigtable schema design |

### Official material

- [v6.1 Professional Cloud Architect Exam Guide](v6.1_pca_professional_cloud_architect_exam_guide_english.pdf)
- The four case studies: Altostrat Media, Cymbal Retail, EHR Healthcare, KnightMotives Automotive. These are annotated copies with highlights and added notes, so read the PDFs directly.

## How I suggest using this

1. **Read the official exam guide** and go through the four annotated case studies in full, including the highlights and notes. Understand the weights and the constraint-driven style of questions.
2. **Start the Google Skills learning path** and do the labs/skill badges for the areas you're weak in (networking, security, GKE, databases, AI/ML).
3. **Use the quick-revision `.md` notes** (with Loom or any editor) for fast recall and last-week review. Each section file ends with source links; go back to the docs for anything unclear.
4. **Make a one-page sheet per case study** - business goal, existing environment, three hard requirements, two trade-offs, one measurable outcome. In mocks, always find the requirement that decides the answer before looking at the options.
5. **Take 3-4 timed full-length practice tests** from a reputable provider. Log every miss and every lucky guess; review the recurring misses. Aim for a comfortable margin over the passing score across mocks, not just a bare pass once.
6. **Final 2-3 days:** annotated case studies + your one-page sheets + quick-revision notes + error log. Don't cram new products.

## Credits & attribution

- Official exam guide, sample questions, courses and labs are © Google LLC / Google Cloud and are linked to their official sources; the guide PDF is included for offline study. The case study PDFs in this repository are annotated copies that include highlights and added notes.
- Loom is my own project (MIT licensed) - see the [Loom website](https://shripad735.github.io/loom/).
- The notes are my personal study material; if you spot an error or outdated detail, trust the official Google documentation over these notes.

Good luck with your exam!
