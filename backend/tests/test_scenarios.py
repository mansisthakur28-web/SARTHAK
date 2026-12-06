import io
from PIL import Image
from app.seed import make_synthetic_pdf
from tests.conftest import get_token


def _create_app(client, headers, building_id="bldg_a", intake=120, faculty=24, category="EXTENSION_OF_APPROVAL"):
    res = client.post(
        "/api/applications",
        headers=headers,
        json={
            "institution_id": "inst_demo_01",
            "campus_id": "camp_demo_01",
            "building_id": building_id,
            "category": category,
            "academic_year": "2026-27",
            "requested_programme": "B.Tech Computer Science and Engineering",
            "requested_intake": intake,
            "declared_faculty_count": faculty,
            "effective_period_start": "2026-04-01",
            "effective_period_end": "2027-03-31",
        },
    )
    assert res.status_code == 200
    return res.json()["id"]


def _upload_pdf(client, headers, app_id, doc_type, filename, lines):
    pdf_bytes = make_synthetic_pdf(lines)
    res = client.post(
        f"/api/applications/{app_id}/documents",
        headers=headers,
        data={"document_type": doc_type},
        files={"file": (filename, io.BytesIO(pdf_bytes), "application/pdf")},
    )
    assert res.status_code == 200
    return res.json()


def test_scenario_1_supported_positive_control(client):
    token = get_token(client, "applicant", "applicant123")
    headers = {"Authorization": f"Bearer {token}"}
    app_id = _create_app(client, headers, building_id="bldg_a", intake=120, faculty=24)

    _upload_pdf(client, headers, app_id, "FIRE_NOC", "fire_noc_bldg_a.pdf", [
        "Institution: National Institute of Engineering & Technology",
        "Campus: Main Campus Pune",
        "Building: Building A",
        "Valid From: 2026-01-01",
        "Valid Until: 2027-06-30",
    ])
    _upload_pdf(client, headers, app_id, "AFFILIATION_CERT", "affiliation_cse.pdf", [
        "Institution: National Institute of Engineering & Technology",
        "Programme: B.Tech Computer Science and Engineering",
        "Intake: 120",
        "Valid From: 2026-04-01",
        "Valid Until: 2027-03-31",
    ])
    _upload_pdf(client, headers, app_id, "FACULTY_ROSTER", "faculty_roster.pdf", [
        "Institution: National Institute of Engineering & Technology",
        "Faculty Count: 24",
    ])

    ev = client.post(f"/api/applications/{app_id}/evaluate", headers=headers)
    assert ev.status_code == 200
    findings = ev.json()
    statuses = [f["status"] for f in findings]
    assert "SUPPORTED" in statuses
    assert "OUT-OF-SCOPE" not in statuses
    assert "CONTRADICTION" not in statuses


def test_scenario_2_wrong_building_out_of_scope(client):
    token = get_token(client, "applicant", "applicant123")
    headers = {"Authorization": f"Bearer {token}"}
    app_id = _create_app(client, headers, building_id="bldg_b")

    _upload_pdf(client, headers, app_id, "FIRE_NOC", "fire_noc_bldg_a.pdf", [
        "Institution: National Institute of Engineering & Technology",
        "Campus: Main Campus Pune",
        "Building: Building A",
        "Valid From: 2026-01-01",
        "Valid Until: 2027-06-30",
    ])

    ev = client.post(f"/api/applications/{app_id}/evaluate", headers=headers)
    assert ev.status_code == 200
    findings = ev.json()
    fire_f = next(f for f in findings if "Fire Safety NOC" in f["title"])
    assert fire_f["status"] == "OUT-OF-SCOPE"
    assert "building" in fire_f["scope_comparison"]["mismatching_fields"]


def test_scenario_3_and_4_intake_and_faculty_contradiction(client):
    token = get_token(client, "applicant", "applicant123")
    headers = {"Authorization": f"Bearer {token}"}
    app_id = _create_app(client, headers, intake=180, faculty=30)

    _upload_pdf(client, headers, app_id, "AFFILIATION_CERT", "affiliation_120.pdf", [
        "Institution: National Institute of Engineering & Technology",
        "Programme: B.Tech Computer Science and Engineering",
        "Intake: 120",
        "Valid From: 2026-04-01",
        "Valid Until: 2027-03-31",
    ])
    _upload_pdf(client, headers, app_id, "FACULTY_ROSTER", "roster_24.pdf", [
        "Institution: National Institute of Engineering & Technology",
        "Faculty Count: 24",
    ])

    ev = client.post(f"/api/applications/{app_id}/evaluate", headers=headers)
    assert ev.status_code == 200
    statuses = [f["status"] for f in ev.json()]
    assert "OUT-OF-SCOPE" in statuses
    assert "CONTRADICTION" in statuses


def test_scenario_5_potential_reuse_different_filename(client):
    token = get_token(client, "applicant", "applicant123")
    headers = {"Authorization": f"Bearer {token}"}
    app1 = _create_app(client, headers)
    app2 = _create_app(client, headers)

    lines = [
        "Institution: National Institute of Engineering & Technology",
        "Faculty Count: 24",
    ]
    _upload_pdf(client, headers, app1, "FACULTY_ROSTER", "roster_original.pdf", lines)
    _upload_pdf(client, headers, app2, "FACULTY_ROSTER", "roster_renamed_copy.pdf", lines)

    ev = client.post(f"/api/applications/{app2}/evaluate", headers=headers)
    assert ev.status_code == 200
    assert any(f["status"] == "POTENTIAL REUSE" for f in ev.json())


def test_scenario_7_and_8_issuer_unavailable_and_unreadable_expiry(client):
    token = get_token(client, "applicant", "applicant123")
    headers = {"Authorization": f"Bearer {token}"}
    app_id = _create_app(client, headers)

    _upload_pdf(client, headers, app_id, "FIRE_NOC", "fire_noc_unverified.pdf", [
        "Institution: National Institute of Engineering & Technology",
        "Campus: Main Campus Pune",
        "Building: Building A",
        "Valid From: 2026-01-01",
        "Valid Until: 2027-06-30",
    ])
    _upload_pdf(client, headers, app_id, "AFFILIATION_CERT", "affiliation_blurry.pdf", [
        "Institution: National Institute of Engineering & Technology",
        "Programme: B.Tech Computer Science and Engineering",
        "Intake: 120",
        "Valid Until: UNREADABLE",
    ])

    ev = client.post(f"/api/applications/{app_id}/evaluate", headers=headers)
    assert ev.status_code == 200
    statuses = [f["status"] for f in ev.json()]
    assert "SOURCE NOT VERIFIED" in statuses
    assert "UNREADABLE / REVIEW" in statuses


def test_scenario_10_correction_versioning_and_export(client):
    app_token = get_token(client, "applicant", "applicant123")
    rev_token = get_token(client, "reviewer", "reviewer123")
    app_headers = {"Authorization": f"Bearer {app_token}"}
    rev_headers = {"Authorization": f"Bearer {rev_token}"}

    app_id = _create_app(client, app_headers, building_id="bldg_b")
    _upload_pdf(client, app_headers, app_id, "FIRE_NOC", "fire_noc_wrong_bldg.pdf", [
        "Institution: National Institute of Engineering & Technology",
        "Campus: Main Campus Pune",
        "Building: Building A",
        "Valid From: 2026-01-01",
        "Valid Until: 2027-06-30",
    ])
    ev1 = client.post(f"/api/applications/{app_id}/evaluate", headers=app_headers).json()
    fire_f = next(f for f in ev1 if "Fire Safety NOC" in f["title"])
    assert fire_f["status"] == "OUT-OF-SCOPE"

    # Reviewer requests rectification & records decision
    dec = client.post(
        f"/api/findings/{fire_f['id']}/decision",
        headers=rev_headers,
        json={"decision": "REQUEST_CORRECTION", "rationale": "NOC covers Building A, need Building B."},
    )
    assert dec.status_code == 200

    rect = client.post(
        f"/api/applications/{app_id}/rectifications",
        headers=rev_headers,
        json={"finding_id": fire_f["id"], "document_type": "FIRE_NOC", "reason": "Upload Building B Fire NOC"},
    )
    assert rect.status_code == 200

    # Applicant uploads corrected version (v2)
    doc_v2 = _upload_pdf(client, app_headers, app_id, "FIRE_NOC", "fire_noc_bldg_b.pdf", [
        "Institution: National Institute of Engineering & Technology",
        "Campus: Main Campus Pune",
        "Building: Building B",
        "Valid From: 2026-01-01",
        "Valid Until: 2027-06-30",
    ])
    assert doc_v2["version_number"] == 2

    ev2 = client.post(f"/api/applications/{app_id}/evaluate", headers=app_headers).json()
    fire_f2 = next(f for f in ev2 if "Fire Safety NOC" in f["title"])
    assert fire_f2["status"] == "SUPPORTED"

    # Export
    exp = client.get(f"/api/applications/{app_id}/export", headers=rev_headers)
    assert exp.status_code == 200
    assert len(exp.json()["evidence_register"]) == 2  # Both v1 and v2 preserved!


def test_scenario_11_infra_image_without_scale(client):
    token = get_token(client, "applicant", "applicant123")
    headers = {"Authorization": f"Bearer {token}"}
    app_id = _create_app(client, headers, category="NEW_PROGRAMME")

    img = Image.new("RGB", (400, 300), color=(240, 240, 240))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)

    res = client.post(
        f"/api/applications/{app_id}/documents",
        headers=headers,
        data={"document_type": "INFRA_IMAGE"},
        files={"file": ("classroom.png", buf, "image/png")},
    )
    assert res.status_code == 200

    ev = client.post(f"/api/applications/{app_id}/evaluate", headers=headers).json()
    assert any(f["status"] == "HUMAN REVIEW" and "Scale" in f["title"] for f in ev)


def test_rbac_and_rule_replay(client):
    app_token = get_token(client, "applicant", "applicant123")
    rule_token = get_token(client, "ruleadmin", "ruleadmin123")

    # Applicant cannot access admin users or create rules
    r1 = client.get("/api/admin/users", headers={"Authorization": f"Bearer {app_token}"})
    assert r1.status_code == 403

    # Rule admin can replay
    rules = client.get("/api/rules", headers={"Authorization": f"Bearer {rule_token}"}).json()
    assert len(rules) >= 1
    rule = rules[0]
    ver_id = rule["versions"][0]["id"]
    replay = client.post(
        f"/api/rules/{rule['id']}/replay",
        headers={"Authorization": f"Bearer {rule_token}"},
        json={"candidate_version_id": ver_id},
    )
    assert replay.status_code == 200
    assert "total_cases" in replay.json()
