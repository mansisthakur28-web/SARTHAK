from typing import Dict, Any, List, Optional
from app.models import Application, ApplicationBaselineSnapshot, DocumentVersion


def compute_baseline_delta(
    app: Application,
    baseline: Optional[ApplicationBaselineSnapshot],
    docs: List[DocumentVersion],
) -> Dict[str, Any]:
    """
    Module G: Current-vs-baseline comparison.
    Explicitly labels SYNTHETIC or BASELINE UNAVAILABLE when no authorized baseline exists.
    """
    if not baseline:
        return {
            "baseline_available": False,
            "baseline_type": "BASELINE UNAVAILABLE",
            "academic_year": None,
            "changes": [],
            "affected_checks": ["ALL_INITIAL_CHECKS"],
        }

    changes: List[Dict[str, Any]] = []
    affected_checks: List[str] = []

    if baseline.programme != app.requested_programme:
        changes.append({"field": "Programme", "previous": baseline.programme, "current": app.requested_programme})
        affected_checks.append("AFFILIATION_SCOPE")

    if baseline.intake != app.requested_intake:
        changes.append({"field": "Intake", "previous": str(baseline.intake), "current": str(app.requested_intake)})
        affected_checks.extend(["AFFILIATION_SCOPE", "FACULTY_RATIO"])

    if baseline.faculty_count != app.declared_faculty_count:
        changes.append({"field": "Faculty Count", "previous": str(baseline.faculty_count), "current": str(app.declared_faculty_count)})
        affected_checks.append("FACULTY_CONSISTENCY")

    cur_building = app.building.name if app.building else "—"
    if baseline.building_coverage != cur_building:
        changes.append({"field": "Building Coverage", "previous": baseline.building_coverage, "current": cur_building})
        affected_checks.append("FIRE_SAFETY_SCOPE")

    return {
        "baseline_available": True,
        "baseline_type": baseline.baseline_type,
        "academic_year": baseline.academic_year,
        "changes": changes,
        "affected_checks": sorted(list(set(affected_checks))),
        "current_document_count": len([d for d in docs if d.is_current]),
    }
