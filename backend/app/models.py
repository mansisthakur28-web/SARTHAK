import uuid
from datetime import datetime, timezone
from sqlalchemy import (
    Column,
    String,
    Integer,
    Float,
    Boolean,
    DateTime,
    Text,
    ForeignKey,
    JSON,
)
from sqlalchemy.orm import relationship
from app.database import Base


def utcnow():
    return datetime.now(timezone.utc)


def gen_id(prefix: str = "") -> str:
    uid = uuid.uuid4().hex[:12]
    return f"{prefix}_{uid}" if prefix else uid


class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, default=lambda: gen_id("usr"))
    username = Column(String, unique=True, nullable=False, index=True)
    full_name = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(String, nullable=False)  # APPLICANT, REVIEWER, RULE_ADMIN, SYS_ADMIN
    institution_id = Column(String, ForeignKey("institutions.id"), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=utcnow)


class SystemSetting(Base):
    __tablename__ = "system_settings"

    key = Column(String, primary_key=True)
    value = Column(String, nullable=False)
    description = Column(String, nullable=True)
    updated_by = Column(String, nullable=True)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)


class Institution(Base):
    __tablename__ = "institutions"

    id = Column(String, primary_key=True, default=lambda: gen_id("inst"))
    code = Column(String, unique=True, nullable=False, index=True)
    name = Column(String, nullable=False)
    normalized_name = Column(String, nullable=False, index=True)
    state = Column(String, nullable=False)
    created_at = Column(DateTime, default=utcnow)

    campuses = relationship("CampusSite", back_populates="institution")
    programmes = relationship("Programme", back_populates="institution")


class CampusSite(Base):
    __tablename__ = "campus_sites"

    id = Column(String, primary_key=True, default=lambda: gen_id("camp"))
    institution_id = Column(String, ForeignKey("institutions.id"), nullable=False)
    code = Column(String, nullable=False)
    name = Column(String, nullable=False)
    address = Column(String, nullable=True)

    institution = relationship("Institution", back_populates="campuses")
    buildings = relationship("BuildingBlock", back_populates="campus")


class BuildingBlock(Base):
    __tablename__ = "building_blocks"

    id = Column(String, primary_key=True, default=lambda: gen_id("bldg"))
    campus_id = Column(String, ForeignKey("campus_sites.id"), nullable=False)
    code = Column(String, nullable=False)
    name = Column(String, nullable=False)
    area_sqm = Column(Float, nullable=True)

    campus = relationship("CampusSite", back_populates="buildings")


class Programme(Base):
    __tablename__ = "programmes"

    id = Column(String, primary_key=True, default=lambda: gen_id("prog"))
    institution_id = Column(String, ForeignKey("institutions.id"), nullable=False)
    code = Column(String, nullable=False)
    name = Column(String, nullable=False)
    level = Column(String, nullable=False)  # UG, PG, DIPLOMA
    approved_intake = Column(Integer, nullable=False, default=60)

    institution = relationship("Institution", back_populates="programmes")


class Application(Base):
    __tablename__ = "applications"

    id = Column(String, primary_key=True, default=lambda: gen_id("app"))
    institution_id = Column(String, ForeignKey("institutions.id"), nullable=False)
    campus_id = Column(String, ForeignKey("campus_sites.id"), nullable=True)
    building_id = Column(String, ForeignKey("building_blocks.id"), nullable=True)
    category = Column(String, nullable=False)  # e.g., EXTENSION_OF_APPROVAL, NEW_PROGRAMME, INCREASE_IN_INTAKE
    academic_year = Column(String, nullable=False)  # e.g., 2026-27
    requested_programme = Column(String, nullable=False)
    requested_intake = Column(Integer, nullable=False)
    declared_faculty_count = Column(Integer, nullable=False, default=0)
    effective_period_start = Column(String, nullable=False)
    effective_period_end = Column(String, nullable=False)
    status = Column(String, default="DRAFT")  # DRAFT, IN_SCRUTINY, CORRECTION_REQUESTED, ESCALATED, REVIEWED
    data_mode = Column(String, default="SYNTHETIC")  # LIVE_AUTHORIZED, SYNTHETIC, UNAVAILABLE
    created_by = Column(String, nullable=False)
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    institution = relationship("Institution")
    campus = relationship("CampusSite")
    building = relationship("BuildingBlock")
    documents = relationship("DocumentVersion", back_populates="application", order_by="DocumentVersion.uploaded_at")
    scope_claims = relationship("ScopeClaim", back_populates="application")
    findings = relationship("Finding", back_populates="application")
    baselines = relationship("ApplicationBaselineSnapshot", back_populates="application")
    rectifications = relationship("RectificationRequest", back_populates="application")


class ApplicationBaselineSnapshot(Base):
    __tablename__ = "application_baseline_snapshots"

    id = Column(String, primary_key=True, default=lambda: gen_id("base"))
    application_id = Column(String, ForeignKey("applications.id"), nullable=True)
    institution_id = Column(String, ForeignKey("institutions.id"), nullable=False)
    academic_year = Column(String, nullable=False)
    baseline_type = Column(String, nullable=False, default="SYNTHETIC")  # AUTHORIZED, SYNTHETIC, UNAVAILABLE
    programme = Column(String, nullable=False)
    intake = Column(Integer, nullable=False)
    faculty_count = Column(Integer, nullable=False)
    campus_coverage = Column(String, nullable=False)
    building_coverage = Column(String, nullable=False)
    certificate_valid_until = Column(String, nullable=True)
    snapshot_data = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=utcnow)

    application = relationship("Application", back_populates="baselines")


class DocumentVersion(Base):
    __tablename__ = "document_versions"

    id = Column(String, primary_key=True, default=lambda: gen_id("doc"))
    application_id = Column(String, ForeignKey("applications.id"), nullable=False)
    document_type = Column(String, nullable=False)  # FIRE_NOC, AFFILIATION_CERT, FACULTY_ROSTER, INFRA_IMAGE, BUILDING_PLAN
    version_number = Column(Integer, nullable=False, default=1)
    original_filename = Column(String, nullable=False)
    file_path = Column(String, nullable=False)
    sha256_hash = Column(String, nullable=False, index=True)
    mime_type = Column(String, nullable=False, default="application/pdf")
    file_size_bytes = Column(Integer, nullable=False, default=0)
    extraction_method = Column(String, nullable=True)  # NATIVE_PDF, OCR_FALLBACK, IMAGE_METADATA
    extraction_confidence = Column(Float, nullable=True)
    extractor_version = Column(String, nullable=True)
    is_current = Column(Boolean, default=True)
    supersedes_id = Column(String, ForeignKey("document_versions.id"), nullable=True)
    uploader = Column(String, nullable=False)
    uploaded_at = Column(DateTime, default=utcnow)
    source_mode = Column(String, default="SIMULATED")  # LIVE_AUTHORIZED, SIMULATED, NOT_CHECKED, UNAVAILABLE

    application = relationship("Application", back_populates="documents")
    extracted_fields = relationship("ExtractedField", back_populates="document")


class ExtractedField(Base):
    __tablename__ = "extracted_fields"

    id = Column(String, primary_key=True, default=lambda: gen_id("fld"))
    document_id = Column(String, ForeignKey("document_versions.id"), nullable=False)
    field_name = Column(String, nullable=False)
    raw_value = Column(Text, nullable=True)
    normalized_value = Column(Text, nullable=True)
    page_number = Column(Integer, nullable=False, default=1)
    bbox = Column(JSON, nullable=True)  # [x0, y0, x1, y1]
    confidence = Column(Float, nullable=False, default=1.0)
    extractor_version = Column(String, nullable=False, default="pymupdf-1.25.1")

    document = relationship("DocumentVersion", back_populates="extracted_fields")


class ScopeClaim(Base):
    __tablename__ = "scope_claims"

    id = Column(String, primary_key=True, default=lambda: gen_id("clm"))
    application_id = Column(String, ForeignKey("applications.id"), nullable=False)
    claim_type = Column(String, nullable=False)  # FIRE_SAFETY, AFFILIATION, FACULTY_STRENGTH, INFRASTRUCTURE
    requested_institution = Column(String, nullable=False)
    requested_campus = Column(String, nullable=True)
    requested_building = Column(String, nullable=True)
    requested_programme = Column(String, nullable=True)
    requested_intake = Column(Integer, nullable=True)
    requested_period_start = Column(String, nullable=True)
    requested_period_end = Column(String, nullable=True)

    application = relationship("Application", back_populates="scope_claims")


class Rule(Base):
    __tablename__ = "rules"

    id = Column(String, primary_key=True, default=lambda: gen_id("rul"))
    rule_code = Column(String, unique=True, nullable=False, index=True)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    application_category = Column(String, nullable=False)
    academic_year = Column(String, nullable=False)
    owner = Column(String, nullable=False)
    created_at = Column(DateTime, default=utcnow)

    versions = relationship("RuleVersion", back_populates="rule", order_by="RuleVersion.version_number")


class RuleVersion(Base):
    __tablename__ = "rule_versions"

    id = Column(String, primary_key=True, default=lambda: gen_id("rver"))
    rule_id = Column(String, ForeignKey("rules.id"), nullable=False)
    version_number = Column(Integer, nullable=False, default=1)
    source_organization = Column(String, nullable=False, default="AICTE (Draft/Synthetic)")
    source_url_or_artifact = Column(String, nullable=True)
    exact_clause = Column(String, nullable=False)
    clause_page = Column(String, nullable=True)
    source_retrieval_date = Column(String, nullable=True)
    verification_status = Column(String, nullable=False, default="UNVERIFIED")  # VERIFIED, SYNTHETIC, UNVERIFIED
    effective_from = Column(String, nullable=False)
    effective_to = Column(String, nullable=False)
    severity = Column(String, nullable=False, default="HIGH")  # CRITICAL, HIGH, MEDIUM, LOW
    required_evidence_types = Column(JSON, nullable=False, default=list)
    applicability_conditions = Column(JSON, nullable=False, default=dict)
    deterministic_condition = Column(JSON, nullable=False, default=dict)
    expected_outcome = Column(String, nullable=False, default="SUPPORTED")
    lifecycle_state = Column(String, nullable=False, default="DRAFT")  # DRAFT, SIMULATED, REVIEWED, APPROVED, PUBLISHED, SUPERSEDED
    rationale = Column(Text, nullable=True)
    approved_by = Column(String, nullable=True)
    approved_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=utcnow)

    rule = relationship("Rule", back_populates="versions")


class Finding(Base):
    __tablename__ = "findings"

    id = Column(String, primary_key=True, default=lambda: gen_id("fnd"))
    application_id = Column(String, ForeignKey("applications.id"), nullable=False)
    claim_id = Column(String, ForeignKey("scope_claims.id"), nullable=True)
    document_id = Column(String, ForeignKey("document_versions.id"), nullable=True)
    rule_version_id = Column(String, ForeignKey("rule_versions.id"), nullable=True)
    evaluation_run_id = Column(String, nullable=False, index=True)
    status = Column(String, nullable=False)  # SUPPORTED, MISSING, OUT-OF-SCOPE, CONTRADICTION, EXPIRED / INVALID PERIOD, POTENTIAL REUSE, SOURCE NOT VERIFIED, UNREADABLE / REVIEW, HUMAN REVIEW
    severity = Column(String, nullable=False, default="HIGH")
    title = Column(String, nullable=False)
    reason = Column(Text, nullable=False)
    scope_comparison = Column(JSON, nullable=True)
    source_links = Column(JSON, nullable=True)
    uncertainty = Column(String, nullable=True)
    recommended_action = Column(String, nullable=False)
    software_version = Column(String, nullable=False)
    data_mode = Column(String, nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=utcnow)

    application = relationship("Application", back_populates="findings")
    rule_version = relationship("RuleVersion")
    decisions = relationship("ReviewDecision", back_populates="finding")


class VerificationAttempt(Base):
    __tablename__ = "verification_attempts"

    id = Column(String, primary_key=True, default=lambda: gen_id("ver"))
    document_id = Column(String, ForeignKey("document_versions.id"), nullable=False)
    issuer_name = Column(String, nullable=False)
    adapter_name = Column(String, nullable=False)
    status = Column(String, nullable=False)  # SIMULATED, UNAVAILABLE, NOT_CHECKED
    response_payload = Column(JSON, nullable=True)
    attempted_at = Column(DateTime, default=utcnow)


class ReviewDecision(Base):
    __tablename__ = "review_decisions"

    id = Column(String, primary_key=True, default=lambda: gen_id("dec"))
    finding_id = Column(String, ForeignKey("findings.id"), nullable=False)
    decision = Column(String, nullable=False)  # ACCEPT, REJECT, REQUEST_CORRECTION, ESCALATE
    rationale = Column(Text, nullable=False)
    actor = Column(String, nullable=False)
    actor_role = Column(String, nullable=False)
    created_at = Column(DateTime, default=utcnow)

    finding = relationship("Finding", back_populates="decisions")


class RectificationRequest(Base):
    __tablename__ = "rectification_requests"

    id = Column(String, primary_key=True, default=lambda: gen_id("rect"))
    application_id = Column(String, ForeignKey("applications.id"), nullable=False)
    finding_id = Column(String, ForeignKey("findings.id"), nullable=True)
    document_type = Column(String, nullable=False)
    reason = Column(Text, nullable=False)
    requested_by = Column(String, nullable=False)
    status = Column(String, default="OPEN")  # OPEN, RESUBMITTED, RESOLVED
    new_document_version_id = Column(String, ForeignKey("document_versions.id"), nullable=True)
    created_at = Column(DateTime, default=utcnow)
    resolved_at = Column(DateTime, nullable=True)

    application = relationship("Application", back_populates="rectifications")


class AuditEvent(Base):
    __tablename__ = "audit_events"

    id = Column(String, primary_key=True, default=lambda: gen_id("aud"))
    actor = Column(String, nullable=False)
    actor_role = Column(String, nullable=False)
    action = Column(String, nullable=False)
    entity_type = Column(String, nullable=False)
    entity_id = Column(String, nullable=False)
    previous_state = Column(JSON, nullable=True)
    new_state = Column(JSON, nullable=True)
    details = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utcnow)
