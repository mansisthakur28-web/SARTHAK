import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { CustomCursor } from '../components/CustomCursor';
import { Hero3DCanvas } from '../components/Hero3DCanvas';

gsap.registerPlugin(ScrollTrigger);

interface LandingPageProps {
  onEnterApp: () => void;
}

const PIPELINE_NODES = [
  { id: 'INTAKE', label: 'APPLICATION INTAKE', desc: 'Captures category, academic year, institution, campus, building, programme, and intake.' },
  { id: 'INGESTION', label: 'DOCUMENT INGESTION', desc: 'Preserves original files, computes SHA-256 hashes, and creates immutable document versions.' },
  { id: 'EXTRACTION', label: 'TEXT EXTRACTION / OCR', desc: 'Extracts native PDF text with OCR fallback, retaining raw values, normalized values, and confidence.' },
  { id: 'IDENTIFICATION', label: 'EVIDENCE IDENTIFICATION', desc: 'Maps extracted fields to document types, pages, and bounding-box regions.' },
  { id: 'SCOPE', label: 'SCOPE RESOLUTION', desc: 'Compares requested scope against extracted evidence scope; unknown fields remain unknown.' },
  { id: 'CONSISTENCY', label: 'CROSS-RECORD CONSISTENCY', desc: 'Checks declarations against supporting documents and available baselines.' },
  { id: 'RULES', label: 'DETERMINISTIC RULE EVALUATION', desc: 'Evaluates versioned rules with source clauses, effective dates, and lifecycle states.' },
  { id: 'FINDINGS', label: 'FINDINGS & EVIDENCE TRACEABILITY', desc: 'Generates explainable findings linked to source documents, scope comparisons, and rule versions.' },
  { id: 'REVIEW', label: 'HUMAN REVIEW', desc: 'Authorized reviewers inspect evidence, record rationale, and issue dispositions.' },
  { id: 'REPORTING', label: 'RECTIFICATION / REPORTING', desc: 'Tracks resubmission versions and exports traceable case reports and audit histories.' },
];

const CAPABILITIES = [
  { num: '01', title: 'Application Management', items: ['Application intake', 'Institution & campus info', 'Programme & intake details', 'Structured workspace'] },
  { num: '02', title: 'Document Intelligence', items: ['PDF ingestion & previews', 'Text extraction & OCR fallback', 'Metadata & confidence', 'Immutable SHA-256 hashing'] },
  { num: '03', title: 'Evidence Scope Resolution', items: ['Institution & campus matching', 'Building-level scope', 'Programme & intake matching', 'Effective-period evaluation'] },
  { num: '04', title: 'Consistency Intelligence', items: ['Cross-document comparisons', 'Conflicting institutional info', 'Missing fields detection', 'Date & count inconsistencies'] },
  { num: '05', title: 'Rule-Based Evaluation', items: ['Deterministic checks', 'Configurable evaluation rules', 'Evidence-linked findings', 'Rule-change impact replay'] },
  { num: '06', title: 'Duplicate & Reuse Triage', items: ['SHA-256 exact match', 'Contextual reuse triage', 'Human verification routing', 'No automatic fraud verdicts'] },
  { num: '07', title: 'Baseline & Change Intelligence', items: ['Baseline comparison', 'Application change detection', 'Updated evidence tracking', 'Affected checks re-evaluation'] },
  { num: '08', title: 'Human Review & Governance', items: ['Reviewer decisions & rationale', 'Rectification workflows', 'Immutable audit trails', 'Controlled rule administration'] },
];

const TRACE_NODES = [
  { id: 'REQ', label: 'APPLICATION REQUIREMENT', detail: 'Category-specific requirement for Building A Fire Safety NOC (2026–27).' },
  { id: 'DOC', label: 'DOCUMENT', detail: 'fire_noc_bldg_b.pdf (v1, SHA-256 preserved).' },
  { id: 'EXT', label: 'EXTRACTED INFORMATION', detail: 'Building: Building B | Valid Until: 2027-06-30 (Confidence: 96%).' },
  { id: 'SCP', label: 'SCOPE MATCH', detail: 'Requested Building A ≠ Evidence Building B → Mismatch detected.' },
  { id: 'RUL', label: 'EVALUATION RULE', detail: 'FIRE-001 (v1, Clause 4.3.2): Building & Period Scope Check.' },
  { id: 'FND', label: 'FINDING', detail: 'OUT-OF-SCOPE — Document covers Building B, not Building A.' },
  { id: 'DEC', label: 'REVIEW DECISION', detail: 'Reviewer requests Building A Fire NOC; history preserved.' },
];

const PREVIEW_TABS = ['Workspace', 'Documents', 'Findings', 'Scope Comparison'] as const;

export const LandingPage: React.FC<LandingPageProps> = ({ onEnterApp }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [activeNode, setActiveNode] = useState(PIPELINE_NODES[4]);
  const [activeTrace, setActiveTrace] = useState(TRACE_NODES[3]);
  const [previewTab, setPreviewTab] = useState<(typeof PREVIEW_TABS)[number]>('Scope Comparison');

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll);

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return () => window.removeEventListener('scroll', onScroll);

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    });
    lenis.on('scroll', ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      gsap.from('.hero-stagger', {
        y: 36,
        opacity: 0,
        duration: 0.85,
        stagger: 0.09,
        ease: 'power3.out',
      });

      gsap.utils.toArray<HTMLElement>('.reveal-section').forEach((sec) => {
        gsap.from(sec, {
          y: 28,
          opacity: 0,
          duration: 0.7,
          ease: 'power3.out',
          scrollTrigger: { trigger: sec, start: 'top 84%', once: true },
        });
      });
    }, containerRef);

    return () => {
      window.removeEventListener('scroll', onScroll);
      ctx.revert();
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  return (
    <div ref={containerRef} className="min-h-screen bg-[#F8F8F5] text-[#202321] relative">
      <CustomCursor />

      {/* 2. Header & Navigation */}
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
          scrolled ? 'bg-white/85 backdrop-blur-md border-b border-[#E5E7E2]' : 'bg-transparent'
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-5 h-5 border border-[#202321] flex items-center justify-center">
              <div className="w-2 h-2 bg-[#7889A8]" />
            </div>
            <div>
              <div className="font-display font-bold tracking-tight text-sm leading-none">SARTHAK</div>
              <div className="font-mono text-[9px] tracking-[0.16em] text-[#747A76] mt-0.5">EVIDENCE INTELLIGENCE</div>
            </div>
          </div>

          <nav className="hidden lg:flex items-center gap-7 font-mono text-[11px] tracking-wider text-[#747A76]">
            {['OVERVIEW', 'CAPABILITIES', 'WORKFLOW', 'GOVERNANCE', 'PLATFORM'].map((item) => (
              <a
                key={item}
                href={`#${item.toLowerCase()}`}
                className="hover:text-[#202321] transition relative py-1 after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-0 after:h-[1px] after:bg-[#202321] hover:after:w-full after:transition-all"
              >
                {item}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-4">
            <span className="hidden sm:inline-flex items-center gap-1.5 font-mono text-[10px] px-2.5 py-1 rounded-full bg-[#E6EBE3] text-[#202321] border border-[#E5E7E2]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#5c7c66]" />
              PRE-SCRUTINY ENGINE
            </span>
            <button
              onClick={onEnterApp}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#202321] hover:bg-[#7889A8] text-white font-mono text-[11px] font-medium transition"
            >
              EXPLORE PLATFORM <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
            <button onClick={() => setMobileMenu(!mobileMenu)} className="lg:hidden p-1.5 text-[#202321]" aria-label="Toggle Menu">
              {mobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenu && (
          <div className="lg:hidden bg-white border-b border-[#E5E7E2] px-6 py-4 space-y-3 font-mono text-xs">
            {['OVERVIEW', 'CAPABILITIES', 'WORKFLOW', 'GOVERNANCE', 'PLATFORM'].map((item) => (
              <a key={item} href={`#${item.toLowerCase()}`} onClick={() => setMobileMenu(false)} className="block text-[#202321]">
                {item}
              </a>
            ))}
            <button onClick={onEnterApp} className="w-full py-2.5 rounded-full bg-[#202321] text-white font-semibold">
              EXPLORE PLATFORM →
            </button>
          </div>
        )}
      </header>

      {/* 3. Hero Section */}
      <section id="overview" className="relative min-h-screen pt-24 pb-16 px-6 flex items-center justify-center overflow-hidden border-b border-[#E5E7E2]">
        <Hero3DCanvas />

        <div className="relative z-10 max-w-3xl mx-auto text-center space-y-6 px-6 py-10 rounded-3xl bg-[#F8F8F5]/80 backdrop-blur-[2px]">
          <div className="hero-stagger font-mono text-[11px] tracking-[0.2em] text-[#7889A8] font-medium">
            EVIDENCE INTELLIGENCE SYSTEM / 001
          </div>
          <h1 className="hero-stagger font-display text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.02] text-[#202321]">
            EVERY DOCUMENT.
            <br />
            CONNECTED TO
            <br />
            THE RIGHT EVIDENCE.
          </h1>
          <p className="hero-stagger text-base sm:text-lg text-[#747A76] max-w-xl mx-auto leading-relaxed">
            An intelligent pre-scrutiny workspace that helps institutions and reviewers organize evidence, resolve document scope, identify inconsistencies and make more informed review decisions.
          </p>
          <div className="hero-stagger flex flex-wrap items-center justify-center gap-4 pt-2">
            <button
              onClick={onEnterApp}
              className="px-7 py-3.5 rounded-full bg-[#202321] hover:bg-[#7889A8] text-white font-mono text-xs font-semibold transition flex items-center gap-2"
            >
              EXPLORE SARTHAK →
            </button>
            <a
              href="#workflow"
              className="px-6 py-3.5 rounded-full bg-white border border-[#E5E7E2] hover:border-[#7889A8] font-mono text-xs font-medium text-[#202321] transition"
            >
              HOW IT WORKS
            </a>
          </div>
          <div className="hero-stagger pt-2 font-mono text-[10px] tracking-[0.18em] text-[#A0A49F]">
            DOCUMENT INTELLIGENCE / EVIDENCE TRACEABILITY / HUMAN-LED REVIEW
          </div>
        </div>
      </section>

      {/* 4. The Evidence Problem */}
      <section className="reveal-section py-24 px-6 max-w-7xl mx-auto border-b border-[#E5E7E2]">
        <div className="font-mono text-[11px] tracking-[0.18em] text-[#7889A8] mb-3">01 / THE CHALLENGE</div>
        <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight max-w-3xl leading-[1.05]">
          DOCUMENTS ALONE DON'T ESTABLISH THE COMPLETE PICTURE.
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 mt-12 items-start">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-sm text-[#747A76] leading-relaxed">
              The existence of a document does not automatically establish that it supports the specific application requirement.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[#202321]">
              {[
                'Missing supporting evidence',
                'Wrong campus or building',
                'Inconsistent institutional info',
                'Expired or invalid documents',
                'Programme & intake mismatches',
                'Potentially reused evidence',
                'Unreadable documents',
                'Unverified sources',
              ].map((item) => (
                <div key={item} className="px-3 py-2 rounded-lg bg-[#F0F1ED] border border-[#E5E7E2] font-medium">
                  {item}
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 bg-white p-8 rounded-2xl border border-[#E5E7E2] space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-5 rounded-xl bg-[#F8F8F5] border border-[#E5E7E2]">
                <div className="font-mono text-[10px] text-[#7889A8] font-semibold">BUILDING A — APPLICATION SCOPE</div>
                <div className="font-display text-lg font-bold mt-1">Claim: Fire Safety NOC</div>
                <div className="text-xs text-[#747A76] mt-1">Required for Building A (2026–27)</div>
              </div>
              <div className="p-5 rounded-xl bg-[#E7E8F1]/50 border border-[#A5AFC4]/50">
                <div className="font-mono text-[10px] text-[#747A76] font-semibold">BUILDING B — DOCUMENT EVIDENCE</div>
                <div className="font-display text-lg font-bold mt-1">Submitted: Valid NOC</div>
                <div className="text-xs text-[#747A76] mt-1">Issued for Building B (2026–27)</div>
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[#F0F1ED] border border-[#E5E7E2] flex items-center justify-between text-xs">
              <span className="font-medium text-[#202321]">
                A document associated with Building B cannot automatically support a requirement for Building A.
              </span>
              <span className="font-mono font-bold px-2.5 py-1 rounded bg-white border border-[#E5E7E2] text-[#202321] shrink-0 ml-3">
                OUT-OF-SCOPE
              </span>
            </div>
            <p className="font-mono text-xs text-[#747A76]">
              "THE QUESTION IS NOT JUST WHETHER A DOCUMENT EXISTS. IT IS WHETHER THAT DOCUMENT SUPPORTS THE RIGHT REQUIREMENT, ENTITY AND PERIOD."
            </p>
          </div>
        </div>
      </section>

      {/* 5. Introducing SARTHAK — Interactive Architecture Pipeline */}
      <section className="reveal-section py-24 px-6 max-w-7xl mx-auto border-b border-[#E5E7E2]">
        <div className="font-mono text-[11px] tracking-[0.18em] text-[#7889A8] mb-3">02 / THE INTELLIGENCE LAYER</div>
        <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight max-w-3xl leading-[1.05] mb-10">
          FROM DOCUMENT COLLECTION TO STRUCTURED EVIDENCE.
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {PIPELINE_NODES.map((node, i) => {
              const isSelected = activeNode.id === node.id;
              return (
                <button
                  key={node.id}
                  onClick={() => setActiveNode(node)}
                  onMouseEnter={() => setActiveNode(node)}
                  className={`text-left p-3.5 rounded-xl border transition font-mono text-xs flex items-center gap-3 ${
                    isSelected
                      ? 'bg-[#202321] text-white border-[#202321]'
                      : 'bg-white text-[#202321] border-[#E5E7E2] hover:border-[#7889A8]'
                  }`}
                >
                  <span className={isSelected ? 'text-[#A5AFC4]' : 'text-[#A0A49F]'}>0{i + 1 === 10 ? '10' : i + 1}</span>
                  <span className="font-semibold truncate">{node.label}</span>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-5 p-8 rounded-2xl bg-white border border-[#E5E7E2] space-y-4">
            <div className="font-mono text-[11px] text-[#7889A8] font-semibold">SELECTED STAGE</div>
            <h3 className="font-display text-2xl font-bold">{activeNode.label}</h3>
            <p className="text-sm text-[#747A76] leading-relaxed">{activeNode.desc}</p>
          </div>
        </div>
      </section>

      {/* 6. Core Capabilities */}
      <section id="capabilities" className="reveal-section py-24 px-6 max-w-7xl mx-auto border-b border-[#E5E7E2]">
        <div className="font-mono text-[11px] tracking-[0.18em] text-[#7889A8] mb-3">03 / CAPABILITIES</div>
        <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight max-w-3xl leading-[1.05] mb-12">
          INTELLIGENCE THAT UNDERSTANDS THE CONTEXT OF EVIDENCE.
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {CAPABILITIES.map((cap) => (
            <div key={cap.num} className="p-6 rounded-2xl bg-white border border-[#E5E7E2] hover:border-[#7889A8] transition flex flex-col justify-between space-y-4">
              <div>
                <div className="font-mono text-xs text-[#7889A8] font-semibold">MODULE {cap.num}</div>
                <h3 className="font-display text-lg font-bold mt-2">{cap.title}</h3>
              </div>
              <ul className="space-y-1.5 text-xs text-[#747A76]">
                {cap.items.map((it) => (
                  <li key={it}>• {it}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* 7. Signature Experience — Interactive Application Preview */}
      <section id="platform" className="reveal-section py-24 px-6 max-w-7xl mx-auto border-b border-[#E5E7E2]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <div className="font-mono text-[11px] tracking-[0.18em] text-[#7889A8] mb-3">04 / PLATFORM PREVIEW</div>
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight">
              SEE THE EVIDENCE. UNDERSTAND THE FINDING.
            </h2>
          </div>
          <span className="font-mono text-[10px] px-3 py-1.5 rounded-full bg-[#E7E8F1] text-[#202321] border border-[#E5E7E2]">
            DEMONSTRATION ENVIRONMENT — SYNTHETIC DATA
          </span>
        </div>

        <div className="bg-white rounded-2xl border border-[#E5E7E2] overflow-hidden">
          <div className="px-6 py-3 bg-[#F0F1ED] border-b border-[#E5E7E2] flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              {PREVIEW_TABS.map((tab) => (
                <button
                  key={tab}
                  onClick={() => setPreviewTab(tab)}
                  className={`px-3.5 py-1.5 rounded-lg font-mono text-xs font-medium transition ${
                    previewTab === tab ? 'bg-[#202321] text-white' : 'bg-white text-[#747A76] hover:text-[#202321] border border-[#E5E7E2]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
            <button onClick={onEnterApp} className="font-mono text-xs text-[#7889A8] hover:text-[#202321] font-semibold">
              Open Live Workspace →
            </button>
          </div>

          <div className="p-6 sm:p-8 text-xs">
            {previewTab === 'Scope Comparison' && (
              <div className="space-y-4">
                <div className="font-semibold text-sm">Building A vs. Building B Scope Matrix</div>
                <table className="w-full text-left border border-[#E5E7E2]">
                  <thead className="bg-[#F8F8F5] border-b border-[#E5E7E2]">
                    <tr>
                      <th className="p-3">Scope Field</th>
                      <th className="p-3">Requested</th>
                      <th className="p-3">Evidence</th>
                      <th className="p-3">Result</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7E2]">
                    <tr><td className="p-3 font-medium">Institution</td><td className="p-3">National Institute of Engg.</td><td className="p-3">National Institute of Engg.</td><td className="p-3 font-mono text-[#5c7c66]">MATCH</td></tr>
                    <tr><td className="p-3 font-medium">Building</td><td className="p-3">Building A</td><td className="p-3">Building B</td><td className="p-3 font-mono font-bold text-[#9a7b6e]">MISMATCH (OUT-OF-SCOPE)</td></tr>
                    <tr><td className="p-3 font-medium">Effective Period</td><td className="p-3">2026-04-01 to 2027-03-31</td><td className="p-3">2026-01-01 to 2027-06-30</td><td className="p-3 font-mono text-[#5c7c66]">MATCH</td></tr>
                  </tbody>
                </table>
              </div>
            )}
            {previewTab === 'Findings' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {['SUPPORTED', 'MISSING', 'OUT-OF-SCOPE', 'CONTRADICTION', 'EXPIRED / INVALID PERIOD', 'POTENTIAL REUSE', 'SOURCE NOT VERIFIED', 'UNREADABLE / REVIEW', 'HUMAN REVIEW'].map((st) => (
                  <div key={st} className="p-3 rounded-lg bg-[#F8F8F5] border border-[#E5E7E2] font-mono text-[11px] font-semibold">
                    {st}
                  </div>
                ))}
              </div>
            )}
            {previewTab === 'Documents' && (
              <div className="space-y-2">
                <div className="p-3 rounded-lg bg-[#F8F8F5] border border-[#E5E7E2] flex justify-between">
                  <span className="font-mono font-semibold">FIRE_NOC (v1) — fire_noc_bldg_b.pdf</span>
                  <span className="font-mono text-[#747A76]">Confidence: 96% • SHA-256 Preserved</span>
                </div>
                <div className="p-3 rounded-lg bg-[#F8F8F5] border border-[#E5E7E2] flex justify-between">
                  <span className="font-mono font-semibold">AFFILIATION_CERT (v1) — affiliation_cse.pdf</span>
                  <span className="font-mono text-[#747A76]">Confidence: 96% • SHA-256 Preserved</span>
                </div>
              </div>
            )}
            {previewTab === 'Workspace' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl bg-[#F8F8F5] border border-[#E5E7E2]"><div className="text-[#747A76]">Category</div><div className="font-semibold mt-1">EXTENSION_OF_APPROVAL</div></div>
                <div className="p-4 rounded-xl bg-[#F8F8F5] border border-[#E5E7E2]"><div className="text-[#747A76]">Academic Year</div><div className="font-semibold mt-1">2026-27</div></div>
                <div className="p-4 rounded-xl bg-[#F8F8F5] border border-[#E5E7E2]"><div className="text-[#747A76]">Programme</div><div className="font-semibold mt-1">B.Tech CSE (120)</div></div>
                <div className="p-4 rounded-xl bg-[#F8F8F5] border border-[#E5E7E2]"><div className="text-[#747A76]">Status</div><div className="font-semibold mt-1">IN_SCRUTINY</div></div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 8. How SARTHAK Works */}
      <section id="workflow" className="reveal-section py-24 px-6 max-w-7xl mx-auto border-b border-[#E5E7E2]">
        <div className="font-mono text-[11px] tracking-[0.18em] text-[#7889A8] mb-3">05 / WORKFLOW</div>
        <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight mb-12">
          INGEST. UNDERSTAND. EVALUATE. REVIEW.
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            ['01 — APPLICATION INTAKE', 'An application is created with institution, campus and programme information.'],
            ['02 — DOCUMENT INGESTION', 'Supporting documents are uploaded and processed.'],
            ['03 — INFORMATION EXTRACTION', 'Text and relevant metadata are extracted, with OCR fallback where appropriate.'],
            ['04 — EVIDENCE EVALUATION', 'Evidence is checked against the relevant scope and configured rules.'],
            ['05 — HUMAN REVIEW', 'Authorized reviewers examine findings and supporting evidence.'],
            ['06 — RECTIFICATION & REPORTING', 'Corrections, decisions and review outputs are recorded.'],
          ].map(([title, desc]) => (
            <div key={title} className="p-6 rounded-2xl bg-white border border-[#E5E7E2]">
              <div className="font-mono text-xs font-bold text-[#7889A8]">{title}</div>
              <p className="text-xs text-[#747A76] mt-2 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 9. Evidence Traceability */}
      <section className="reveal-section py-24 px-6 max-w-7xl mx-auto border-b border-[#E5E7E2]">
        <div className="font-mono text-[11px] tracking-[0.18em] text-[#7889A8] mb-3">06 / TRANSPARENCY</div>
        <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight mb-4">
          EVERY FINDING SHOULD HAVE A REASON.
        </h2>
        <p className="font-mono text-xs text-[#747A76] mb-10">NO UNEXPLAINED FINDINGS. NO HIDDEN DECISIONS.</p>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 flex flex-wrap gap-2">
            {TRACE_NODES.map((n) => (
              <button
                key={n.id}
                onClick={() => setActiveTrace(n)}
                className={`px-4 py-2.5 rounded-xl font-mono text-xs font-semibold border transition ${
                  activeTrace.id === n.id ? 'bg-[#202321] text-white border-[#202321]' : 'bg-white text-[#202321] border-[#E5E7E2] hover:border-[#7889A8]'
                }`}
              >
                {n.label}
              </button>
            ))}
          </div>
          <div className="lg:col-span-5 p-6 rounded-2xl bg-white border border-[#E5E7E2]">
            <div className="font-mono text-[10px] text-[#7889A8] font-semibold">TRACEABILITY LINK</div>
            <div className="font-display text-lg font-bold mt-1">{activeTrace.label}</div>
            <p className="text-xs text-[#747A76] mt-2 leading-relaxed">{activeTrace.detail}</p>
          </div>
        </div>
      </section>

      {/* 10. Trust, Governance & Human Oversight */}
      <section id="governance" className="reveal-section py-24 px-6 max-w-7xl mx-auto border-b border-[#E5E7E2]">
        <div className="font-mono text-[11px] tracking-[0.18em] text-[#7889A8] mb-3">07 / GOVERNANCE</div>
        <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight mb-6">
          INTELLIGENCE WITH ACCOUNTABILITY BUILT IN.
        </h2>
        <p className="font-mono text-xs text-[#202321] bg-[#E6EBE3] inline-block px-4 py-2 rounded-full border border-[#E5E7E2] mb-8">
          "THE SYSTEM SUPPORTS SCRUTINY. IT DOES NOT REPLACE HUMAN JUDGMENT."
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-[#747A76]">
          <div className="p-6 rounded-2xl bg-white border border-[#E5E7E2] space-y-2">
            <div className="font-display text-sm font-bold text-[#202321]">Core Governance Principles</div>
            <p>• Evidence-linked findings & deterministic rule evaluation</p>
            <p>• Human-controlled decisions & reviewer accountability</p>
            <p>• Immutable audit trails & controlled rule administration</p>
          </div>
          <div className="p-6 rounded-2xl bg-white border border-[#E5E7E2] space-y-2">
            <div className="font-display text-sm font-bold text-[#202321]">Explicit Verification Boundaries</div>
            <p>• OCR does not establish document authenticity</p>
            <p>• Similarity does not prove fraudulent reuse</p>
            <p>• Automated findings are not final approvals or rejections</p>
          </div>
        </div>
      </section>

      {/* 11. Product Architecture */}
      <section className="reveal-section py-24 px-6 max-w-7xl mx-auto border-b border-[#E5E7E2]">
        <div className="font-mono text-[11px] tracking-[0.18em] text-[#7889A8] mb-3">08 / ENGINEERING</div>
        <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight mb-10">
          BUILT AS A CONNECTED EVIDENCE WORKSPACE.
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          {[
            ['FRONTEND', 'React + TypeScript'],
            ['BACKEND', 'FastAPI + Pydantic'],
            ['PROCESSING', 'pypdf / OCR'],
            ['DATABASE', 'PostgreSQL'],
            ['TESTING', 'pytest'],
            ['DEPLOYMENT', 'Docker Compose'],
          ].map(([k, v]) => (
            <div key={k} className="p-4 rounded-xl bg-white border border-[#E5E7E2]">
              <div className="font-mono text-[10px] text-[#7889A8] font-semibold">{k}</div>
              <div className="font-display font-bold mt-1">{v}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 12. Final CTA */}
      <section className="reveal-section py-24 px-6 max-w-7xl mx-auto border-b border-[#E5E7E2] text-center space-y-6">
        <h2 className="font-display text-4xl sm:text-6xl font-bold tracking-tight">
          MAKE EVERY PIECE OF EVIDENCE COUNT.
        </h2>
        <p className="text-sm text-[#747A76] max-w-xl mx-auto">
          Bring structure, traceability and context to institutional application scrutiny with SARTHAK.
        </p>
        <div className="flex justify-center gap-4 pt-2">
          <button
            onClick={onEnterApp}
            className="px-7 py-3.5 rounded-full bg-[#202321] hover:bg-[#7889A8] text-white font-mono text-xs font-semibold transition"
          >
            EXPLORE THE PLATFORM →
          </button>
          <a
            href="#overview"
            className="px-6 py-3.5 rounded-full bg-white border border-[#E5E7E2] hover:border-[#7889A8] font-mono text-xs font-medium text-[#202321] transition"
          >
            RETURN TO OVERVIEW
          </a>
        </div>
      </section>

      {/* 13. Footer */}
      <footer className="py-12 px-6 max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#747A76]">
        <div>
          <span className="font-display font-bold text-[#202321] text-base mr-3">SARTHAK</span>
          <span className="font-mono text-[10px] tracking-wider">EVIDENCE INTELLIGENCE & APPLICATION PRE-SCRUTINY</span>
        </div>
        <div className="flex items-center gap-6 font-mono text-[11px]">
          <a href="#overview" className="hover:text-[#202321]">Overview</a>
          <a href="#capabilities" className="hover:text-[#202321]">Capabilities</a>
          <a href="#workflow" className="hover:text-[#202321]">Workflow</a>
          <a href="#governance" className="hover:text-[#202321]">Governance</a>
          <button onClick={onEnterApp} className="text-[#7889A8] hover:text-[#202321] font-semibold">Platform</button>
        </div>
      </footer>
    </div>
  );
};
