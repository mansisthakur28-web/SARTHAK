from typing import Dict, Any, List, Optional
from app.services.extraction import normalize_text, normalize_date


def resolve_scope(
    requested: Dict[str, Any],
    extracted_fields: Dict[str, str],
    required_dimensions: Optional[List[str]] = None,
) -> Dict[str, Any]:
    """
    Compare requested scope against extracted evidence scope.
    Unknown fields remain UNKNOWN and never silently become a match.
    """
    if required_dimensions is None:
        required_dimensions = ["institution", "campus", "building", "programme", "intake", "effective_period"]

    matrix: List[Dict[str, str]] = []
    matching: List[str] = []
    mismatching: List[str] = []
    unknown: List[str] = []
    period_expired = False

    # 1. Institution
    req_inst = normalize_text(str(requested.get("institution") or ""))
    ev_inst = normalize_text(str(extracted_fields.get("institution_name") or ""))
    if not ev_inst:
        res = "UNKNOWN"
        if "institution" in required_dimensions:
            unknown.append("institution")
    elif req_inst and (req_inst in ev_inst or ev_inst in req_inst):
        res = "MATCH"
        matching.append("institution")
    else:
        res = "MISMATCH"
        mismatching.append("institution")
    matrix.append({"field": "Institution", "requested": requested.get("institution") or "—", "evidence": extracted_fields.get("institution_name") or "UNKNOWN", "result": res})

    # 2. Campus/site
    req_camp = normalize_text(str(requested.get("campus") or ""))
    ev_camp = normalize_text(str(extracted_fields.get("campus_name") or ""))
    if not ev_camp:
        res = "UNKNOWN"
        if "campus" in required_dimensions:
            unknown.append("campus")
    elif req_camp and (req_camp in ev_camp or ev_camp in req_camp):
        res = "MATCH"
        matching.append("campus")
    else:
        res = "MISMATCH"
        mismatching.append("campus")
    matrix.append({"field": "Campus/site", "requested": requested.get("campus") or "—", "evidence": extracted_fields.get("campus_name") or "UNKNOWN", "result": res})

    # 3. Building
    req_bldg = normalize_text(str(requested.get("building") or ""))
    ev_bldg = normalize_text(str(extracted_fields.get("building_name") or ""))
    if "building" in required_dimensions:
        if not ev_bldg:
            res = "UNKNOWN"
            unknown.append("building")
        elif req_bldg and (req_bldg == ev_bldg or req_bldg in ev_bldg or ev_bldg in req_bldg):
            res = "MATCH"
            matching.append("building")
        else:
            res = "MISMATCH"
            mismatching.append("building")
        matrix.append({"field": "Building", "requested": requested.get("building") or "—", "evidence": extracted_fields.get("building_name") or "UNKNOWN", "result": res})

    # 4. Programme
    req_prog = normalize_text(str(requested.get("programme") or ""))
    ev_prog = normalize_text(str(extracted_fields.get("programme") or ""))
    if "programme" in required_dimensions:
        if not ev_prog:
            res = "UNKNOWN"
            unknown.append("programme")
        elif req_prog and (req_prog in ev_prog or ev_prog in req_prog):
            res = "MATCH"
            matching.append("programme")
        else:
            res = "MISMATCH"
            mismatching.append("programme")
        matrix.append({"field": "Programme", "requested": requested.get("programme") or "—", "evidence": extracted_fields.get("programme") or "UNKNOWN", "result": res})

    # 5. Intake
    req_intake = requested.get("intake")
    ev_intake_raw = extracted_fields.get("intake")
    if "intake" in required_dimensions:
        if not ev_intake_raw or not str(ev_intake_raw).isdigit():
            res = "UNKNOWN"
            unknown.append("intake")
        elif int(ev_intake_raw) >= int(req_intake or 0):
            res = "MATCH"
            matching.append("intake")
        else:
            res = "MISMATCH"
            mismatching.append("intake")
        matrix.append({"field": "Intake", "requested": str(req_intake or "—"), "evidence": str(ev_intake_raw or "UNKNOWN"), "result": res})

    # 6. Effective period
    req_start = normalize_date(str(requested.get("period_start") or ""))
    req_end = normalize_date(str(requested.get("period_end") or ""))
    ev_start = normalize_date(str(extracted_fields.get("valid_from") or ""))
    ev_end = normalize_date(str(extracted_fields.get("valid_until") or ""))
    if "effective_period" in required_dimensions:
        if not ev_end or ev_end.upper() == "UNREADABLE":
            res = "UNKNOWN"
            unknown.append("effective_period")
        elif req_end and ev_end < req_end:
            res = "MISMATCH (EXPIRED)"
            period_expired = True
            mismatching.append("effective_period")
        elif ev_start and req_start and ev_start > req_start:
            res = "MISMATCH (NOT YET VALID)"
            period_expired = True
            mismatching.append("effective_period")
        else:
            res = "MATCH"
            matching.append("effective_period")
        matrix.append({
            "field": "Effective period",
            "requested": f"{req_start} to {req_end}",
            "evidence": f"{ev_start or '?'} to {ev_end or 'UNKNOWN'}",
            "result": res,
        })

    if period_expired and not any(m in mismatching for m in ["institution", "campus", "building", "programme", "intake"]):
        final_status = "EXPIRED / INVALID PERIOD"
        explanation = f"Evidence validity period ({ev_start or '?'} to {ev_end}) does not cover requested period ({req_start} to {req_end})."
    elif mismatching:
        final_status = "OUT-OF-SCOPE"
        explanation = f"Scope mismatch on: {', '.join(mismatching)}. Matched: {', '.join(matching) or 'none'}."
    elif unknown:
        final_status = "HUMAN REVIEW"
        explanation = f"Scope could not be fully verified; unknown fields: {', '.join(unknown)}."
    else:
        final_status = "SUPPORTED"
        explanation = f"All required scope fields matched: {', '.join(matching)}."

    return {
        "status": final_status,
        "matching_fields": matching,
        "mismatching_fields": mismatching,
        "unknown_fields": unknown,
        "matrix": matrix,
        "explanation": explanation,
    }
