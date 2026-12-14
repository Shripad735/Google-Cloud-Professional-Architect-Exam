#!/usr/bin/env python3
"""Build assets/notes-data.js for the GitHub Pages study hub.

Run from anywhere:  python tools/build_site_data.py
Only the Python standard library is required.
"""
from __future__ import annotations

import json
import re
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets" / "notes-data.js"

NOTES = [
    {
        "id": "section-1",
        "file": "Section_1_Designing_and_Planning_PCA_Quick_Revision.md",
        "group": "core",
        "kicker": "Section 1",
        "title": "Designing & Planning a Cloud Solution Architecture",
        "desc": "Business and technical requirements, network/storage/compute choices, migration planning and future improvements, with rapid cross-checks for exam day.",
        "tags": ["Business requirements", "Technical design", "Migration plan"],
    },
    {
        "id": "section-2",
        "file": "Section_2_Managing_Provisioning_PCA_Quick_Revision.md",
        "group": "core",
        "kicker": "Section 2",
        "title": "Managing & Provisioning a Solution Infrastructure",
        "desc": "VPC topologies, connectivity and load balancing, storage and compute systems, Vertex AI ML workflows, prebuilt AI APIs, plus a trap round-up.",
        "tags": ["Networking", "Storage & compute", "Vertex AI"],
    },
    {
        "id": "section-3",
        "file": "Section_3_Security_and_Compliance_PCA_Quick_Revision.md",
        "group": "core",
        "kicker": "Section 3",
        "title": "Designing for Security & Compliance",
        "desc": "IAM, resource hierarchy, encryption and KMS, separation of duties, security controls, regulations, certifications and audits, with a keyword cheat line.",
        "tags": ["IAM & KMS", "Compliance", "Audit"],
    },
    {
        "id": "section-4",
        "file": "Section_4_Technical_Business_Processes_PCA_Quick_Revision.md",
        "group": "core",
        "kicker": "Section 4",
        "title": "Analyzing & Optimizing Technical & Business Processes",
        "desc": "SDLC, CI/CD, deployment and testing, root-cause analysis, disaster recovery, stakeholder and change management, and reliability procedures.",
        "tags": ["SDLC & CI/CD", "Business processes", "Reliability"],
    },
    {
        "id": "section-5-6",
        "file": "Section_5_6_Managing_Implementation_and_Operations_Excellence_PCA_Quick_Revision.md",
        "group": "core",
        "kicker": "Sections 5 & 6",
        "title": "Managing Implementation & Operations Excellence",
        "desc": "Deployment advice, API management, IaC, Cloud Shell/CLI, emulators, observability, release management, support, quality control and last-minute traps.",
        "tags": ["Deployment", "Observability", "Operations"],
    },
    {
        "id": "ai-ml",
        "file": "AI_ML_Services_PCA_Quick_Revision.md",
        "group": "deep",
        "kicker": "Deep dive · AI/ML",
        "title": "AI & ML Services on Google Cloud",
        "desc": "Vertex AI Model Garden, custom training and prediction runtimes, Vertex AI Pipelines, Gemini Cloud Assist, NotebookLM and Colab Enterprise.",
        "tags": ["Vertex AI", "Model Garden", "Gemini"],
    },
    {
        "id": "app-dev",
        "file": "App_Dev_and_Deployment_PCA_Quick_Revision.md",
        "group": "deep",
        "kicker": "Deep dive · App dev",
        "title": "App Development & Deployment",
        "desc": "Cloud Run, Cloud Build vs Cloud Deploy, Application Integration, application testing strategies and Direct VPC egress.",
        "tags": ["Cloud Run", "Cloud Deploy", "Testing"],
    },
    {
        "id": "migrations-gke",
        "file": "Migrations_and_GKE_PCA_Quick_Revision.md",
        "group": "deep",
        "kicker": "Deep dive · GKE",
        "title": "Migrations, Resilience & GKE",
        "desc": "Migration Center, the 6 Rs and migration tooling, VMware Engine, backup & DR, GKE monitoring and HPA vs VPA.",
        "tags": ["Migration Center", "Backup & DR", "GKE"],
    },
    {
        "id": "security-data",
        "file": "Security_Compliance_Data_Storage_PCA_Quick_Revision.md",
        "group": "deep",
        "kicker": "Deep dive · Data",
        "title": "Security, Compliance & Data Storage",
        "desc": "Cloud KMS/HSM, VPC Service Controls, conditional IAM, AlloyDB, Filestore service tiers and Bigtable schema design.",
        "tags": ["Cloud KMS", "AlloyDB", "Bigtable"],
    },
]

GUIDE = {
    "file": "v6.1_pca_professional_cloud_architect_exam_guide_english.pdf",
    "title": "Professional Cloud Architect Exam Guide v6.1",
    "desc": "Google's exam guide: sections and weights, objectives, the current case-study list and the official preparation resources.",
    "pages": 7,
    "meta": "Official Google guide · English · v6.1",
}

CASES = [
    {
        "id": "altostrat",
        "file": "altostrat_media_case_study_english.pdf",
        "title": "Altostrat Media",
        "desc": "A media company modernizing content management and user engagement with Google Cloud's generative AI.",
        "pages": 3,
        "kicker": "Official case study 01 · Annotated",
    },
    {
        "id": "cymbal",
        "file": "Cymbal_retail_case_study_english.pdf",
        "title": "Cymbal Retail",
        "desc": "An online retailer with a large, fast-growing product catalogue spanning several retail sub-verticals.",
        "pages": 4,
        "kicker": "Official case study 02 · Annotated",
    },
    {
        "id": "ehr",
        "file": "ehr_healthcare_case_study_english.pdf",
        "title": "EHR Healthcare",
        "desc": "A healthcare SaaS provider serving multi-national medical offices, hospitals and insurance providers.",
        "pages": 2,
        "kicker": "Official case study 03 · Annotated",
    },
    {
        "id": "knightmotives",
        "file": "knightmotives_automotive_case_study_english.pdf",
        "title": "KnightMotives Automotive",
        "desc": "A car manufacturer modernizing the in-vehicle, shopping and service experience with AI across all models.",
        "pages": 3,
        "kicker": "Official case study 04 · Annotated",
    },
]


def count_headings(md: str) -> int:
    count = 0
    first_h1_skipped = False
    for line in md.splitlines():
        m = re.match(r"^(#{1,3})\s+\S", line)
        if not m:
            continue
        level = len(m.group(1))
        if level == 1:
            if not first_h1_skipped:
                first_h1_skipped = True
                continue
            count += 1
        else:
            count += 1
    return count


def clean_dashes(value):
    """Replace em dashes with small hyphens throughout the generated data."""
    if isinstance(value, str):
        return value.replace("\u2014", "-")
    if isinstance(value, list):
        return [clean_dashes(v) for v in value]
    if isinstance(value, dict):
        return {k: clean_dashes(v) for k, v in value.items()}
    return value


def main() -> None:
    notes = []
    for meta in NOTES:
        path = ROOT / meta["file"]
        if not path.exists():
            raise SystemExit(f"Missing note: {meta['file']}")
        content = path.read_text(encoding="utf-8-sig").replace("\r\n", "\n").strip() + "\n"
        words = len(re.findall(r"\b[\w'’-]+\b", content))
        entry = dict(meta)
        entry.update(
            {
                "words": words,
                "minutes": max(1, round(words / 220)),
                "topics": count_headings(content),
                "content": content,
            }
        )
        notes.append(entry)

    for item in [GUIDE, *CASES]:
        if not (ROOT / item["file"]).exists():
            raise SystemExit(f"Missing PDF: {item['file']}")

    data = {
        "generated": date.today().isoformat(),
        "notes": notes,
        "guide": GUIDE,
        "cases": CASES,
    }
    data = clean_dashes(data)

    OUT.parent.mkdir(parents=True, exist_ok=True)
    payload = json.dumps(data, ensure_ascii=False, indent=2).replace("</", "<\\/")
    OUT.write_text(
        "/* Auto-generated by tools/build_site_data.py - do not edit by hand. */\n"
        f"window.PCA_DATA = {payload};\n",
        encoding="utf-8",
    )
    print(f"Wrote {OUT.relative_to(ROOT)}: {len(notes)} notes, {len(CASES)} case studies")


if __name__ == "__main__":
    main()
