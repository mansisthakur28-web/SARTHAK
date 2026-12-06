from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Finding, ReviewDecision, AuditEvent, User
from app.schemas import FindingDecisionCreate, ReviewDecisionOut
from app.auth import require_roles

router = APIRouter(prefix="/api/findings", tags=["findings"])


@router.post("/{finding_id}/decision", response_model=ReviewDecisionOut)
def record_finding_decision(
    finding_id: str,
    payload: FindingDecisionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("REVIEWER", "SYS_ADMIN")),
):
    finding = db.query(Finding).filter(Finding.id == finding_id).first()
    if not finding:
        raise HTTPException(status_code=404, detail="Finding not found")

    if payload.decision not in ("ACCEPT", "REJECT", "REQUEST_CORRECTION", "ESCALATE"):
        raise HTTPException(status_code=400, detail="Invalid decision type")

    dec = ReviewDecision(
        finding_id=finding.id,
        decision=payload.decision,
        rationale=payload.rationale,
        actor=current_user.username,
        actor_role=current_user.role,
    )
    db.add(dec)

    if payload.decision == "ESCALATE":
        finding.application.status = "ESCALATED"
    elif payload.decision == "REQUEST_CORRECTION":
        finding.application.status = "CORRECTION_REQUESTED"

    db.add(
        AuditEvent(
            actor=current_user.username,
            actor_role=current_user.role,
            action="RECORD_REVIEW_DECISION",
            entity_type="Finding",
            entity_id=finding.id,
            new_state={"decision": payload.decision, "rationale": payload.rationale},
            details=f"Reviewer recorded {payload.decision} on finding {finding.id}",
        )
    )
    db.commit()
    db.refresh(dec)
    return dec
