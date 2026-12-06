import uuid
from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from app.config import settings
from app.models import (
    Application,
    ApplicationBaselineSnapshot,
    DocumentVersion,
    Finding,
    Rule,
    RuleVersion,
    AuditEvent,
)
from app.services.scope_resolver import resolve_scope
from app.services.consistency import check_cross_record_consistency
from app.services.reuse_triage import check_reuse_and_anomalies
from app.services.verification import verify_issuer_with_adapter


REQUIRED_DOCS_BY_CATEGORY = {
    "EXTENSION_OF_APPROVAL": ["FIRE_NOC", "AFFILIATION_CERT", "FACULTY_ROSTER"],
    "NEW_PROGRAMME": ["FIRE_NOC", "AFFILIATION_CERT", "FACULTY_ROSTER", "INFRA_IMAGE"],
    "INCREASE_IN_INTAKE": ["FIRE_NOC", "AFFILIATION_CERT", "FACULTY_ROSTER"],
}


def get_checklist_status(app: Application, docs: List[DocumentVersion]) -> List[Dict[str, Any]]:
    required = REQUIRED_DOCS_BY_CATEGORY.get(app.category, ["FIRE_NOC", "AFFILIATION_CERT", "FACULTY_ROSTER"])
    current_by_type = {d.document_type: d for d in docs if d.is_current}
    checklist = []
    for doc_type in required:
        d = current_by_type.get(doc_type)
        checklist.append({
            "document_type": doc_type,
            "required": True,
            "present": d is not None,
            "document_id": d.id if d else None,
            "version_number": d.version_number if d else None,
            "filename": d.original_filename if d else None,
        })
    return checklist


def _get_published_rule_version(db: Session, category: str, academic_year: str, rule_code_prefix: str) -> Optional[RuleVersion]:
    rule = (
        db.query(Rule)
        .filter(
            Rule.application_category.in_([category, "ALL"]),
            Rule.academic_year.in_([academic_year, "ALL"]),
            Rule.rule_code.like(f"{rule_code_prefix}%"),
        )
        .first()
    )
    if not rule:
        return None
    return (
        db.query(RuleVersion)
        .filter(RuleVersion.rule_id == rule.id, RuleVersion.lifecycle_state == "PUBLISHED")
        .order_by(RuleVersion.version_number.desc())
        .first()
    )


def evaluate_application(
    db: Session,
    app: Application,
    actor: str = "system",
    actor_role: str = "SYSTEM",
    rule_version_override: Optional[RuleVersion] = None,
) -> List[Finding]:
    """
    Run full deterministic evaluation on an application.
    Preserves historical findings by marking previous active findings inactive.
    """
    run_id = f"run_{uuid.uuid4().hex[:10]}"

    # Mark previous active findings inactive (never overwrite/delete history)
    db.query(Finding).filter(Finding.application_id == app.id, Finding.is_active == True).update({"is_active": False})

    docs = db.query(DocumentVersion).filter(DocumentVersion.application_id == app.id, DocumentVersion.is_current == True).all()
    baseline = (
        db.query(ApplicationBaselineSnapshot)
        .filter(ApplicationBaselineSnapshot.institution_id == app.institution_id)
        .order_by(ApplicationBaselineSnapshot.created_at.desc())
        .first()
    )

    requested_scope = {
        "institution": app.institution.name if app.institution else "",
        "campus": app.campus.name if app.campus else "",
        "building": app.building.name if app.building else "",
        "programme": app.requested_programme,
        "intake": app.requested_intake,
        "period_start": app.effective_period_start,
        "period_end": app.effective_period_end,
    }

    new_findings: List[Finding] = []
    checklist = get_checklist_status(app, docs)

    # 1. Missing required documents
    for item in checklist:
        if not item["present"]:
            rv = rule_version_override or _get_published_rule_version(db, app.category, app.academic_year, "CHK")
            f = Finding(
                application_id=app.id,
                rule_version_id=rv.id if rv else None,
                evaluation_run_id=run_id,
                status="MISSING",
                severity="CRITICAL",
                title=f"Missing Required Document: {item['document_type']}",
                reason=f"Required document '{item['document_type']}' for category '{app.category}' ({app.academic_year}) is absent.",
                recommended_action=f"Upload a valid {item['document_type']} document.",
                software_version=settings.SOFTWARE_VERSION,
                data_mode=app.data_mode,
            )
            db.add(f)
            new_findings.append(f)

    # 2. Per-document extraction quality, issuer verification, and scope resolution
    for doc in docs:
        fmap = {fld.field_name: fld.normalized_value for fld in doc.extracted_fields}

        # Extraction quality check
        low_conf_fields = [fld.field_name for fld in doc.extracted_fields if fld.confidence < 0.5]
        if (doc.extraction_confidence is not None and doc.extraction_confidence < 0.5) or low_conf_fields:
            f = Finding(
                application_id=app.id,
                document_id=doc.id,
                evaluation_run_id=run_id,
                status="UNREADABLE / REVIEW",
                severity="HIGH",
                title=f"Unreadable or Low-Confidence Extraction ({doc.document_type})",
                reason=f"Extraction confidence ({doc.extraction_confidence}) is insufficient or fields {low_conf_fields} are unreadable.",
                source_links={"document_id": doc.id, "filename": doc.original_filename, "low_confidence_fields": low_conf_fields},
                uncertainty="OCR/extraction quality too low for automated determination.",
                recommended_action="Route to human reviewer or request a clearer digital PDF.",
                software_version=settings.SOFTWARE_VERSION,
                data_mode=app.data_mode,
            )
            db.add(f)
            new_findings.append(f)
            continue

        # Infrastructure image scale check (Scenario 11)
        if doc.document_type == "INFRA_IMAGE" and fmap.get("scale_reference") == "MISSING":
            f = Finding(
                application_id=app.id,
                document_id=doc.id,
                evaluation_run_id=run_id,
                status="HUMAN REVIEW",
                severity="MEDIUM",
                title="Infrastructure Image Lacks Scale / Reference",
                reason="Uploaded infrastructure image does not contain a calibration scale or reference. No measured-area assurance can be made.",
                source_links={"document_id": doc.id, "filename": doc.original_filename},
                uncertainty="No scale reference present in image metadata.",
                recommended_action="Request calibrated architectural/floor-plan evidence or route to human review.",
                software_version=settings.SOFTWARE_VERSION,
                data_mode=app.data_mode,
            )
            db.add(f)
            new_findings.append(f)
            continue

        # Issuer verification adapter
        ver_attempt = verify_issuer_with_adapter(db, doc)
        if ver_attempt.status == "UNAVAILABLE":
            f = Finding(
                application_id=app.id,
                document_id=doc.id,
                evaluation_run_id=run_id,
                status="SOURCE NOT VERIFIED",
                severity="HIGH",
                title=f"Issuer Verification Unavailable ({doc.document_type})",
                reason=f"Issuer lookup for '{doc.original_filename}' returned UNAVAILABLE. Cannot silently pass.",
                source_links={"document_id": doc.id, "verification_status": ver_attempt.status},
                uncertainty="External issuer portal unavailable.",
                recommended_action="Verify certificate manually with issuing authority.",
                software_version=settings.SOFTWARE_VERSION,
                data_mode=app.data_mode,
            )
            db.add(f)
            new_findings.append(f)

        # Scope Resolution (Module C)
        if doc.document_type == "FIRE_NOC":
            rv = rule_version_override or _get_published_rule_version(db, app.category, app.academic_year, "FIRE")
            scope_res = resolve_scope(
                requested_scope,
                fmap,
                required_dimensions=["institution", "campus", "building", "effective_period"],
            )
            f = Finding(
                application_id=app.id,
                document_id=doc.id,
                rule_version_id=rv.id if rv else None,
                evaluation_run_id=run_id,
                status=scope_res["status"],
                severity="HIGH" if scope_res["status"] != "SUPPORTED" else "LOW",
                title=f"Fire Safety NOC Scope Check ({doc.original_filename})",
                reason=scope_res["explanation"],
                scope_comparison=scope_res,
                source_links={"document_id": doc.id, "filename": doc.original_filename, "issuer_mode": ver_attempt.status},
                uncertainty=f"Unknown fields: {scope_res['unknown_fields']}" if scope_res["unknown_fields"] else None,
                recommended_action="Proceed to reviewer sign-off" if scope_res["status"] == "SUPPORTED" else "Request building-specific valid Fire NOC or human review.",
                software_version=settings.SOFTWARE_VERSION,
                data_mode=app.data_mode,
            )
            db.add(f)
            new_findings.append(f)

        elif doc.document_type == "AFFILIATION_CERT":
            rv = rule_version_override or _get_published_rule_version(db, app.category, app.academic_year, "AFF")
            scope_res = resolve_scope(
                requested_scope,
                fmap,
                required_dimensions=["institution", "programme", "intake", "effective_period"],
            )
            f = Finding(
                application_id=app.id,
                document_id=doc.id,
                rule_version_id=rv.id if rv else None,
                evaluation_run_id=run_id,
                status=scope_res["status"],
                severity="HIGH" if scope_res["status"] != "SUPPORTED" else "LOW",
                title=f"Affiliation Scope & Intake Check ({doc.original_filename})",
                reason=scope_res["explanation"],
                scope_comparison=scope_res,
                source_links={"document_id": doc.id, "filename": doc.original_filename, "issuer_mode": ver_attempt.status},
                uncertainty=f"Unknown fields: {scope_res['unknown_fields']}" if scope_res["unknown_fields"] else None,
                recommended_action="Proceed to reviewer sign-off" if scope_res["status"] == "SUPPORTED" else "Request affiliation covering requested programme and intake.",
                software_version=settings.SOFTWARE_VERSION,
                data_mode=app.data_mode,
            )
            db.add(f)
            new_findings.append(f)

    # 3. Cross-record consistency (Module D)
    for c in check_cross_record_consistency(app, docs, baseline):
        rv = rule_version_override or _get_published_rule_version(db, app.category, app.academic_year, "CON")
        f = Finding(
            application_id=app.id,
            document_id=c.get("document_id"),
            rule_version_id=rv.id if rv else None,
            evaluation_run_id=run_id,
            status=c["status"],
            severity=c["severity"],
            title=c["title"],
            reason=c["reason"],
            source_links=c["source_links"],
            recommended_action=c["recommended_action"],
            software_version=settings.SOFTWARE_VERSION,
            data_mode=app.data_mode,
        )
        db.add(f)
        new_findings.append(f)

    # 4. Reuse & anomaly triage (Module F)
    for r in check_reuse_and_anomalies(db, app, docs):
        f = Finding(
            application_id=app.id,
            document_id=r.get("document_id"),
            evaluation_run_id=run_id,
            status=r["status"],
            severity=r["severity"],
            title=r["title"],
            reason=r["reason"],
            source_links=r["source_links"],
            recommended_action=r["recommended_action"],
            software_version=settings.SOFTWARE_VERSION,
            data_mode=app.data_mode,
        )
        db.add(f)
        new_findings.append(f)

    app.status = "IN_SCRUTINY"
    db.add(
        AuditEvent(
            actor=actor,
            actor_role=actor_role,
            action="EVALUATE_APPLICATION",
            entity_type="Application",
            entity_id=app.id,
            new_state={"evaluation_run_id": run_id, "finding_count": len(new_findings)},
            details=f"Evaluated application {app.id} with {len(new_findings)} findings.",
        )
    )
    db.commit()
    for f in new_findings:
        db.refresh(f)
    return new_findings
