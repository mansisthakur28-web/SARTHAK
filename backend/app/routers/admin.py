from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import User, SystemSetting, AuditEvent
from app.schemas import UserOut, UserCreate, AuditEventOut
from app.auth import require_roles, hash_password

router = APIRouter(prefix="/api/admin", tags=["admin"])


@router.get("/users", response_model=List[UserOut])
def list_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("SYS_ADMIN")),
):
    return db.query(User).all()


@router.post("/users", response_model=UserOut)
def create_user(
    payload: UserCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("SYS_ADMIN")),
):
    if db.query(User).filter(User.username == payload.username).first():
        raise HTTPException(status_code=400, detail="Username already exists")
    u = User(
        username=payload.username,
        full_name=payload.full_name,
        email=payload.email,
        hashed_password=hash_password(payload.password),
        role=payload.role,
        institution_id=payload.institution_id,
    )
    db.add(u)
    db.add(
        AuditEvent(
            actor=current_user.username,
            actor_role=current_user.role,
            action="CREATE_USER",
            entity_type="User",
            entity_id=payload.username,
            new_state={"role": payload.role},
            details=f"Created user {payload.username} with role {payload.role}",
        )
    )
    db.commit()
    db.refresh(u)
    return u


@router.get("/settings")
def get_settings(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("SYS_ADMIN")),
):
    return db.query(SystemSetting).all()


@router.put("/settings/{key}")
def update_setting(
    key: str,
    value: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("SYS_ADMIN")),
):
    s = db.query(SystemSetting).filter(SystemSetting.key == key).first()
    if not s:
        s = SystemSetting(key=key, value=value, updated_by=current_user.username)
        db.add(s)
    else:
        s.value = value
        s.updated_by = current_user.username
    db.add(
        AuditEvent(
            actor=current_user.username,
            actor_role=current_user.role,
            action="UPDATE_SYSTEM_SETTING",
            entity_type="SystemSetting",
            entity_id=key,
            new_state={"value": value},
            details=f"Updated setting {key}={value}",
        )
    )
    db.commit()
    return {"key": s.key, "value": s.value}


@router.get("/audit-logs", response_model=List[AuditEventOut])
def get_audit_logs(
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("SYS_ADMIN", "REVIEWER")),
):
    return db.query(AuditEvent).order_by(AuditEvent.created_at.desc()).limit(limit).all()
