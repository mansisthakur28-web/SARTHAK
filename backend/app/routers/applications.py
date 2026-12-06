import os
import io
from pypdf import PdfReader
from PIL import Image, ImageDraw
try:
    import fitz
    FITZ_AVAILABLE = True
except Exception:
    FITZ_AVAILABLE = False
from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from fastapi.responses import Response
from sqlalchemy.orm import Session
from app.config import settings
from app.database import get_db
from app.models import (
    Application,
    ApplicationBaselineSnapshot,
    DocumentVersion,
    ExtractedField,
    Finding,
    RectificationRequest,
    AuditEvent,
    User,
)
from app.schemas import (
    ApplicationCreate,
    ApplicationOut,
    DocumentVersionOut,
    FindingOut,
    RectificationCreate,
    RectificationOut,
)
from app.auth import get_current_user, require_roles
from app.services.extraction import compute_sha256, extract_document, EXTRACTOR_VERSION
from app.services.evaluation import evaluate_application, get_checklist_status
from app.services.baseline_delta import compute_baseline_delta

router = APIRouter(prefix="/api/applications", tags=["applications"])


@router.get("", response_model=List[ApplicationOut])
def list_applications(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = db.query(Application)
    if current_user.role == "APPLICANT" and current_user.institution_id:
        q = q.filter(Application.institution_id == current_user.institution_id)
    return q.order_by(Application.created_at.desc()).all()


@router.post("", response_model=ApplicationOut)
def create_application(
    payload: ApplicationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("APPLICANT", "REVIEWER", "SYS_ADMIN")),
):
    app = Application(
        institution_id=payload.institution_id,
        campus_id=payload.campus_id,
        building_id=payload.building_id,
        category=payload.category,
        academic_year=payload.academic_year,
        requested_programme=payload.requested_programme,
        requested_intake=payload.requested_intake,
        declared_faculty_count=payload.declared_faculty_count,
        effective_period_start=payload.effective_period_start,
        effective_period_end=payload.effective_period_end,
        status="DRAFT",
        data_mode="SYNTHETIC",
        created_by=current_user.username,
    )
    db.add(app)
    db.flush()
    db.add(
        AuditEvent(
            actor=current_user.username,
            actor_role=current_user.role,
            action="CREATE_APPLICATION",
            entity_type="Application",
            entity_id=app.id,
            new_state={"category": app.category, "academic_year": app.academic_year},
            details=f"Created application {app.id}",
        )
    )
    db.commit()
    db.refresh(app)
    return app


@router.get("/{app_id}")
def get_application_detail(
    app_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    app = db.query(Application).filter(Application.id == app_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")

    docs = db.query(DocumentVersion).filter(DocumentVersion.application_id == app.id).order_by(DocumentVersion.uploaded_at.desc()).all()
    baseline = (
        db.query(ApplicationBaselineSnapshot)
        .filter(ApplicationBaselineSnapshot.institution_id == app.institution_id)
        .order_by(ApplicationBaselineSnapshot.created_at.desc())
        .first()
    )
    rectifications = db.query(RectificationRequest).filter(RectificationRequest.application_id == app.id).order_by(RectificationRequest.created_at.desc()).all()

    return {
        "application": ApplicationOut.model_validate(app),
        "institution_name": app.institution.name if app.institution else None,
        "campus_name": app.campus.name if app.campus else None,
        "building_name": app.building.name if app.building else None,
        "checklist": get_checklist_status(app, docs),
        "documents": [DocumentVersionOut.model_validate(d) for d in docs],
        "baseline": {
            "id": baseline.id,
            "baseline_type": baseline.baseline_type,
            "academic_year": baseline.academic_year,
            "programme": baseline.programme,
            "intake": baseline.intake,
            "faculty_count": baseline.faculty_count,
            "building_coverage": baseline.building_coverage,
        } if baseline else None,
        "rectifications": [RectificationOut.model_validate(r) for r in rectifications],
    }


@router.post("/{app_id}/documents", response_model=DocumentVersionOut)
async def upload_document(
    app_id: str,
    document_type: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("APPLICANT", "REVIEWER", "SYS_ADMIN")),
):
    app = db.query(Application).filter(Application.id == app_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")

    file_bytes = await file.read()
    sha256 = compute_sha256(file_bytes)

    # Immutable versioning: find prior current version of same document_type
    prev_doc = (
        db.query(DocumentVersion)
        .filter(
            DocumentVersion.application_id == app.id,
            DocumentVersion.document_type == document_type,
            DocumentVersion.is_current == True,
        )
        .first()
    )
    version_num = (prev_doc.version_number + 1) if prev_doc else 1
    if prev_doc:
        prev_doc.is_current = False

    safe_name = f"{app.id}_{document_type}_v{version_num}_{file.filename}"
    file_path = os.path.join(settings.UPLOAD_DIR, safe_name)
    with open(file_path, "wb") as f_out:
        f_out.write(file_bytes)

    mime_type = file.content_type or "application/pdf"
    ext_res = extract_document(file_bytes, mime_type, document_type)

    doc = DocumentVersion(
        application_id=app.id,
        document_type=document_type,
        version_number=version_num,
        original_filename=file.filename or safe_name,
        file_path=file_path,
        sha256_hash=sha256,
        mime_type=mime_type,
        file_size_bytes=len(file_bytes),
        extraction_method=ext_res["extraction_method"],
        extraction_confidence=ext_res["extraction_confidence"],
        extractor_version=EXTRACTOR_VERSION,
        is_current=True,
        supersedes_id=prev_doc.id if prev_doc else None,
        uploader=current_user.username,
        source_mode="SIMULATED",
    )
    db.add(doc)
    db.flush()

    for fld in ext_res["fields"]:
        db.add(
            ExtractedField(
                document_id=doc.id,
                field_name=fld["field_name"],
                raw_value=fld["raw_value"],
                normalized_value=fld["normalized_value"],
                page_number=fld["page_number"],
                bbox=fld["bbox"],
                confidence=fld["confidence"],
                extractor_version=fld["extractor_version"],
            )
        )

    # Link to any open rectification request for this document_type
    open_rect = (
        db.query(RectificationRequest)
        .filter(
            RectificationRequest.application_id == app.id,
            RectificationRequest.document_type == document_type,
            RectificationRequest.status == "OPEN",
        )
        .first()
    )
    if open_rect:
        open_rect.status = "RESUBMITTED"
        open_rect.new_document_version_id = doc.id
        open_rect.resolved_at = datetime.now(timezone.utc)

    db.add(
        AuditEvent(
            actor=current_user.username,
            actor_role=current_user.role,
            action="UPLOAD_DOCUMENT_VERSION",
            entity_type="DocumentVersion",
            entity_id=doc.id,
            new_state={"document_type": document_type, "version": version_num, "sha256": sha256},
            details=f"Uploaded {document_type} v{version_num} ({doc.original_filename})",
        )
    )
    db.commit()
    db.refresh(doc)
    return doc


@router.get("/{app_id}/documents/{doc_id}/page/{page_num}")
def get_document_page_image(
    app_id: str,
    doc_id: str,
    page_num: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = db.query(DocumentVersion).filter(DocumentVersion.id == doc_id, DocumentVersion.application_id == app_id).first()
    if not doc or not os.path.exists(doc.file_path):
        raise HTTPException(status_code=404, detail="Document file not found")

    if doc.mime_type.startswith("image/"):
        with open(doc.file_path, "rb") as f:
            return Response(content=f.read(), media_type=doc.mime_type)

    if FITZ_AVAILABLE:
        pdf = fitz.open(doc.file_path)
        if page_num < 1 or page_num > len(pdf):
            raise HTTPException(status_code=404, detail="Page number out of range")
        page = pdf[page_num - 1]
        pix = page.get_pixmap(dpi=150)
        return Response(content=pix.tobytes("png"), media_type="image/png")

    reader = PdfReader(doc.file_path)
    if page_num < 1 or page_num > len(reader.pages):
        raise HTTPException(status_code=404, detail="Page number out of range")
    text = reader.pages[page_num - 1].extract_text() or "[Scanned / No embedded text]"
    img = Image.new("RGB", (800, 1000), color=(255, 255, 255))
    draw = ImageDraw.Draw(img)
    draw.rectangle([20, 20, 780, 980], outline=(203, 213, 225), width=2)
    draw.text((40, 40), f"Document: {doc.original_filename} (Page {page_num})", fill=(15, 23, 42))
    y = 80
    for line in text.splitlines()[:35]:
        draw.text((40, y), line[:95], fill=(51, 65, 85))
        y += 22
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return Response(content=buf.getvalue(), media_type="image/png")


@router.post("/{app_id}/evaluate", response_model=List[FindingOut])
def run_evaluation(
    app_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("APPLICANT", "REVIEWER", "SYS_ADMIN")),
):
    app = db.query(Application).filter(Application.id == app_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    return evaluate_application(db, app, actor=current_user.username, actor_role=current_user.role)


@router.get("/{app_id}/findings", response_model=List[FindingOut])
def get_findings(
    app_id: str,
    include_history: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = db.query(Finding).filter(Finding.application_id == app_id)
    if not include_history:
        q = q.filter(Finding.is_active == True)
    return q.order_by(Finding.created_at.desc()).all()


@router.get("/{app_id}/baseline-delta")
def get_baseline_delta(
    app_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    app = db.query(Application).filter(Application.id == app_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    docs = db.query(DocumentVersion).filter(DocumentVersion.application_id == app.id).all()
    baseline = (
        db.query(ApplicationBaselineSnapshot)
        .filter(ApplicationBaselineSnapshot.institution_id == app.institution_id)
        .order_by(ApplicationBaselineSnapshot.created_at.desc())
        .first()
    )
    return compute_baseline_delta(app, baseline, docs)


@router.post("/{app_id}/rectifications", response_model=RectificationOut)
def request_rectification(
    app_id: str,
    payload: RectificationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("REVIEWER", "SYS_ADMIN")),
):
    app = db.query(Application).filter(Application.id == app_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")

    rect = RectificationRequest(
        application_id=app.id,
        finding_id=payload.finding_id,
        document_type=payload.document_type,
        reason=payload.reason,
        requested_by=current_user.username,
        status="OPEN",
    )
    db.add(rect)
    app.status = "CORRECTION_REQUESTED"
    db.add(
        AuditEvent(
            actor=current_user.username,
            actor_role=current_user.role,
            action="REQUEST_RECTIFICATION",
            entity_type="RectificationRequest",
            entity_id=app.id,
            new_state={"document_type": payload.document_type, "reason": payload.reason},
            details=f"Requested correction for {payload.document_type} on {app.id}",
        )
    )
    db.commit()
    db.refresh(rect)
    return rect


@router.get("/{app_id}/export")
def export_case_report(
    app_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    app = db.query(Application).filter(Application.id == app_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")

    docs = db.query(DocumentVersion).filter(DocumentVersion.application_id == app.id).all()
    findings = db.query(Finding).filter(Finding.application_id == app.id, Finding.is_active == True).all()
    audits = (
        db.query(AuditEvent)
        .filter(AuditEvent.entity_id.in_([app.id] + [d.id for d in docs] + [f.id for f in findings]))
        .order_by(AuditEvent.created_at.desc())
        .all()
    )

    return {
        "report_generated_at": datetime.now(timezone.utc).isoformat(),
        "software_version": settings.SOFTWARE_VERSION,
        "data_mode": app.data_mode,
        "disclaimer": "Preliminary scrutiny support only. Authorized officials retain all statutory and final approval decisions.",
        "application": ApplicationOut.model_validate(app),
        "institution": app.institution.name if app.institution else None,
        "evidence_register": [
            {
                "document_id": d.id,
                "document_type": d.document_type,
                "version": d.version_number,
                "is_current": d.is_current,
                "filename": d.original_filename,
                "sha256_hash": d.sha256_hash,
                "extraction_method": d.extraction_method,
                "extraction_confidence": d.extraction_confidence,
                "source_mode": d.source_mode,
            }
            for d in docs
        ],
        "finding_register": [FindingOut.model_validate(f) for f in findings],
        "audit_history": [
            {
                "id": a.id,
                "actor": a.actor,
                "actor_role": a.actor_role,
                "action": a.action,
                "entity_type": a.entity_type,
                "entity_id": a.entity_id,
                "details": a.details,
                "created_at": a.created_at.isoformat(),
            }
            for a in audits
        ],
    }
