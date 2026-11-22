# Warm Paper — Development Roadmap (Releases 1 – 10)

**Project Name:** Warm Paper  
**Execution Strategy:** Sequential, Test-Driven, Milestone-Gated Engineering Progression  

---

## Roadmap Overview

```
Release Progression
[ R1: Foundation & Design System ]
       │
[ R2: PDF Viewer & Core Inking Engine ]
       │
[ R3: Advanced PDF Editing & Engineering Tools ]
       │
[ R4: Document Conversion & Processing Pipeline ]
       │
[ R5: Document Management & Cloud Storage Integration ]
       │
[ R6: Projects, Workspaces & Drawing Management ]
       │
[ R7: Location Task/Issue Pins & Review Workflows ]
       │
[ R8: Real-Time Multi-User Collaboration & Shared Layers ]
       │
[ R9: Version Control, Offline Sync & External Integrations ]
       │
[ R10: AI Intelligence, Enterprise Reporting & Production Hardening ]
```

---

## Detailed Release Breakdown

### Release 1: Foundation, Infrastructure & Design System
- **Deliverables:**
  - Monorepo repository setup (pnpm workspaces / Turborepo).
  - Production design system implementation matching `warm-paper-reference.png`:
    - Warm cream/ivory surfaces (`#FAF6F0`, `#FBF8F2`, `#FFFFFF`).
    - Golden amber buttons and interaction tokens (`#F5A623`, `#D98200`).
    - Charcoal typography and format badge components (PDF, Word, Excel, PPT).
    - Sticky note card components (Yellow, Lavender, Sage, Peach).
  - Adaptive layout shells: Mobile 4-tab bar, Tablet rail, Desktop 4-pane engineering shell.
  - PostgreSQL 16 database initialization with baseline migrations (Tenants, Users, Workspaces).
- **Dependencies:** None.
- **Technical Complexity:** Low–Medium.
- **Acceptance Criteria:**
  - Design system components achieve 100% pixel alignment with `warm-paper-reference.png`.
  - Contrast ratios meet WCAG 2.1 AAA for charcoal text on cream backgrounds ($> 7:1$).
  - Responsive viewport smoothly toggles between Mobile, Tablet, and Desktop breakpoints without layout breaks.
- **Testing Strategy:** Storybook visual regression testing (Chromatic), Vitest unit tests for theme tokens.

---

### Release 2: PDF Viewer & Core Vector Inking Engine
- **Deliverables:**
  - Integrated PDFium / WebGL rendering engine with progressive tiling and memory caching.
  - Multi-document tab bar with continuous vertical/horizontal scroll and zoom (10% to 6400%).
  - Real-time vector stroke inking with Catmull-Rom spline smoothing and `pointerrawupdate` ingestion.
  - Stylus pressure-to-thickness curve, tilt awareness, and palm rejection heuristic.
  - Standard annotation tools: Pressure Pen, Highlighter, Eraser (Stroke/Point), Text Boxes, Basic Shapes.
  - Local undo/redo stack and annotation history.
- **Dependencies:** Release 1 (Design System & Canvas Shell).
- **Technical Complexity:** High.
- **Acceptance Criteria:**
  - Ink rendering latency is under 16ms (60–120fps) on Apple Pencil and Surface Pen.
  - Renders a 500-page complex PDF specification without memory exhaustion ($< 250MB$ RAM footprint).
  - Annotations serialize to ISO 32000-1 compliant PDF format verifiable in Adobe Acrobat.
- **Testing Strategy:** Automated canvas benchmark harness measuring input-to-render latency; Playwright E2E stylus drag tests.

---

### Release 3: Advanced PDF Editing & Engineering Tools
- **Deliverables:**
  - Calibrated engineering measurements: Length, Area, Perimeter, Protractor.
  - User calibration manager supporting metric (mm, m) and imperial ($1/4'' = 1'-0''$) scales.
  - Snapping engine: Snap to PDF vector endpoints, midpoints, and grid intersections.
  - Engineering line styles (dashed, centerlines) and hatch patterns (concrete, insulation, stipple).
  - Revision clouds, callout text boxes with directional leader lines, custom vector stamps ("APPROVED", "REVISED").
  - Digital signature pad with encrypted local vault storage.
  - Audio note recording and LaTeX equation rendering.
- **Dependencies:** Release 2 (PDF Viewer & Vector Canvas).
- **Technical Complexity:** High.
- **Acceptance Criteria:**
  - Measurement calibration computes distance within $\pm 0.05\%$ accuracy compared to architectural CAD dimensions.
  - Snap-to-geometry locks onto vector vertices within an 8px radius with clear haptic/visual cue.
  - Revision clouds render smooth convex bezier curves.
- **Testing Strategy:** Precision unit tests on geometric math calculations; synthetic PDF CAD sheet benchmark tests.

---

### Release 4: Document Conversion & Processing Pipeline
- **Deliverables:**
  - Containerized isolated conversion sandbox running LibreOffice Headless, Ghostscript, Pandoc, and libvips.
  - True format conversion supporting 19 formats (DOCX, XLSX, PPTX, TIFF, RTF, HTML, etc.) $\leftrightarrow$ PDF.
  - PDF manipulation tools: Visual thumbnail reorder, Split, Merge, Rotate, Delete, Extract, Insert blank/grid page.
  - PDF Compression engine (downsampling images, stripping unused fonts and streams).
  - Password encryption (AES-256), permissions locking, and PDF/A archiving export.
  - AcroForms and XFA interactive form filling and data export.
- **Dependencies:** Release 1 (Backend Core) & Release 2 (PDF Engine).
- **Technical Complexity:** High.
- **Acceptance Criteria:**
  - Zero fake conversions: Converted files preserve document formatting, typography, and spreadsheet gridlines.
  - Conversion workers run in air-gapped containers with dropped network capabilities and strict 60s timeouts.
  - Form field entries correctly save into PDF interactive forms without flattening corruption.
- **Testing Strategy:** Golden-file regression suite converting 100+ sample files per format; sandbox fuzzing for malicious macro execution.

---

### Release 5: Document Management & Cloud Storage Integration
- **Deliverables:**
  - "My Documents" and "All Tools" directory views matching `warm-paper-reference.png`.
  - Content-Addressable Storage (CAS) on S3/R2 with SHA-256 deduplication.
  - Cloud storage OAuth2 integrations: Google Drive, Microsoft OneDrive, Dropbox.
  - Background two-way synchronization, folder watching, and batch file uploads.
  - Fast document search with metadata filters and thumbnail previews.
- **Dependencies:** Release 4 (Document Processing).
- **Technical Complexity:** Medium.
- **Acceptance Criteria:**
  - Uploaded files are deduplicated globally across projects using SHA-256 hashes.
  - Direct upload to S3 via pre-signed URLs eliminates gateway bottlenecks for large 500MB files.
  - Connecting Google Drive or OneDrive imports selected files with zero token leakage.
- **Testing Strategy:** Cloud mock integration tests (LocalStack, MinIO); OAuth token rotation integration tests.

---

### Release 6: Projects, Workspaces & Drawing Management
- **Deliverables:**
  - Hierarchical workspace and project management dashboards.
  - Drawing package batch ingestion with automated sheet splitting.
  - Automated Title Block Recognition: OCR extracts Sheet Number (e.g. `A-101`), Sheet Name, and Revision.
  - Discipline tagging (Architectural, Structural, MEP, Civil) and drawing set index tree.
  - Clickable architectural detail callouts (sheet-to-sheet jumping).
- **Dependencies:** Release 1 (DB Schema) & Release 3 (Canvas) & Release 5 (Storage).
- **Technical Complexity:** High.
- **Acceptance Criteria:**
  - Ingesting a 50-sheet drawing package splits into 50 indexed sheets in under 30 seconds.
  - Title block OCR achieves $> 95\%$ accuracy on standard architectural borders.
  - Clicking a detected callout ("See Detail 3 / S-201") opens sheet S-201 at the target detail coordinate.
- **Testing Strategy:** OCR validation on 200 real-world architectural title blocks; integration tests for package splitting pipelines.

---

### Release 7: Location Task/Issue Pins & Review Workflows
- **Deliverables:**
  - Spatial pin engine: Drop task and issue pins onto $(u, v)$ normalized coordinates on any blueprint.
  - Distinct Task (work item) and Issue (punch list, defect, RFI) data pipelines.
  - Pin popover with title, priority badge, assignee, status, and direct link to thread discussion.
  - Centralized project-wide Task & Issue Register with filtering, sorting, and export to CSV/PDF.
  - Formal Review & Approval workflow engine: review packages, status transitions (`Needs Review`, `Approved`, `Revision Required`), and digital sign-offs.
- **Dependencies:** Release 6 (Drawing Management).
- **Technical Complexity:** High.
- **Acceptance Criteria:**
  - Pins maintain exact coordinate locations regardless of window resize, DPI, or canvas rotation.
  - Moving a pin logs an immutable audit event in the activity ledger.
  - Generating a review set creates a stamped approval certificate with reviewer signature vector.
- **Testing Strategy:** Playwright coordinate precision tests; Cypress review state-machine transition tests.

---

### Release 8: Real-Time Multi-User Collaboration & Shared Layers
- **Deliverables:**
  - WebSocket gateway cluster backed by Redis 7 and Yjs CRDT room managers.
  - Multi-user live collaborator cursors, selection indicators, and active sheet presence.
  - Multi-layer markup architecture:
    - Public Master Layer (synced live with project team).
    - Private Draft Layer (local to author until published).
    - Discipline Layers (toggle visibility and locks).
  - Sub-50ms delta replication with conflict-free merge guarantees.
- **Dependencies:** Release 2 (Inking Canvas) & Release 6 (Drawings) & Release 7 (Pins).
- **Technical Complexity:** Very High.
- **Acceptance Criteria:**
  - 20 concurrent users annotating the same drawing sheet simultaneously experience zero dropped strokes or lock freezes.
  - Changes made in a Private Draft layer never leak to the Public Master layer until explicitly published.
  - WebSocket disconnection automatically attempts reconnection with exponential backoff and zero state loss.
- **Testing Strategy:** Distributed load testing using k6 and Headless Chrome clusters simulating 50 concurrent inking users.

---

### Release 9: Version Control, Offline Synchronization & External Integrations
- **Deliverables:**
  - Multi-revision drawing management: automatic revision numbering (`Rev A`, `Rev B`), revision history.
  - Chromatic Revision Overlay: Visual diffing (Old in Red/Magenta, New in Blue/Cyan, Unchanged in Gray).
  - Synchronized side-by-side split screen revision comparison.
  - Selective markup carry-forward tool to migrate unresolved pins to the new revision.
  - Offline-first sync engine: Client-side storage (IndexedDB / SQLite), local mutation queue, and vector clock reconciliation upon reconnect.
  - External AEC integrations: Procore two-way RFI sync, Autodesk BIM 360 / ACC.
- **Dependencies:** Release 7 (Pins & Reviews) & Release 8 (Real-Time Collab).
- **Technical Complexity:** Very High.
- **Acceptance Criteria:**
  - Offline engineer can create 100+ annotations and 10 task pins on site; upon reconnecting to Wi-Fi, all changes sync seamlessly without merge conflicts.
  - Chromatic overlay clearly highlights structural changes (e.g. moved wall or shifted column) with sub-pixel alignment.
- **Testing Strategy:** Network-throttling / chaos tests disconnecting clients mid-stroke; visual diffing pixel-comparison tests.

---

### Release 10: AI Intelligence, Enterprise Reporting & Production Hardening
- **Deliverables:**
  - Privacy-first AI engine: Document summarization, grounded Q&A with page citations, and automatic meeting notes from comment threads.
  - Smart specification task extraction (auto-detect punch list items from text).
  - Executive project reports, drawing register exports, and task audit logs.
  - Enterprise security hardening: SOC2 compliance audit trails, AES-256 data encryption at rest and in transit, SSO (SAML 2.0 / OIDC).
  - Production deployment architecture (Kubernetes Helm charts, multi-region database failover, edge CDN).
- **Dependencies:** All previous releases (Releases 1 through 9).
- **Technical Complexity:** High.
- **Acceptance Criteria:**
  - Zero customer document data is transmitted to AI endpoints without explicit user opt-in consent.
  - Penetration testing reports zero critical or high-severity vulnerabilities.
  - End-to-end system uptime SLA meets 99.95% under simulated peak enterprise load.
- **Testing Strategy:** Red-team security penetration audit; load testing at 10,000 active WebSocket connections.

