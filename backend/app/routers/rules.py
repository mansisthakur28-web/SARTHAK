from datetime import datetime, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Rule, RuleVersion, Application, Finding, AuditEvent, User
from app.schemas import RuleCreate, RuleOut, RuleVersionCreate, RuleVersionOut, RuleReplayRequest
from app.auth import get_current_user, require_roles
from app.services.scope_resolver import resolve_scope

router = APIRouter(prefix="/api/rules", tags=["rules"])


@router.get("", response_model=List[RuleOut])
def list_rules(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return db.query(Rule).order_by(Rule.created_at.desc()).all()


@router.post("", response_model=RuleOut)
def create_rule(
    payload: RuleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("RULE_ADMIN", "SYS_ADMIN")),
):
    rule = Rule(
        rule_code=payload.rule_code,
        title=payload.title,
        description=payload.description,
        application_category=payload.application_category,
        academic_year=payload.academic_year,
        owner=current_user.username,
    )
    db.add(rule)
    db.flush()

    iv = payload.initial_version
    ver = RuleVersion(
        rule_id=rule.id,
        version_number=1,
        source_organization=iv.source_organization,
        source_url_or_artifact=iv.source_url_or_artifact,
        exact_clause=iv.exact_clause,
        clause_page=iv.clause_page,
        source_retrieval_date=iv.source_retrieval_date,
        verification_status=iv.verification_status,
        effective_from=iv.effective_from,
        effective_to=iv.effective_to,
        severity=iv.severity,
        required_evidence_types=iv.required_evidence_types,
        applicability_conditions=iv.applicability_conditions,
        deterministic_condition=iv.deterministic_condition,
        expected_outcome=iv.expected_outcome,
        lifecycle_state="DRAFT",
        rationale=iv.rationale,
    )
    db.add(ver)
    db.add(
        AuditEvent(
            actor=current_user.username,
            actor_role=current_user.role,
            action="CREATE_RULE",
            entity_type="Rule",
            entity_id=rule.id,
            new_state={"rule_code": rule.rule_code, "version": 1},
            details=f"Created rule {rule.rule_code}",
        )
    )
    db.commit()
    db.refresh(rule)
    return rule


@router.post("/{rule_id}/versions", response_model=RuleVersionOut)
def add_candidate_version(
    rule_id: str,
    payload: RuleVersionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("RULE_ADMIN", "SYS_ADMIN")),
):
    rule = db.query(Rule).filter(Rule.id == rule_id).first()
    if not rule:
        raise HTTPException(status_code=404, detail="Rule not found")

    max_v = max([v.version_number for v in rule.versions], default=0)
    ver = RuleVersion(
        rule_id=rule.id,
        version_number=max_v + 1,
        source_organization=payload.source_organization,
        source_url_or_artifact=payload.source_url_or_artifact,
        exact_clause=payload.exact_clause,
        clause_page=payload.clause_page,
        source_retrieval_date=payload.source_retrieval_date,
        verification_status=payload.verification_status,
        effective_from=payload.effective_from,
        effective_to=payload.effective_to,
        severity=payload.severity,
        required_evidence_types=payload.required_evidence_types,
        applicability_conditions=payload.applicability_conditions,
        deterministic_condition=payload.deterministic_condition,
        expected_outcome=payload.expected_outcome,
        lifecycle_state="DRAFT",
        rationale=payload.rationale,
    )
    db.add(ver)
    db.commit()
    db.refresh(ver)
    return ver


@router.post("/{rule_id}/versions/{ver_id}/transition", response_model=RuleVersionOut)
def transition_rule_version(
    rule_id: str,
    ver_id: str,
    target_state: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("RULE_ADMIN", "SYS_ADMIN")),
):
    ver = db.query(RuleVersion).filter(RuleVersion.id == ver_id, RuleVersion.rule_id == rule_id).first()
    if not ver:
        raise HTTPException(status_code=404, detail="Rule version not found")

    valid_states = ("DRAFT", "SIMULATED", "REVIEWED", "APPROVED", "PUBLISHED", "SUPERSEDED")
    if target_state not in valid_states:
        raise HTTPException(status_code=400, detail=f"Invalid target_state. Must be one of {valid_states}")

    prev_state = ver.lifecycle_state
    if target_state == "PUBLISHED":
        # Supersede any currently published version of this rule
        db.query(RuleVersion).filter(
            RuleVersion.rule_id == rule_id,
            RuleVersion.lifecycle_state == "PUBLISHED",
        ).update({"lifecycle_state": "SUPERSEDED"})
        ver.approved_by = current_user.username
        ver.approved_at = datetime.now(timezone.utc)

    ver.lifecycle_state = target_state
    db.add(
        AuditEvent(
            actor=current_user.username,
            actor_role=current_user.role,
            action="RULE_LIFECYCLE_TRANSITION",
            entity_type="RuleVersion",
            entity_id=ver.id,
            previous_state={"lifecycle_state": prev_state},
            new_state={"lifecycle_state": target_state},
            details=f"Transitioned {rule_id} v{ver.version_number} from {prev_state} to {target_state}",
        )
    )
    db.commit()
    db.refresh(ver)
    return ver


@router.post("/{rule_id}/replay")
def replay_rule_change(
    rule_id: str,
    payload: RuleReplayRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("RULE_ADMIN", "SYS_ADMIN")),
):
    """
    Evaluate a candidate rule version against all existing applications without overwriting historical outcomes.
    Returns unchanged, changed, newly unresolved, and human-review cases.
    """
    rule = db.query(Rule).filter(Rule.id == rule_id).first()
    if not rule:
        raise HTTPException(status_code=404, detail="Rule not found")

    cand = db.query(RuleVersion).filter(RuleVersion.id == payload.candidate_version_id, RuleVersion.rule_id == rule_id).first()
    if not cand:
        raise HTTPException(status_code=404, detail="Candidate rule version not found")

    apps = db.query(Application).all()
    unchanged = []
    changed = []
    newly_unresolved = []
    human_review = []

    req_dims = cand.deterministic_condition.get("required_dimensions", ["institution", "campus", "building", "effective_period"])
    min_intake = cand.deterministic_condition.get("min_intake")

    for app in apps:
        # Only apps matching category & academic year are affected
        applies = (rule.application_category in (app.category, "ALL")) and (rule.academic_year in (app.academic_year, "ALL"))
        old_findings = db.query(Finding).filter(Finding.application_id == app.id, Finding.is_active == True).all()
        old_statuses = [f.status for f in old_findings]
        old_summary = old_statuses[0] if old_statuses else "NONE"

        if not applies:
            unchanged.append({"application_id": app.id, "category": app.category, "old_status": old_summary, "new_status": old_summary, "reason": "Rule not applicable to category/year"})
            continue

        # Simulate candidate rule evaluation
        new_status = old_summary
        if min_intake and app.requested_intake > int(min_intake):
            new_status = "OUT-OF-SCOPE"
        elif cand.required_evidence_types:
            present_types = {d.document_type for d in app.documents if d.is_current}
            missing = [t for t in cand.required_evidence_types if t not in present_types]
            if missing:
                new_status = "MISSING"
            else:
                # Check scope on first matching doc
                doc = next((d for d in app.documents if d.is_current and d.document_type in cand.required_evidence_types), None)
                if doc:
                    fmap = {fld.field_name: fld.normalized_value for fld in doc.extracted_fields}
                    sres = resolve_scope(
                        {
                            "institution": app.institution.name if app.institution else "",
                            "campus": app.campus.name if app.campus else "",
                            "building": app.building.name if app.building else "",
                            "programme": app.requested_programme,
                            "intake": app.requested_intake,
                            "period_start": app.effective_period_start,
                            "period_end": app.effective_period_end,
                        },
                        fmap,
                        required_dimensions=req_dims,
                    )
                    new_status = sres["status"]

        item = {
            "application_id": app.id,
            "category": app.category,
            "old_status": old_summary,
            "new_status": new_status,
        }
        if new_status == old_summary:
            unchanged.append(item)
        else:
            changed.append(item)
            if new_status in ("MISSING", "OUT-OF-SCOPE", "CONTRADICTION"):
                newly_unresolved.append(item)
            if new_status in ("HUMAN REVIEW", "UNREADABLE / REVIEW"):
                human_review.append(item)

    cand.lifecycle_state = "SIMULATED"
    db.add(
        AuditEvent(
            actor=current_user.username,
            actor_role=current_user.role,
            action="RULE_REPLAY",
            entity_type="RuleVersion",
            entity_id=cand.id,
            new_state={"unchanged": len(unchanged), "changed": len(changed)},
            details=f"Replayed rule {rule.rule_code} v{cand.version_number} across {len(apps)} applications.",
        )
    )
    db.commit()

    return {
        "rule_id": rule.id,
        "rule_code": rule.rule_code,
        "candidate_version_id": cand.id,
        "candidate_version_number": cand.version_number,
        "total_cases": len(apps),
        "unchanged_count": len(unchanged),
        "changed_count": len(changed),
        "newly_unresolved_count": len(newly_unresolved),
        "human_review_count": len(human_review),
        "unchanged": unchanged,
        "changed": changed,
        "newly_unresolved": newly_unresolved,
        "human_review": human_review,
    }
