# SARTHAK
### AI-Assisted Application Validation & Evidence Intelligence Platform

**Smart India Hackathon 2026 | Problem Statement: SIH26261**

SARTHAK is a web-based application validation and evidence intelligence platform designed to support the scrutiny of institutional applications submitted under AICTE-related approval processes.

The platform provides a structured workspace where applicants can submit applications and supporting documents, while authorised reviewers can examine extracted information, identify missing evidence, investigate inconsistencies, record review decisions, and generate traceable reports.

Instead of relying entirely on manual document-by-document checking, SARTHAK combines document processing, OCR-assisted information extraction, deterministic validation rules, evidence mapping, and human-led scrutiny in one application workflow.

> **Core idea:** Every finding should be traceable to its supporting document, extracted information, applicable validation rule, and reviewer decision.

---

## 1. The Problem

Institutional application scrutiny involves reviewing multiple documents, checking whether required evidence is available, comparing information across documents, and determining whether an application satisfies the applicable requirements.

This process can become difficult when:

- Applications contain multiple supporting documents.
- Documents are scanned or contain inconsistent formats.
- Required evidence is missing or incomplete.
- Institutional details differ across submitted documents.
- The applicable requirements depend on the institution, programme, campus, intake, or academic period.
- Reviewers need to explain why an application was flagged.
- Review decisions and corrections need to be recorded and traced.

SARTHAK aims to organise these activities into one structured digital workflow.

## 2. Objectives

- Centralise institutional applications and supporting documents.
- Extract useful information from uploaded documents.
- Support scanned PDFs through OCR.
- Identify missing documents and incomplete evidence.
- Compare relevant information across submitted documents.
- Evaluate applications against configurable validation rules.
- Link every finding to its supporting evidence.
- Allow authorised reviewers to record decisions and remarks.
- Maintain an auditable history of application activities.
- Generate structured review reports.

## 3. User Roles

SARTHAK is designed around role-based access control (RBAC), so users receive access according to their responsibilities.

| Role | Responsibilities |
|---|---|
| Applicant / Operator | Create applications, upload documents, review application status, and respond to correction requests. |
| Scrutiny Officer / Reviewer | Examine applications, inspect evidence, review findings, record remarks, and make scrutiny decisions. |
| Rule Administrator | Manage validation rules and their configuration, subject to the applicable permissions and approval workflow. |
| System Administrator | Manage system-level operations, user access, and platform configuration. |

Access to sensitive operations is intended to be controlled by the backend, not merely by hiding frontend buttons.

## 4. Website Modules

### 4.1 Overview Dashboard

The central workspace provides an overview of application activity and important operational information.

It is intended to help users understand the current application workload, identify items requiring attention, and navigate to the relevant modules.

### 4.2 Applications

The Applications module provides the primary workspace for institutional application records.

It supports the application lifecycle:

- Create and manage application records.
- View application details.
- Track the status of an application.
- Associate supporting documents with an application.
- Review application-level findings.
- Access the evidence and scrutiny workflow.

An application acts as the central record connecting its documents, extracted information, validation results, and review history.

### 4.3 Documents

The Documents module organises supporting documents submitted with applications.

The intended document workflow includes:

- Upload supporting files.
- Associate documents with the relevant application.
- Identify and categorise document types.
- Process PDF content for information extraction.
- Retain document references for evidence review.
- Make the relevant documents available to authorised users.

The original submitted document remains the source of evidence. Extracted information should not replace the original file.

### 4.4 Evidence Review

Evidence Review connects extracted information to the original submitted documents.

It helps reviewers understand:

- Which document supports a particular application claim.
- What information was extracted.
- Where the information appears in the document.
- Whether the extracted information is sufficiently reliable.
- Whether additional evidence or manual verification is required.

The purpose is to make validation explainable rather than presenting an unexplained pass/fail result.

### 4.5 Findings

The Findings module presents issues identified during application evaluation.

Examples include:

- Missing required documents.
- Incomplete supporting evidence.
- Expired or outdated documents.
- Conflicting institutional information.
- Programme or intake mismatches.
- Campus or building scope inconsistencies.
- Information requiring manual verification.

A useful finding should communicate:

1. What was identified.
2. Which document or evidence supports the observation.
3. Which validation rule was applied.
4. Why the application was flagged.
5. What action may be required next.

A finding is an indication for review, not automatic proof of fraud or non-compliance.

### 4.6 Reports

The Reports module is intended to consolidate application evaluation results into structured outputs.

Report contents may include:

- Application summary.
- Document and evidence register.
- Validation findings.
- Scope or consistency observations.
- Reviewer remarks and decisions.
- Application review history.

Reports should distinguish confirmed information, unresolved findings, and simulated or unavailable verification results.

### 4.7 Audit Trail

The Audit Trail provides traceability for important application and review activities.

Relevant events include:

- Application creation and updates.
- Document uploads.
- Processing and evaluation activities.
- Finding generation.
- Reviewer actions and remarks.
- Status changes.
- Report generation.

The audit history is intended to support accountability and help authorised users understand how an application reached its current review state.

### 4.8 Settings

The Settings module provides the application-level configuration and account-related workspace.

Its available controls depend on the authenticated user's role and permissions.

---

## 5. End-to-End Application Workflow

The core SARTHAK workflow follows these stages:

**1. Application Creation**

An applicant creates an institutional application and provides the relevant application information.

**2. Document Submission**

The applicant uploads the application form and supporting documents.

**3. Document Processing**

The backend processes uploaded files. Native PDF text extraction is used where available, with OCR as a fallback for scanned documents.

**4. Information Extraction**

Relevant fields are identified and organised into structured information. Where possible, extracted values retain references to their source document and page.

**5. Scope Resolution**

The system organises relevant application details, such as:

- Institution.
- Campus or site.
- Building or block.
- Programme.
- Intake.
- Applicable academic or approval period.

**6. Validation and Consistency Checks**

The validation engine evaluates available information against configured rules. It can identify missing evidence, applicable scope mismatches, and selected cross-document inconsistencies.

**7. Findings Generation**

The system presents observations with their reasons and supporting evidence references.

**8. Human Review**

An authorised reviewer examines the findings, checks the underlying documents, records remarks, and determines the appropriate review action.

**9. Report Generation**

A structured application review report can consolidate the evidence, findings, and review history.

**10. Audit and Traceability**

Important activities remain associated with the application so that its review history can be examined.

---

## 6. Document Processing and Validation Approach

SARTHAK separates document extraction from application validation.

### Document Processing

The processing pipeline is designed around two approaches:

- **Native PDF extraction:** Extract text directly from PDFs that contain machine-readable text.
- **OCR fallback:** Recognise text from scanned or image-based documents.

OCR output is treated as extracted information, not guaranteed truth. Low-confidence or ambiguous results should be sent for manual review.

### Deterministic Validation

The validation engine uses explicit rules to evaluate structured application information.

Examples of checks include:

- Required document availability.
- Document validity or expiry.
- Consistency between institutional details.
- Programme and intake applicability.
- Scope mismatches between application claims and supporting evidence.

Rules should be configurable and traceable to their applicable source and version.

### Human-in-the-Loop Review

SARTHAK is designed to assist scrutiny officers, not replace their judgement.

The system can highlight observations and organise evidence, but authorised human reviewers remain responsible for scrutiny decisions.

---

## 7. Technical Architecture

SARTHAK follows a frontend-backend architecture.

```text
                    SARTHAK WEB APPLICATION
                              |
                    React + TypeScript
                              |
                       REST API Layer
                              |
                      Python + FastAPI
                              |
             +----------------+----------------+
             |                |                |
       Authentication    Document         Validation
          & RBAC         Processing        & Rules
             |                |                |
             |           PDF / OCR             |
             |                |                |
             +----------------+----------------+
                              |
                         PostgreSQL
                              |
               Applications, Documents,
               Findings, Users and Events
```

### Frontend

- React
- TypeScript
- Vite

Responsible for the application interface, navigation, dashboards, document workflows, evidence review, and user interactions.

### Backend

- Python
- FastAPI

Responsible for API endpoints, authentication, role-based access control, application operations, document processing, and validation workflows.

### Database

- PostgreSQL 16

Used for structured application data, user information, document metadata, findings, and related records.

### Document Processing

- PDF text extraction.
- OCR fallback for scanned documents.
- Structured information extraction.
- Evidence references for review.

### Containerisation

- Docker.
- Docker Compose.

Used to organise the frontend, backend, and database services for local development and reproducible demonstrations.

---

## 8. Repository Structure

The repository is organised into separate frontend and backend applications.

```text
SARTHAK/
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── main.py
│   │
│   ├── tests/
│   ├── storage/
│   ├── requirements.txt
│   └── Dockerfile
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── Dockerfile
│
├── docker-compose.yml
├── .gitignore
└── README.md
```

*The directory tree above illustrates the logical organisation; individual filenames and subdirectories may differ between project revisions.*

---

## 9. Running the Project Locally

### Prerequisites

Install:

- Git
- Docker Desktop
- Docker Compose

### Step 1: Clone the repository

```bash
git clone https://github.com/mansisthakur28-web/SARTHAK.git
cd SARTHAK
```

### Step 2: Start the application

```bash
docker compose up --build
```

This builds and starts the configured services.

### Step 3: Open the application

| Service | Local URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:8000 |
| API Documentation | http://localhost:8000/docs |

Stop the running services with:

```bash
docker compose down
```

To stop the services and remove the development database volume:

```bash
docker compose down -v
```

**Warning:** The second command deletes the database volume and its stored development data.

---

## 10. Testing

Backend tests can be executed using:

```bash
docker compose run --rm backend pytest -v
```

Tests should cover:

- Authentication and authorisation.
- Role-based access restrictions.
- Application operations.
- Document upload and processing.
- Validation rule behaviour.
- Finding generation.
- Audit events.
- Invalid inputs and failure scenarios.

Only test results produced by the current codebase should be reported as verified.

---

## 11. Security and Data Handling

Because institutional applications may contain sensitive organisational and personal information, security is an important part of the system design.

SARTHAK is intended to incorporate:

- Role-based access control.
- Backend-side permission checks.
- Protected application and document access.
- Secure handling of authentication credentials.
- Input and file validation.
- Restricted document storage.
- Audit logging for important actions.
- Environment-based configuration for secrets.

Development credentials and placeholder secrets must never be reused in a production deployment. Real institutional documents should not be used in public demonstrations without proper authorisation.

---

## 12. Current Scope and Limitations

SARTHAK is a Smart India Hackathon project prototype associated with Problem Statement 26261.

It should not be represented as an officially commissioned, approved, or integrated AICTE platform.

The following distinctions are important:

- OCR extracts text; it does not independently establish document authenticity.
- A validation finding does not automatically establish fraud.
- Rule-based checks are only as reliable as their source, applicability, and implementation.
- External issuer verification requires an authorised and operational integration.
- Simulated verification must be clearly distinguished from live verification.
- Human scrutiny remains necessary for ambiguous or high-impact findings.
- Production deployment requires further security, privacy, performance, and domain validation.

The project should demonstrate its implemented workflows honestly and identify incomplete or simulated features clearly.

---

## 13. Project Vision

SARTHAK aims to make institutional application scrutiny more structured, explainable, and traceable.

By bringing application management, document processing, evidence mapping, validation, reviewer decisions, and audit history into one workspace, the platform seeks to reduce fragmented manual work and provide a clearer basis for application review.

**SARTHAK — From document submission to evidence-linked scrutiny.**

---

## 14. Repository

**GitHub:** https://github.com/mansisthakur28-web/SARTHAK

**Project:** SARTHAK  
**Hackathon:** Smart India Hackathon 2026  
**Problem Statement:** SIH26261
