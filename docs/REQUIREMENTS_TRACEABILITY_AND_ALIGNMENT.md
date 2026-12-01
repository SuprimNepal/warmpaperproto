# Warm Paper — Requirements Traceability, Matrix Reconciliation & Technical Feasibility Dockets

**Document Title:** Master Traceability Matrix & Architectural Feasibility Dockets  
**Source Baseline:** `DRAWBOARD_FEATURE_MATRIX.md` (Benchmark & Target Capabilities) and `DEVELOPMENT_ROADMAP.md` (10-Release Execution Strategy)  
**Author:** Coordinated Architecture & Engineering Team  
**Status:** Approved Master Baseline Specification  

---

# SECTION 1: MASTER FEATURE-TO-RELEASE TRACEABILITY MATRIX

This matrix maps every discrete capability across **Module 1: Warm Paper PDF** and **Module 2: Warm Paper Projects** against the 10 planned releases, validating dependencies, identifying gaps, and establishing testable acceptance criteria.

| # | Feature Name | Module | Feature Matrix Status | Roadmap Release | Technical Dependencies | Current Impl. Status | Testable Acceptance Criteria | Required Verification Strategy | Identified Gaps & Architectural Recommendations |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :--- | :--- | :--- |
| **01** | **Tactile Design System & Layout Shells** | Foundation | Verified | **Release 1** | None | **Complete** (R1 Baseline) | Contrast $> 7:1$; pixel-aligned to `#FAF6F0` & `#F5A623`; zero layout shift across mobile/tablet/desktop. | Storybook visual regression, Vitest token suite, responsive viewport audit. | None. Baseline delivered. |
| **02** | **PDFium WebAssembly & WebGL Rendering** | PDF Core | Verified | **Release 2** | Release 1 | Planned (R2) | Sub-pixel font smoothing; 60fps pan/zoom from 10% to 6400%; memory $< 250\text{MB}$ on 500-page PDF. | Automated canvas latency benchmark; memory leak stress test using 500-page CAD PDF. | Memory pooling required in WebAssembly heap to avoid browser GC stalls. |
| **03** | **Continuous Scroll & Tabbed Workspace** | PDF Core | Verified | **Release 2** | Release 1 | Planned (R2) | Multi-document tabs open in $< 300\text{ms}$; virtualized page viewport renders only visible $\pm 1$ pages. | Playwright scrolling performance test; multi-tab DOM node count audit. | Ensure multi-tab state is preserved when switching between PDF and blueprint sheets. |
| **04** | **Sub-16ms Vector Inking Engine** | PDF Core | Verified | **Release 2** | Release 1, 2 | Planned (R2) | Input-to-pixels latency $< 16\text{ms}$; Catmull-Rom spline smoothing; unbuffered `pointerrawupdate`. | High-speed camera / input latency harness; synthetic stylus path jitter test. | Fallback to standard `pointermove` for browsers lacking `pointerrawupdate` (Safari < 17). |
| **05** | **Pressure Curve & Palm Rejection** | PDF Core | Verified | **Release 2** | Release 2 | Planned (R2) | Stylus contact radius filter ($> 15\text{px}$ touch rejected during pen stroke); velocity dynamic curve. | Manual palm-resting tablet test; simulated simultaneous touch+stylus event harness. | Windows Ink vs Apple PencilKit native platform channels require distinct touch tolerances. |
| **06** | **Standard Annotation Suite** | PDF Core | Verified | **Release 2** | Release 2 | Planned (R2) | 22+ annotation tools serialize to ISO 32000-1; dual-mode eraser (stroke vs point-cut). | Adobe Acrobat roundtrip export test; JSON-to-PDF vector serialization unit tests. | Ensure vector geometry stores normalized PDF points ($1/72\text{ inch}$) alongside screen pixels. |
| **07** | **Calibrated Measurement Engine** | Engineering | Verified | **Release 3** | Release 2 | Planned (R3) | Measurement distance accuracy $\pm 0.05\%$; supports metric (mm, m) and imperial ($1/4'' = 1'-0''$). | CAD dimension calibration benchmark; precision floating-point geometric unit tests. | Auto-accumulating takeoff schedule was missing from R3 deliverables; explicitly added. |
| **08** | **Snapping Engine & Engineering Grids** | Engineering | Verified | **Release 3** | Release 2 | Planned (R3) | Vector endpoint/midpoint magnetic snap within 8px radius; 15°/30°/45° isometric grid guide assist. | Synthetic vector vertex collision tests; interactive grid alignment E2E tests. | High-vertex PDFs require spatial R-Tree / BVH indexing to prevent snapping lag. |
| **09** | **Revision Clouds & Callout Text Boxes** | Engineering | Verified | **Release 3** | Release 2 | Planned (R3) | Revision clouds render smooth convex arc splines; callout leader lines auto-orient arrowheads. | Visual snapshot diffing; text reflow and bounding box collision tests. | Ensure cloud arc radius scales proportionally with document zoom. |
| **10** | **Digital Signatures & Audio Notes** | Engineering | Verified | **Release 3** | Release 2 | Planned (R3) | AES-256 encrypted vector signature vault; audio notes compress to Opus at $< 32\text{kbps}$ anchored to $(u, v)$. | Web Crypto API key validation; Opus audio decoding and spatial playback test. | Audio note duration must have a configurable hard cap (e.g. 120s) to prevent storage bloat. |
| **11** | **Universal Document Conversion Pipeline** | Conversion | Verified | **Release 4** | Release 1, 2 | Planned (R4) | 19 formats converted via containerized LibreOffice/Ghostscript/libvips; zero fake file extension renames. | Golden-file visual regression on 100+ sample files per format; sandboxed execution audit. | Strict 60s timeout and memory limits (1.5GB) required to mitigate malicious macro DoS. |
| **12** | **PDF Page Operations & Compression** | Processing | Verified | **Release 4** | Release 2 | Planned (R4) | Visual drag-and-drop thumbnail reordering; non-destructive compression reduces size by $> 40\%$. | PDF structural stream integrity validation using `qpdf`; AcroForms field preservation test. | Distinguish ISO AcroForms from Adobe proprietary dynamic XFA (provide static flattening for XFA). |
| **13** | **Content-Addressable Storage (CAS) on S3/R2** | Storage | Verified | **Release 5** | Release 4 | Planned (R5) | Files indexed globally by SHA-256; pre-signed direct upload eliminates backend gateway bottleneck. | S3 integration tests using LocalStack/MinIO; SHA-256 hash collision and duplicate upload tests. | Ensure bucket lifecycle policies handle unreferenced draft uploads cleanly. |
| **14** | **Cloud Storage OAuth2 Sync** | Storage | Verified | **Release 5** | Release 5 | Planned (R5) | Two-way sync with Google Drive, OneDrive, Dropbox; zero credential leakage; background polling. | OAuth2 token refresh integration tests; mock cloud drive webhook synchronization tests. | Rate limiting on Google Drive API (1,000 queries per 100s) must be managed with backoff. |
| **15** | **Drawing Package Ingest & Sheet Splitting** | Projects | Verified | **Release 6** | Release 1, 3, 5 | Planned (R6) | 50-sheet architectural package splits into indexed sheets in $< 30\text{s}$; WebP thumbnails generated. | Asynchronous queue load test with 500MB multi-page drawing sets; thumbnail fidelity check. | Heavy PDF page extraction must run on background worker threads to keep API responsive. |
| **16** | **Automated Title Block OCR (Regex)** | Projects | Verified | **Release 6** | Release 6 | Planned (R6) | Sheet Number (e.g. `A-101`), Title, Revision, Date extracted with $> 95\%$ accuracy on standard title blocks. | OCR benchmark against 200 real-world AEC blueprint title blocks; fallback confidence UI test. | Add interactive title-block bounding box adjustment tool for non-standard title blocks. |
| **17** | **Architectural Detail Hyperlinks** | Projects | Verified | **Release 6** | Release 6 | Planned (R6) | Callouts (e.g. "3 / S-201") detected and converted to clickable jump links; hover preview popover. | Detail callout regex parsing test; sheet-to-sheet jump viewport coordinate test. | Bi-directional backlink index ("Where used") should be computed during package ingest. |
| **18** | **Location Task & Issue Blueprint Pins** | Tasks/Issues | Verified | **Release 7** | Release 6 | Planned (R7) | Normalized $(u, v) \in [0.0, 1.0]$ coordinate invariance under zoom, rotate, and DPI changes; clustering. | Playwright responsive viewport coordinate test; multi-pin spatial clustering algorithm test. | In the roadmap, Task comments were split from Canvas threads; explicitly confirmed. |
| **19** | **Centralized Task/Issue Register** | Tasks/Issues | Verified | **Release 7** | Release 7 | Planned (R7) | Filterable register with multi-attribute sorting; export to structured CSV and branded PDF punch lists. | CSV data integrity test; PDF report generation test with embedded thumbnail photos. | Separate Task vs Issue workflows must support independent custom status transitions. |
| **20** | **Review Sets & Digital Approval Workflow** | Reviews | Verified | **Release 7** | Release 6, 7 | Planned (R7) | Configurable review gates (Needs Review $\rightarrow$ Approved); tamper-evident signed certificate generation. | Review state-machine transition tests; digital signature cryptography audit. | Approval certificates must embed cryptographic SHA-256 hashes of all approved sheet revisions. |
| **21** | **Real-Time CRDT Canvas & Presence** | Collab | Verified | **Release 8** | Release 2, 6, 7 | Planned (R8) | 50 concurrent users per sheet; sub-50ms delta sync; live collaborator cursors and selection presence. | Distributed k6 WebSocket load test; network partition recovery and state convergence test. | Room partitioning must be strictly scoped to Drawing Sheet ID to eliminate cross-sheet noise. |
| **22** | **Multi-Layer Transparent Worksheets** | Collab | Verified | **Release 8** | Release 8 | Planned (R8) | Private draft layers never leak to WebSocket room; 1-click "Publish Draft to Public Master" layer. | Security audit on private layer WebSocket isolation; multi-layer z-index composition test. | Layer locks must be enforced on the server to prevent unauthorized edits. |
| **23** | **Drawing Revision History & Overlay Diff** | Revisions | Verified | **Release 9** | Release 7, 8 | Planned (R9) | Chromatic vector diff (Cyan=New, Magenta=Old); two-point affine calibration eliminates crop shift. | Affine transformation matrix calculation unit tests; pixel-diff visual validation tests. | Carry-forward wizard must flag any active pins whose geometry shifted $> 100\text{px}$. |
| **24** | **Offline Sync & Mutation Queue** | Offline | Verified | **Release 9** | Release 8 | Planned (R9) | Local IndexedDB/SQLite append-only queue; vector clock reconciliation on reconnect with zero loss. | Chaos network disconnect/reconnect simulation; concurrent offline edit convergence test. | Local document caching must exist in R2/R5; Release 9 delivers the full CRDT mutation queue. |
| **25** | **AEC Integrations (Procore, ACC, Revit)** | Ecosystem | Verified | **Release 9** | Release 7, 9 | Planned (R9) | Two-way Procore RFI/Submittal sync; Autodesk BIM 360 drawing import via authorized REST APIs. | OAuth2 AEC partner API sandbox tests; webhook payload ingestion unit tests. | Ensure webhooks verify HMAC signatures to reject spoofed external events. |
| **26** | **Privacy-First AI Document Assistance** | AI/Intel | Proposed | **Release 10** | Releases 1–9 | Planned (R10) | Zero customer document retention; grounded Q&A with exact page/bounding box citations; opt-in consent. | LLM citation accuracy and hallucination benchmark; privacy opt-in boundary penetration test. | Provide local/private on-premise LLM endpoint configuration for defense/health clients. |
| **27** | **Enterprise Hardening & Compliance** | Security | Verified | **Release 10** | Releases 1–9 | Planned (R10) | AES-256 encryption at rest/transit; immutable SOC2 audit log; SAML 2.0 / OIDC SSO integration. | Third-party penetration testing; automated SAST/DAST CI/CD security pipelines. | Multi-region database replication with $< 5\text{s}$ recovery point objective (RPO). |

---

# SECTION 2: GAPS, RECONCILIATIONS & ARCHITECTURAL ADJUSTMENTS

Through our cross-document comparison, the following five architectural discrepancies were identified and resolved:

### 1. Ecosystem Integration Bifurcation (Cloud Storage vs. AEC Platforms)
- **The Issue:** `DRAWBOARD_FEATURE_MATRIX.md` grouped cloud storage (Google Drive, OneDrive) and AEC construction platforms (Procore, Autodesk ACC) into a single "Ecosystem Integrations" line item.
- **The Reconciliation:** These belong to fundamentally different technical tiers. Standard cloud storage operates on files and directories (Release 5: Document Management). AEC construction platforms operate on live bi-directional entities like RFIs, submittals, and sheet revisions (Release 9: Version Control & Field Sync). The roadmap correctly separates them, and the matrix is updated to reflect this two-stage delivery.

### 2. Discussion & Contextual Thread Phasing
- **The Issue:** Discussion and comments appear under both Task management and collaborative canvas markup.
- **The Reconciliation:** Phase 1 (Release 7) delivers **Task/Issue-specific threaded comments** (relational, stored in PostgreSQL). Phase 2 (Release 8) delivers **live drawing canvas annotations and ephemeral cursor discussions** (synchronized in real-time via WebSockets and Redis Pub/Sub).

### 3. Takeoff Measurement Schedules & Takeoff Summaries
- **The Issue:** Mentioned in the feature matrix under Engineering Measurement ("Auto-accumulating takeoff schedules, cut/fill calculation hints"), but omitted from the Release 3 deliverable text.
- **The Reconciliation:** Release 3 scope is formally expanded to include the **Measurement Takeoff Schedule Panel**: an automatic tabular readout summing linear feet of walls, square footage of floor finishes, and perimeter calculations directly from calibrated drawing annotations.

### 4. AcroForms vs. Dynamic XFA PDF Architecture
- **The Issue:** `DRAWBOARD_FEATURE_MATRIX.md` and the PRD mention form filling and XFA forms.
- **The Reconciliation:** ISO 32000 standardized interactive forms are **AcroForms**. Dynamic XFA (XML Forms Architecture) was deprecated in PDF 2.0 (ISO 32000-2) and is unsupported by modern open-source PDF rendering engines. Warm Paper's architecture will natively support interactive editing, data extraction, and signing for standard AcroForms, while dynamic XFA will be statically pre-rendered via Ghostscript into read-only vector PDFs to preserve visual fidelity without engine corruption.

### 5. Offline Functionality Phasing
- **The Issue:** Offline operation was listed strictly under Release 9, potentially implying that users cannot view documents offline in earlier releases.
- **The Reconciliation:** 
  - *Tier 1 (Release 2 & 5):* Local document caching (IndexedDB) for offline reading and local file viewing.
  - *Tier 2 (Release 9):* Full multi-user offline synchronization, local append-only mutation queues, and CRDT vector clock reconciliation upon field reconnect.

---

# SECTION 3: TECHNICAL FEASIBILITY DOCKETS & TECHNOLOGY EVALUATIONS

Below are the comprehensive evaluations across the 7 critical engineering domains.

---

### DOCKET 1: PDF Rendering, Tiling & ISO 32000 Serialization
1. **Selected Technology:** Hybrid **PDFium (WebAssembly / Native C++)** + **WebGL Hardware Acceleration** with PDF.js fallback.
2. **Alternatives Evaluated:** Pure JavaScript PDF.js, MuPDF, Foxit SDK, native OS PDFKit.
3. **Selection Rationale:** Google Chrome's open-source PDFium engine compiled to WebAssembly delivers 3x–5x faster rasterization on dense CAD vector drawings than pure JavaScript PDF.js. It provides native font rendering, Type 1/TrueType/OpenType subsetting, and robust memory safety.
4. **Limitations & Constraints:** WebAssembly runs in a 32-bit linear memory space (maximum 4GB). Large 1GB architectural PDFs can trigger out-of-memory errors if rendered naively in full.
5. **Platform & Browser Compatibility:** PDFium WASM is compatible with all modern browsers supporting WebAssembly and WebGL (Chrome 80+, Edge 80+, Safari 14+, Firefox 78+).
6. **Performance Implications:** By rendering visible pages into dynamic WebGL tile textures and maintaining a sliding cache window ($\pm 1$ page), memory usage is kept under $250\text{MB}$ even on a 500-page document.
7. **Security Considerations:** Sandboxed WebAssembly execution prevents memory corruption vulnerabilities in malicious PDFs from breaking out to the host system.
8. **Testing & Verification:** Automated benchmarking comparing render times of a 150MB Arch E CAD sheet across PDFium WASM vs PDF.js; pixel-level regression testing against Adobe Acrobat reference outputs.

---

### DOCKET 2: Vector Inking, Latency & Palm Rejection Pipeline
1. **Selected Technology:** Unbuffered `pointerrawupdate` pipeline + Catmull-Rom cubic spline smoothing + dynamic velocity/pressure width mapping.
2. **Alternatives Evaluated:** Fabric.js, Konva.js, Paper.js, standard 60Hz `pointermove`.
3. **Selection Rationale:** General-purpose 2D canvas libraries throttle to the browser's 60Hz vsync loop, producing 40–60ms latency that feels sluggish with a stylus. Direct binding to `pointerrawupdate` captures 120Hz–240Hz digitizer samples immediately upon hardware interrupt, achieving sub-16ms latency.
4. **Limitations & Constraints:** `pointerrawupdate` is supported in Chromium-based browsers and Edge; Safari on iOS/iPadOS requires falling back to `pointermove` with `e.getCoalescedEvents()`.
5. **Platform Compatibility:** Windows (Surface Pen), iPadOS (Apple Pencil via Safari / WebKit), Android (Samsung S-Pen).
6. **Performance Implications:** Active inking takes place on an unbuffered offscreen WebGL scratch canvas; upon pointer up, the completed stroke is committed to the vector ledger and burned into the static layer bitmap.
7. **Security Considerations:** None (client-side coordinate processing).
8. **Testing & Verification:** Automated latency measurement test using synthetic high-frequency pointer injection; geometric curve fitting validation to ensure Catmull-Rom interpolation does not overshoot sharp corners.

---

### DOCKET 3: Real-Time Collaboration & CRDT Layer Architecture
1. **Selected Technology:** **Yjs (CRDT)** over WebSockets + **Redis 7 Cluster** (Pub/Sub & Presence).
2. **Alternatives Evaluated:** Operational Transformation (OT / ShareDB), Automerge, Liveblocks.
3. **Selection Rationale:** Yjs provides the industry's lowest memory overhead and fastest binary delta encoding (`lib0`). Unlike OT, Yjs requires no centralized coordinator to transform operations, making it inherently resilient to network latency and offline partitioning.
4. **Limitations & Constraints:** CRDT document history grows monotonically over time. A document with 50,000 edits can accumulate garbage.
5. **Architectural Mitigation:** Periodic server-side document compaction: snapshots are committed to PostgreSQL, and the CRDT state vector is compacted to a clean baseline.
6. **Platform Compatibility:** Universally supported across Node.js, Web, Electron, and Mobile WebViews.
7. **Performance Implications:** Scoping WebSocket rooms to the active **Drawing Sheet ID** ensures that an update on sheet A-101 produces zero network traffic for users viewing sheet A-102.
8. **Testing & Verification:** Distributed k6 load testing with 50 headless browser instances concurrently drawing strokes on the same sheet; verifying mathematical state convergence across all clients after simulated network partitions.

---

### DOCKET 4: Genuine Document Conversion Sandbox
1. **Selected Technology:** Containerized worker pool running **LibreOffice Headless**, **Ghostscript**, **Pandoc**, and **libvips (sharp)** in **gVisor / Docker** sandboxes.
2. **Alternatives Evaluated:** Commercial cloud APIs (CloudConvert, Aspose), extension renaming.
3. **Selection Rationale:** Self-hosted open-source processing engines guarantee data privacy (zero external API leakage) and support genuine, high-fidelity conversions across 19 formats.
4. **Security & Hardening:**
   - Worker containers run with `read-only` root filesystems, non-root users, and dropped Linux capabilities.
   - Zero network egress (`--network none`) prevents SSRF and data exfiltration from embedded macros or XXE entities.
   - Strict 60-second watchdog timer and 1.5GB RAM ceiling kill rogue processes (e.g. zip bombs or infinite formatting loops).
5. **Testing & Verification:** Golden-file regression suite converting 100+ sample files per format; fuzz testing with malicious PDF/DOCX payloads to verify sandbox containment.

---

### DOCKET 5: Offline-First Architecture & Field Reconciliation
1. **Selected Technology:** **IndexedDB (via Dexie.js)** on Web; **SQLite** on Native Desktop/Mobile; append-only local mutation log.
2. **Alternatives Evaluated:** LocalStorage (5MB limit, synchronous, inadequate), PouchDB/CouchDB (heavy, slow on large binaries).
3. **Selection Rationale:** IndexedDB and SQLite provide indexed asynchronous storage capable of holding gigabytes of cached blueprint sheets and vector annotations locally on the user's device.
4. **Conflict Resolution Strategy:**
   - *Markups & Vectors:* Handled via Yjs CRDTs. Concurrent strokes on the same or different layers merge without conflict.
   - *Task Statuses & Metadata:* Resolved via deterministic Last-Write-Wins (LWW) utilizing NTP-synchronized timestamps, backed by an immutable activity audit log.
5. **Testing & Verification:** Automated chaos testing: disconnect network, perform 50 annotations and 5 task status changes offline, reconnect network, and verify zero data loss and exact state convergence with the server.

---

### DOCKET 6: Spatial Blueprint Coordinate Invariance & Measurement
1. **Selected Technology:** Normalized Unit Coordinates $(u, v) \in [0.0, 1.0] \times [0.0, 1.0]$ anchored to PDF `CropBox` + Two-point Affine Transformation Matrix $[T]$.
2. **Alternatives Evaluated:** Absolute pixel coordinates, absolute millimeter coordinates.
3. **Selection Rationale:** Absolute screen pixels break whenever viewport size, DPI, or zoom changes. Millimeters break when PDF crop margins are altered during CAD re-export. Normalized unit coordinates relative to the unrotated page geometry ensure mathematical invariance across all devices.
4. **Revision Affine Alignment Formula:**
   $$\begin{bmatrix} x' \\ y' \\ 1 \end{bmatrix} = \begin{bmatrix} s \cos\theta & -s \sin\theta & t_x \\ s \sin\theta & s \cos\theta & t_y \\ 0 & 0 & 1 \end{bmatrix} \begin{bmatrix} x \\ y \\ 1 \end{bmatrix}$$
5. **Testing & Verification:** Precision unit tests verifying that a pin placed on a structural column at $(0.34215, 0.65821)$ remains centered on that column under 50% zoom, 400% zoom, 90° rotation, and Retina/high-DPI scaling.

---

### DOCKET 7: Backend Infrastructure, Scalability & Security
1. **Selected Technology:** **Node.js (NestJS / Fastify with TypeScript)** + **PostgreSQL 16 with PostGIS** + **Redis 7 Cluster** + **S3-compatible CAS (Cloudflare R2 / AWS S3)**.
2. **Selection Rationale:**
   - PostgreSQL provides ACID transactional integrity for users, organizations, permissions, and audit logs.
   - PostGIS enables spatial bounding-box indexing for pins and annotations.
   - S3 CAS with SHA-256 deduplication ensures that an uploaded 200MB drawing package is stored exactly once, even if shared across multiple projects.
   - Direct-to-storage uploads via pre-signed URLs prevent backend API servers from choking on gigabyte-scale blueprint uploads.
3. **Security Standards:**
   - AES-256 encryption at rest (S3 SSE-S3/KMS, PostgreSQL encrypted tablespaces).
   - TLS 1.3 in transit with strict HSTS.
   - Granular RBAC/ABAC enforced at the API gateway layer on every request.
4. **Testing & Verification:** OWASP Top 10 automated security scans; k6 API performance tests verifying sub-50ms p95 response time at 1,000 requests per second.

