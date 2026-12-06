from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field


class LoginRequest(BaseModel):
    username: str
    password: str


class UserOut(BaseModel):
    id: str
    username: str
    full_name: str
    email: str
    role: str
    institution_id: Optional[str] = None
    is_active: bool

    class Config:
        from_attributes = True


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class UserCreate(BaseModel):
    username: str
    full_name: str
    email: str
    password: str
    role: str
    institution_id: Optional[str] = None


class ApplicationCreate(BaseModel):
    institution_id: str
    campus_id: Optional[str] = None
    building_id: Optional[str] = None
    category: str
    academic_year: str
    requested_programme: str
    requested_intake: int = Field(gt=0)
    declared_faculty_count: int = Field(ge=0)
    effective_period_start: str
    effective_period_end: str


class ApplicationOut(BaseModel):
    id: str
    institution_id: str
    campus_id: Optional[str] = None
    building_id: Optional[str] = None
    category: str
    academic_year: str
    requested_programme: str
    requested_intake: int
    declared_faculty_count: int
    effective_period_start: str
    effective_period_end: str
    status: str
    data_mode: str
    created_by: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ExtractedFieldOut(BaseModel):
    id: str
    document_id: str
    field_name: str
    raw_value: Optional[str] = None
    normalized_value: Optional[str] = None
    page_number: int
    bbox: Optional[List[float]] = None
    confidence: float
    extractor_version: str

    class Config:
        from_attributes = True


class DocumentVersionOut(BaseModel):
    id: str
    application_id: str
    document_type: str
    version_number: int
    original_filename: str
    sha256_hash: str
    mime_type: str
    file_size_bytes: int
    extraction_method: Optional[str] = None
    extraction_confidence: Optional[float] = None
    extractor_version: Optional[str] = None
    is_current: bool
    supersedes_id: Optional[str] = None
    uploader: str
    uploaded_at: datetime
    source_mode: str
    extracted_fields: List[ExtractedFieldOut] = []

    class Config:
        from_attributes = True


class FindingDecisionCreate(BaseModel):
    decision: str  # ACCEPT, REJECT, REQUEST_CORRECTION, ESCALATE
    rationale: str = Field(min_length=3)


class ReviewDecisionOut(BaseModel):
    id: str
    finding_id: str
    decision: str
    rationale: str
    actor: str
    actor_role: str
    created_at: datetime

    class Config:
        from_attributes = True


class FindingOut(BaseModel):
    id: str
    application_id: str
    claim_id: Optional[str] = None
    document_id: Optional[str] = None
    rule_version_id: Optional[str] = None
    evaluation_run_id: str
    status: str
    severity: str
    title: str
    reason: str
    scope_comparison: Optional[Dict[str, Any]] = None
    source_links: Optional[Dict[str, Any]] = None
    uncertainty: Optional[str] = None
    recommended_action: str
    software_version: str
    data_mode: str
    is_active: bool
    created_at: datetime
    decisions: List[ReviewDecisionOut] = []

    class Config:
        from_attributes = True


class RectificationCreate(BaseModel):
    finding_id: Optional[str] = None
    document_type: str
    reason: str = Field(min_length=3)


class RectificationOut(BaseModel):
    id: str
    application_id: str
    finding_id: Optional[str] = None
    document_type: str
    reason: str
    requested_by: str
    status: str
    new_document_version_id: Optional[str] = None
    created_at: datetime
    resolved_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class RuleVersionCreate(BaseModel):
    source_organization: str = "AICTE (Draft/Synthetic)"
    source_url_or_artifact: Optional[str] = None
    exact_clause: str
    clause_page: Optional[str] = None
    source_retrieval_date: Optional[str] = None
    verification_status: str = "UNVERIFIED"
    effective_from: str
    effective_to: str
    severity: str = "HIGH"
    required_evidence_types: List[str] = []
    applicability_conditions: Dict[str, Any] = {}
    deterministic_condition: Dict[str, Any] = {}
    expected_outcome: str = "SUPPORTED"
    rationale: Optional[str] = None


class RuleCreate(BaseModel):
    rule_code: str
    title: str
    description: str
    application_category: str
    academic_year: str
    initial_version: RuleVersionCreate


class RuleVersionOut(BaseModel):
    id: str
    rule_id: str
    version_number: int
    source_organization: str
    source_url_or_artifact: Optional[str] = None
    exact_clause: str
    clause_page: Optional[str] = None
    source_retrieval_date: Optional[str] = None
    verification_status: str
    effective_from: str
    effective_to: str
    severity: str
    required_evidence_types: List[str]
    applicability_conditions: Dict[str, Any]
    deterministic_condition: Dict[str, Any]
    expected_outcome: str
    lifecycle_state: str
    rationale: Optional[str] = None
    approved_by: Optional[str] = None
    approved_at: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True


class RuleOut(BaseModel):
    id: str
    rule_code: str
    title: str
    description: str
    application_category: str
    academic_year: str
    owner: str
    created_at: datetime
    versions: List[RuleVersionOut] = []

    class Config:
        from_attributes = True


class RuleReplayRequest(BaseModel):
    candidate_version_id: str


class AuditEventOut(BaseModel):
    id: str
    actor: str
    actor_role: str
    action: str
    entity_type: str
    entity_id: str
    previous_state: Optional[Dict[str, Any]] = None
    new_state: Optional[Dict[str, Any]] = None
    details: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True
