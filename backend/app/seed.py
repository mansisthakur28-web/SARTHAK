import io
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from sqlalchemy.orm import Session
from app.models import (
    User,
    Institution,
    CampusSite,
    BuildingBlock,
    Programme,
    ApplicationBaselineSnapshot,
    Rule,
    RuleVersion,
    SystemSetting,
)
from app.auth import hash_password


def make_synthetic_pdf(lines: list[str]) -> bytes:
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    y = 780
    c.setFont("Helvetica", 11)
    for line in lines:
        c.drawString(50, y, line)
        y -= 22
    c.save()
    return buf.getvalue()


def seed_database(db: Session):
    if db.query(User).first():
        return

    # 1. Institution, Campus, Buildings, Programme
    inst = Institution(
        id="inst_demo_01",
        code="AICTE-1-99001122",
        name="National Institute of Engineering & Technology",
        normalized_name="NATIONAL INSTITUTE OF ENGINEERING & TECHNOLOGY",
        state="Maharashtra",
    )
    db.add(inst)
    db.flush()

    campus = CampusSite(
        id="camp_demo_01",
        institution_id=inst.id,
        code="MAIN",
        name="Main Campus Pune",
        address="Survey No. 42, Pune",
    )
    db.add(campus)
    db.flush()

    bldg_a = BuildingBlock(
        id="bldg_a",
        campus_id=campus.id,
        code="BLK-A",
        name="Building A",
        area_sqm=4500.0,
    )
    bldg_b = BuildingBlock(
        id="bldg_b",
        campus_id=campus.id,
        code="BLK-B",
        name="Building B",
        area_sqm=3200.0,
    )
    db.add_all([bldg_a, bldg_b])

    prog = Programme(
        id="prog_cse",
        institution_id=inst.id,
        code="CSE",
        name="B.Tech Computer Science and Engineering",
        level="UG",
        approved_intake=120,
    )
    db.add(prog)

    # 2. Synthetic Baseline Snapshot
    baseline = ApplicationBaselineSnapshot(
        id="base_demo_01",
        institution_id=inst.id,
        academic_year="2025-26",
        baseline_type="SYNTHETIC",
        programme="B.Tech Computer Science and Engineering",
        intake=120,
        faculty_count=24,
        campus_coverage="Main Campus Pune",
        building_coverage="Building A",
        certificate_valid_until="2026-03-31",
    )
    db.add(baseline)

    # 3. Four Role Users
    users = [
        User(
            username="applicant",
            full_name="Dr. Asha Kulkarni (Applicant)",
            email="applicant@niet.edu.in",
            hashed_password=hash_password("applicant123"),
            role="APPLICANT",
            institution_id=inst.id,
        ),
        User(
            username="reviewer",
            full_name="Rajesh Sharma (Scrutiny Officer)",
            email="reviewer@aicte-scrutiny.gov.in",
            hashed_password=hash_password("reviewer123"),
            role="REVIEWER",
        ),
        User(
            username="ruleadmin",
            full_name="Prof. Meera Nair (Rule Admin)",
            email="ruleadmin@aicte-scrutiny.gov.in",
            hashed_password=hash_password("ruleadmin123"),
            role="RULE_ADMIN",
        ),
        User(
            username="sysadmin",
            full_name="Vikram Patel (System Admin)",
            email="sysadmin@aicte-scrutiny.gov.in",
            hashed_password=hash_password("sysadmin123"),
            role="SYS_ADMIN",
        ),
    ]
    db.add_all(users)

    # 4. System Settings
    db.add_all([
        SystemSetting(key="retention_days", value="365", description="Document & audit retention period in days"),
        SystemSetting(key="data_mode", value="SYNTHETIC / SIMULATED DEMO", description="Current environment data mode"),
        SystemSetting(key="backup_schedule", value="DAILY_0200_UTC", description="Automated PostgreSQL & storage backup schedule"),
    ])

    # 5. Deterministic Rules (labelled SYNTHETIC / UNVERIFIED)
    rules_data = [
        ("CHK-001", "Mandatory Packet Completeness", "Verify all category-required documents are present.", "ALL", "ALL", "Clause 2.1", "p. 14", ["FIRE_NOC", "AFFILIATION_CERT", "FACULTY_ROSTER"], ["institution"]),
        ("FIRE-001", "Fire Safety NOC Building & Period Scope", "Fire NOC must cover the exact requested building and effective period.", "ALL", "ALL", "Clause 4.3.2", "p. 48", ["FIRE_NOC"], ["institution", "campus", "building", "effective_period"]),
        ("AFF-001", "University Affiliation Programme & Intake Scope", "Affiliation must cover requested programme, intake, and academic cycle.", "ALL", "ALL", "Clause 3.1.4", "p. 29", ["AFFILIATION_CERT"], ["institution", "programme", "intake", "effective_period"]),
        ("CON-001", "Cross-Record Faculty & Intake Consistency", "Declared faculty count and intake must align with roster and baseline.", "ALL", "ALL", "Clause 5.2", "p. 62", ["FACULTY_ROSTER"], ["institution"]),
    ]
    for code, title, desc, cat, ay, clause, page, req_ev, req_dims in rules_data:
        r = Rule(
            rule_code=code,
            title=title,
            description=desc,
            application_category=cat,
            academic_year=ay,
            owner="ruleadmin",
        )
        db.add(r)
        db.flush()
        rv = RuleVersion(
            rule_id=r.id,
            version_number=1,
            source_organization="AICTE Approval Process Handbook (Synthetic Demo)",
            exact_clause=clause,
            clause_page=page,
            verification_status="SYNTHETIC",
            effective_from="2025-04-01",
            effective_to="2027-03-31",
            severity="HIGH",
            required_evidence_types=req_ev,
            deterministic_condition={"required_dimensions": req_dims},
            expected_outcome="SUPPORTED",
            lifecycle_state="PUBLISHED",
            rationale="Initial seeded synthetic rule for MVP scrutiny.",
            approved_by="ruleadmin",
        )
        db.add(rv)

    db.commit()
