from typing import Dict, Any, List, Optional
from app.models import Application, ApplicationBaselineSnapshot, DocumentVersion


def check_cross_record_consistency(
    app: Application,
    docs: List[DocumentVersion],
    baseline: Optional[ApplicationBaselineSnapshot],
) -> List[Dict[str, Any]]:
    """
    Compare application declarations, extracted document fields, and available baseline.
    Generates field-level contradictions with source-to-source links.
    """
    contradictions: List[Dict[str, Any]] = []

    # Collect extracted fields by doc type
    doc_fields: Dict[str, Dict[str, Any]] = {}
    for d in docs:
        if not d.is_current:
            continue
        fmap = {f.field_name: f.normalized_value for f in d.extracted_fields}
        doc_fields[d.document_type] = {"doc": d, "fields": fmap}

    # 1. Faculty count consistency: Declared vs Faculty Roster vs Baseline
    roster = doc_fields.get("FACULTY_ROSTER")
    if roster and "faculty_count" in roster["fields"]:
        ev_faculty_str = roster["fields"]["faculty_count"]
        if str(ev_faculty_str).isdigit():
            ev_faculty = int(ev_faculty_str)
            if ev_faculty != app.declared_faculty_count:
                contradictions.append({
                    "field": "faculty_count",
                    "status": "CONTRADICTION",
                    "severity": "HIGH",
                    "title": "Declared Faculty Count Contradicts Faculty Roster",
                    "reason": (
                        f"Application declares {app.declared_faculty_count} faculty, "
                        f"but Faculty Roster ({roster['doc'].original_filename}) records {ev_faculty}."
                        + (f" Baseline ({baseline.baseline_type}) records {baseline.faculty_count}." if baseline else "")
                    ),
                    "document_id": roster["doc"].id,
                    "source_links": {
                        "declared": app.declared_faculty_count,
                        "roster_extracted": ev_faculty,
                        "baseline": baseline.faculty_count if baseline else None,
                        "document_id": roster["doc"].id,
                    },
                    "recommended_action": "Request reconciled faculty roster or reviewer clarification.",
                })

    # 2. Programme & Intake consistency against baseline if available
    if baseline and baseline.intake != app.requested_intake:
        aff = doc_fields.get("AFFILIATION_CERT")
        if aff and "intake" in aff["fields"] and str(aff["fields"]["intake"]).isdigit():
            aff_intake = int(aff["fields"]["intake"])
            if aff_intake < app.requested_intake:
                contradictions.append({
                    "field": "intake",
                    "status": "CONTRADICTION",
                    "severity": "HIGH",
                    "title": "Requested Intake Exceeds Affiliation & Baseline",
                    "reason": (
                        f"Requested intake is {app.requested_intake}, but Affiliation Certificate "
                        f"({aff['doc'].original_filename}) covers {aff_intake} and prior baseline ({baseline.baseline_type}) was {baseline.intake}."
                    ),
                    "document_id": aff["doc"].id,
                    "source_links": {
                        "requested_intake": app.requested_intake,
                        "affiliation_intake": aff_intake,
                        "baseline_intake": baseline.intake,
                        "document_id": aff["doc"].id,
                    },
                    "recommended_action": "Verify intake increase approval or request updated affiliation.",
                })

    return contradictions
