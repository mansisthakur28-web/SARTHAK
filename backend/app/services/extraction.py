import hashlib
import re
from typing import Dict, Any, List, Tuple
from pypdf import PdfReader
from PIL import Image
import io

try:
    import fitz  # PyMuPDF (optional, used for high-res page rendering when available)
    FITZ_AVAILABLE = True
except Exception:
    FITZ_AVAILABLE = False

try:
    import pytesseract
    TESSERACT_AVAILABLE = True
except Exception:
    TESSERACT_AVAILABLE = False


EXTRACTOR_VERSION = "pypdf-5.1.0"


def compute_sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def normalize_text(val: str) -> str:
    return re.sub(r"\s+", " ", val.strip()).upper()


def normalize_date(val: str) -> str:
    # Expects YYYY-MM-DD or DD/MM/YYYY or DD-MM-YYYY -> YYYY-MM-DD
    val = val.strip()
    m = re.match(r"^(\d{4})-(\d{2})-(\d{2})$", val)
    if m:
        return val
    m = re.match(r"^(\d{2})[/-](\d{2})[/-](\d{4})$", val)
    if m:
        return f"{m.group(3)}-{m.group(2)}-{m.group(1)}"
    return val


def _parse_fields_from_text(
    text: str, page_num: int, words: List[Tuple], base_confidence: float
) -> List[Dict[str, Any]]:
    patterns = {
        "institution_name": r"(?:Institution|College|Institute)\s*[:\-]\s*([^\n]+)",
        "campus_name": r"(?:Campus|Site)\s*[:\-]\s*([^\n]+)",
        "building_name": r"(?:Building|Block)\s*[:\-]\s*([^\n]+)",
        "programme": r"(?:Programme|Program|Course)\s*[:\-]\s*([^\n]+)",
        "intake": r"(?:Intake|Seats|Sanctioned Intake)\s*[:\-]\s*(\d+)",
        "faculty_count": r"(?:Faculty Count|Total Faculty|Faculty)\s*[:\-]\s*(\d+)",
        "valid_from": r"(?:Valid From|Effective From|Issue Date)\s*[:\-]\s*([0-9/\-]+|UNREADABLE)",
        "valid_until": r"(?:Valid Until|Expiry Date|Valid Upto)\s*[:\-]\s*([0-9/\-]+|UNREADABLE)",
        "certificate_id": r"(?:Certificate ID|Ref No|NOC No|Affiliation No)\s*[:\-]\s*([^\n]+)",
        "scale_reference": r"(?:Scale|Calibration|Reference)\s*[:\-]\s*([^\n]+)",
    }

    extracted: List[Dict[str, Any]] = []
    for field_name, pat in patterns.items():
        m = re.search(pat, text, re.IGNORECASE)
        if m:
            raw_val = m.group(1).strip()
            conf = base_confidence
            if raw_val.upper() == "UNREADABLE" or "?" in raw_val:
                conf = 0.25

            if field_name in ("valid_from", "valid_until"):
                norm_val = normalize_date(raw_val)
            elif field_name in ("intake", "faculty_count"):
                norm_val = str(int(raw_val)) if raw_val.isdigit() else raw_val
            else:
                norm_val = normalize_text(raw_val)

            # Find approximate bbox from words if available
            bbox = [40.0, 60.0 + len(extracted) * 28.0, 520.0, 82.0 + len(extracted) * 28.0]
            if words:
                token = raw_val.split()[0].lower() if raw_val.split() else ""
                for w in words:
                    if token and token in w[4].lower():
                        bbox = [round(w[0], 1), round(w[1], 1), round(w[2], 1), round(w[3], 1)]
                        break

            extracted.append(
                {
                    "field_name": field_name,
                    "raw_value": raw_val,
                    "normalized_value": norm_val,
                    "page_number": page_num,
                    "bbox": bbox,
                    "confidence": round(conf, 3),
                    "extractor_version": EXTRACTOR_VERSION,
                }
            )
    return extracted


def extract_document(file_bytes: bytes, mime_type: str, document_type: str) -> Dict[str, Any]:
    """
    Extract text, structured fields, page/region provenance, and confidence.
    Preserves raw values separately from normalized values.
    """
    if mime_type.startswith("image/") or document_type == "INFRA_IMAGE":
        try:
            img = Image.open(io.BytesIO(file_bytes))
            width, height = img.size
            exif = img.getexif()
            has_scale = bool(exif and any("scale" in str(v).lower() for v in exif.values()))
            fields = [
                {
                    "field_name": "image_dimensions",
                    "raw_value": f"{width}x{height}",
                    "normalized_value": f"{width}x{height}",
                    "page_number": 1,
                    "bbox": [0.0, 0.0, float(width), float(height)],
                    "confidence": 0.99,
                    "extractor_version": "pillow-11.0.0",
                },
                {
                    "field_name": "scale_reference",
                    "raw_value": "PRESENT" if has_scale else "MISSING",
                    "normalized_value": "PRESENT" if has_scale else "MISSING",
                    "page_number": 1,
                    "bbox": [0.0, 0.0, float(width), float(height)],
                    "confidence": 0.95 if has_scale else 0.4,
                    "extractor_version": "pillow-11.0.0",
                },
            ]
            return {
                "extraction_method": "IMAGE_METADATA",
                "extraction_confidence": 0.95 if has_scale else 0.4,
                "fields": fields,
            }
        except Exception:
            return {
                "extraction_method": "IMAGE_METADATA",
                "extraction_confidence": 0.2,
                "fields": [],
            }

    # PDF extraction via pypdf (with optional PyMuPDF/OCR fallback)
    reader = PdfReader(io.BytesIO(file_bytes))
    all_fields: List[Dict[str, Any]] = []
    confidences: List[float] = []
    used_ocr = False

    for idx, page in enumerate(reader.pages):
        page_num = idx + 1
        text = page.extract_text() or ""
        words: List[Tuple] = []
        page_conf = 0.96

        if len(text.strip()) < 15:
            # OCR fallback for scanned pages
            used_ocr = True
            if FITZ_AVAILABLE and TESSERACT_AVAILABLE:
                try:
                    doc = fitz.open(stream=file_bytes, filetype="pdf")
                    pix = doc[idx].get_pixmap(dpi=150)
                    img = Image.open(io.BytesIO(pix.tobytes("png")))
                    text = pytesseract.image_to_string(img)
                    page_conf = 0.78 if len(text.strip()) >= 15 else 0.30
                except Exception:
                    text = ""
                    page_conf = 0.20
            else:
                text = ""
                page_conf = 0.20

        confidences.append(page_conf)
        page_fields = _parse_fields_from_text(text, page_num, words, page_conf)
        all_fields.extend(page_fields)

    avg_conf = round(sum(confidences) / len(confidences), 3) if confidences else 0.0
    if all_fields:
        avg_conf = round(min(avg_conf, sum(f["confidence"] for f in all_fields) / len(all_fields)), 3)

    return {
        "extraction_method": "OCR_FALLBACK" if used_ocr else "NATIVE_PDF",
        "extraction_confidence": avg_conf,
        "fields": all_fields,
    }
