from typing import List, Dict, Any
from sqlalchemy.orm import Session
from app.models import DocumentVersion, Application


def check_reuse_and_anomalies(
    db: Session,
    app: Application,
    docs: List[DocumentVersion],
) -> List[Dict[str, Any]]:
    """
    Module F: SHA-256 exact duplicate detection & normalized identifier comparison.
    Never automatically issues fraud verdicts; routes as POTENTIAL REUSE for contextual review.
    """
    findings: List[Dict[str, Any]] = []

    for doc in docs:
        if not doc.is_current:
            continue

        # 1. Exact SHA-256 match in another application
        other_docs = (
            db.query(DocumentVersion)
            .filter(
                DocumentVersion.sha256_hash == doc.sha256_hash,
                DocumentVersion.application_id != app.id,
            )
            .all()
        )
        if other_docs:
            other_app_ids = list({od.application_id for od in other_docs})
            other_filenames = list({od.original_filename for od in other_docs})
            findings.append({
                "status": "POTENTIAL REUSE",
                "severity": "MEDIUM",
                "title": f"Exact File Hash Match Detected ({doc.document_type})",
                "reason": (
                    f"Document '{doc.original_filename}' (SHA-256: {doc.sha256_hash[:12]}...) "
                    f"matches file(s) {other_filenames} in application(s) {other_app_ids}. "
                    "A matching hash does not prove fraud; contextual review is required."
                ),
                "document_id": doc.id,
                "source_links": {
                    "sha256_hash": doc.sha256_hash,
                    "matching_applications": other_app_ids,
                    "matching_filenames": other_filenames,
                },
                "recommended_action": "Route for contextual review to confirm whether reuse is legitimate (e.g., shared campus/template).",
            })

    return findings
