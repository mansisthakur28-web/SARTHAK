from typing import Dict, Any
from sqlalchemy.orm import Session
from app.models import DocumentVersion, VerificationAttempt


def verify_issuer_with_adapter(
    db: Session,
    doc: DocumentVersion,
    issuer_name: str = "State Fire / University Portal",
    simulate_unavailable: bool = False,
) -> VerificationAttempt:
    """
    External issuer verification adapter.
    Must explicitly return SIMULATED or UNAVAILABLE — never masquerades as LIVE_AUTHORIZED.
    """
    if simulate_unavailable or "unverified" in doc.original_filename.lower() or "unavailable" in doc.original_filename.lower():
        status = "UNAVAILABLE"
        payload: Dict[str, Any] = {
            "mode": "UNAVAILABLE",
            "message": "External issuer registry is unavailable or not authorized in this environment.",
        }
    else:
        status = "SIMULATED"
        payload = {
            "mode": "SIMULATED",
            "message": "Mock adapter response only. Live AICTE/DigiLocker/State issuer integration is not connected.",
        }

    attempt = VerificationAttempt(
        document_id=doc.id,
        issuer_name=issuer_name,
        adapter_name="MockIssuerAdapterV1",
        status=status,
        response_payload=payload,
    )
    db.add(attempt)
    return attempt
