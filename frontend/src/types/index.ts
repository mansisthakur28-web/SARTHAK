export type UserRole = 'APPLICANT' | 'REVIEWER' | 'RULE_ADMIN' | 'SYS_ADMIN';

export interface User {
  id: string;
  username: string;
  full_name: string;
  email: string;
  role: UserRole;
  institution_id?: string | null;
  is_active: boolean;
}

export interface Application {
  id: string;
  institution_id: string;
  campus_id?: string | null;
  building_id?: string | null;
  category: string;
  academic_year: string;
  requested_programme: string;
  requested_intake: number;
  declared_faculty_count: number;
  effective_period_start: string;
  effective_period_end: string;
  status: string;
  data_mode: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface ExtractedField {
  id: string;
  document_id: string;
  field_name: string;
  raw_value?: string | null;
  normalized_value?: string | null;
  page_number: number;
  bbox?: number[] | null;
  confidence: number;
  extractor_version: string;
}

export interface DocumentVersion {
  id: string;
  application_id: string;
  document_type: string;
  version_number: number;
  original_filename: string;
  sha256_hash: string;
  mime_type: string;
  file_size_bytes: number;
  extraction_method?: string | null;
  extraction_confidence?: number | null;
  extractor_version?: string | null;
  is_current: boolean;
  supersedes_id?: string | null;
  uploader: string;
  uploaded_at: string;
  source_mode: string;
  extracted_fields: ExtractedField[];
}

export interface ReviewDecision {
  id: string;
  finding_id: string;
  decision: string;
  rationale: string;
  actor: string;
  actor_role: string;
  created_at: string;
}

export interface Finding {
  id: string;
  application_id: string;
  claim_id?: string | null;
  document_id?: string | null;
  rule_version_id?: string | null;
  evaluation_run_id: string;
  status: string;
  severity: string;
  title: string;
  reason: string;
  scope_comparison?: {
    status: string;
    matching_fields: string[];
    mismatching_fields: string[];
    unknown_fields: string[];
    matrix: { field: string; requested: string; evidence: string; result: string }[];
    explanation: string;
  } | null;
  source_links?: Record<string, unknown> | null;
  uncertainty?: string | null;
  recommended_action: string;
  software_version: string;
  data_mode: string;
  is_active: boolean;
  created_at: string;
  decisions: ReviewDecision[];
}

export interface RectificationRequest {
  id: string;
  application_id: string;
  finding_id?: string | null;
  document_type: string;
  reason: string;
  requested_by: string;
  status: string;
  new_document_version_id?: string | null;
  created_at: string;
  resolved_at?: string | null;
}

export interface RuleVersion {
  id: string;
  rule_id: string;
  version_number: number;
  source_organization: string;
  source_url_or_artifact?: string | null;
  exact_clause: string;
  clause_page?: string | null;
  verification_status: string;
  effective_from: string;
  effective_to: string;
  severity: string;
  required_evidence_types: string[];
  applicability_conditions: Record<string, unknown>;
  deterministic_condition: Record<string, unknown>;
  expected_outcome: string;
  lifecycle_state: string;
  rationale?: string | null;
  approved_by?: string | null;
  created_at: string;
}

export interface Rule {
  id: string;
  rule_code: string;
  title: string;
  description: string;
  application_category: string;
  academic_year: string;
  owner: string;
  created_at: string;
  versions: RuleVersion[];
}
