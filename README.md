# SCOPE-AICTE — Scope-Linked Compliance & Evidence Engine
**SIH 2026 | Problem Statement 26261**

SCOPE-AICTE is a scope-aware, evidence-linked pre-scrutiny workspace for AICTE institutional applications.

## Quick Start (Docker Compose)
```bash
docker compose up --build
```
- **Frontend:** http://localhost:5173
- **Backend API Docs:** http://localhost:8000/docs

## Demo Accounts
- **Applicant / Operator:** `applicant` / `applicant123`
- **Scrutiny Officer / Reviewer:** `reviewer` / `reviewer123`
- **Rule Administrator:** `ruleadmin` / `ruleadmin123`
- **System Administrator:** `sysadmin` / `sysadmin123`

## Running Evaluation & RBAC Tests
```bash
docker compose run --rm backend pytest -v
```
