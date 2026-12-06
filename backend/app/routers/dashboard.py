from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.config import settings
from app.models import Application, Finding, Institution, AuditEvent, User
from app.auth import get_current_user

router = APIRouter(prefix="/api", tags=["dashboard"])


@router.get("/dashboard/summary")
def get_dashboard_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    apps = db.query(Application).all()
    active_findings = db.query(Finding).filter(Finding.is_active == True).all()

    by_stage = {}
    for a in apps:
        by_stage[a.status] = by_stage.get(a.status, 0) + 1

    open_deficiencies = [
        f for f in active_findings
        if f.status in ("MISSING", "OUT-OF-SCOPE", "CONTRADICTION", "EXPIRED / INVALID PERIOD")
    ]
    human_review_queue = [
        f for f in active_findings
        if f.status in ("HUMAN REVIEW", "UNREADABLE / REVIEW", "POTENTIAL REUSE")
    ]
    source_warnings = [
        f for f in active_findings
        if f.status == "SOURCE NOT VERIFIED"
    ]

    recent_audits = db.query(AuditEvent).order_by(AuditEvent.created_at.desc()).limit(10).all()

    return {
        "software_version": settings.SOFTWARE_VERSION,
        "data_mode": settings.DATA_MODE,
        "total_applications": len(apps),
        "applications_by_stage": by_stage,
        "open_deficiencies_count": len(open_deficiencies),
        "human_review_queue_count": len(human_review_queue),
        "source_status_warnings_count": len(source_warnings),
        "recent_activity": [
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
            for a in recent_audits
        ],
    }


@router.get("/institutions")
def list_institutions(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    insts = db.query(Institution).all()
    return [
        {
            "id": i.id,
            "code": i.code,
            "name": i.name,
            "state": i.state,
            "campuses": [
                {
                    "id": c.id,
                    "code": c.code,
                    "name": c.name,
                    "buildings": [{"id": b.id, "code": b.code, "name": b.name} for b in c.buildings],
                }
                for c in i.campuses
            ],
            "programmes": [
                {"id": p.id, "code": p.code, "name": p.name, "level": p.level, "approved_intake": p.approved_intake}
                for p in i.programmes
            ],
        }
        for i in insts
    ]
