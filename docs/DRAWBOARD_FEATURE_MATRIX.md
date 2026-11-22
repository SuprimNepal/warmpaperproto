# Warm Paper vs. Drawboard Feature Matrix

**Document Purpose:** Comparative analysis between Drawboard PDF / Drawboard Projects and Warm Paper, distinguishing verified benchmark capabilities from Warm Paper's target implementation and key architectural enhancements.

---

## 1. Feature Comparison Matrix

| Functional Category | Drawboard PDF / Projects Capability | Verification Status | Warm Paper Target Implementation | Warm Paper Enhancements & Differentiators |
| :--- | :--- | :--- | :--- | :--- |
| **Visual Design & Aesthetics** | Dark/Light gray enterprise UI, Windows UWP / modern web style. | Verified (Official UI) | Tactile Warm Cream (`#FAF6F0`), Ivory, and Golden Amber (`#F5A623`) palette. | Organic paper-like feel, custom reader modes (Warm Paper, Sepia, Blueprint, Night), zero eye strain, elegant typography. |
| **PDF Viewing & Engine** | Proprietary PDF engine on Windows UWP; PDF.js / WebAssembly on Web. Fast zoom, continuous scroll. | Verified (Drawboard docs) | Hybrid PDFium / WebGL rendering pipeline with high-DPI tile cache and hardware-accelerated pan/zoom. | Sub-pixel font smoothing, progressive background layer caching, seamless multi-page continuous view with split-screen compare. |
| **Vector Inking & Stylus** | Low-latency stylus inking, pressure sensitivity (Surface Pen, Apple Pencil), palm rejection. | Verified (Drawboard core) | Real-time vector stroke engine with Catmull-Rom interpolation, coalesced event sampling, and ISO 32000-1 vector serialization. | Predictive stroke smoothing, velocity-based dynamic width curves for non-stylus inputs, custom nib simulation (fountain, calligraphy, technical fineliner). |
| **Annotation Tools** | Pen, highlighter, eraser, lines, arrows, clouds, polygons, text boxes, callouts, stamps, signatures. | Verified (Drawboard suite) | Complete 22+ annotation toolset including pressure pen, highlighter, eraser (stroke/point), text, callouts, stamps, and signatures. | Built-in LaTeX math equations, coordinate-anchored audio voice notes, customizable team symbol libraries with drag-and-drop palettes. |
| **Engineering Measurement** | Length, area, perimeter, protractor, calibration with custom scale (e.g. 1:100, 1/4"=1'). | Verified (Drawboard PDF Pro) | Point-to-point length, multi-point polygon area, perimeter, protractor, calibrated scale manager with metric & imperial units. | Auto-accumulating takeoff schedules, cut/fill calculation hints, dimension text auto-alignment, snap-to-PDF vector geometry. |
| **Grids & Snapping** | Grid overlay, snap to grid, snap to document text. | Verified (Drawboard PDF) | Configurable square, isometric 3D sketching, and millimeter engineering grids; snap to vector endpoints, midpoints, and intersections. | 15°/30°/45° isometric drawing assist, magnetic guidelines with auto-distribution and alignment helpers. |
| **Page & File Processing** | Merge, split, rotate, delete, insert, reorder, compress, flatten. | Verified (Drawboard PDF) | Visual thumbnail grid organizer: reorder, extract, duplicate, delete, insert blank/grid/isometric page, rotate, split, merge, compress, flatten. | Advanced PDF/A long-term archiving export, bates numbering for legal/AEC submittals, dynamic angle/opacity watermarks, AcroForms data import/export. |
| **Universal Conversion** | Limited cloud conversions (Office to PDF). | Verified (Drawboard Web) | Genuine server-side conversion pipeline supporting 19 formats (DOCX, DOC, XLSX, XLS, PPTX, PPT, TXT, RTF, HTML, JPG, PNG, WEBP, TIFF, CSV, ODT, ODS, ODP). | True document-processing engine (headless LibreOffice, Ghostscript, libvips, Pandoc) in secure sandboxes. No fake file extension renames. |
| **Drawing Packages & Sheets** | Multi-sheet uploads, automated sheet splitting, drawing set organization. | Verified (Drawboard Projects) | Automated drawing package ingest: multi-page PDF blueprint ingestion, automated sheet splitting, and parent package indexing. | Automated Title Block OCR: auto-extracts Sheet Number (e.g., A-101), Sheet Name, Revision letter, and Date directly into searchable metadata. |
| **Drawing Hyperlinks** | Hyperlinked detail callouts connecting drawings (e.g., jump from plan to section detail). | Verified (Drawboard Projects) | Automatic detection of architectural callouts (e.g. "See Detail 3 / S-201") and interactive clickable navigation between sheets. | Visual popover sheet preview on hover over detail callout before navigating; bi-directional back-linking ("Where used" index). |
| **Markup Layers** | Public shared layers and private draft layers. Contributor toggle. | Verified (Drawboard Projects) | Transparent multi-layer stack: Public Master, Private Personal Draft, and Discipline-specific layers (Architectural, Structural, MEP). | One-click "Publish Selected Drafts" to Public layer, layer opacity slider, revision-bound layer locks, and contributor color coding. |
| **Live Collaboration & Cursors** | Real-time markup sync, collaborator avatars and presence indicators. | Verified (Drawboard Projects) | WebSocket-powered live synchronization with presence gateway: live collaborator cursors, selection highlights, active sheet view indicators. | Sub-50ms canvas cursor interpolation, CRDT-based vector conflict resolution (no locked canvases or lost strokes), bandwidth-efficient binary delta streaming. |
| **Location Task & Issue Pins** | Pin tasks directly onto drawings with title, priority, assignee, due date, photos. | Verified (Drawboard Projects) | Spatial $(u, v)$ coordinate pins on PDF sheets with full issue tracking (status, category, priority, assignee, attachments, comments). | Separate dedicated Task vs Issue registers, custom administrator templates, coordinate-pinned photo attachments with photo markups, multi-pin grouping at high zoom. |
| **Discussion & Comments** | Threaded comments on canvas, @mentions, notifications. | Verified (Drawboard Projects) | Drawing-anchored contextual threads, task comments, @mentions with instant routing to coordinate pins, in-app notification center. | Audio comment recordings, rich Markdown replies with image pastes, unread thread badge counters, email notification digests. |
| **Review & Approvals** | Review workflows: In Progress, Approved, Rejected, Revision Required. | Verified (Drawboard Projects) | Configurable formal review sets: reviewer assignments, deadlines, formal sign-offs, configurable status pipelines. | Formal PDF review certificate generation, sequential or parallel review gates, tamper-evident digital sign-off records with audit ledger. |
| **Version & Revision Control** | Upload new revisions, revision history, drawing overlay comparison. | Verified (Drawboard Projects) | Automatic revision indexing, full version rollback, synchronized side-by-side split screen, and chromatic revision overlay. | Chromatic color-coded overlay diffing (Magenta = Old, Cyan = New, Dark Gray = Unchanged), selective "carry markups forward" wizard. |
| **Offline Operation** | Cached drawings, offline viewing, sync on reconnect. | Verified (Drawboard Projects) | Offline-first client architecture using local IndexedDB/SQLite, local mutation queue, and background sync reconciliation. | Resilient CRDT sync: complete offline markup creation, measurement, and task editing with deterministic conflict resolution upon reconnect. |
| **AI Document Assistance** | No native deep LLM integration in legacy Drawboard. | Proposed Enhancement | Privacy-first AI suite: Summarization, Interactive Q&A with page citations, Note Generation from comments, Specification Task Extraction. | Strict zero-data-retention guarantee, local/private model deployment options, explicit per-document consent requirement. |
| **Ecosystem Integrations** | Integrations with Procore, Revit, BIM 360, Google Drive, OneDrive. | Verified (Drawboard Projects) | Authorized OAuth2 integrations for Google Drive, Microsoft OneDrive, Dropbox, MS Teams, Procore, and ACC/BIM 360. | Automated folder sync, automatic drawing set updates from cloud storage webhooks, Procore RFI/Submittal two-way sync. |

---

## 2. Key Architecture Takeaways

1. **Drawboard Strengths to Match:**
   - Drawboard's signature fluid inking and dedicated radial/fast tool selection.
   - Transparent markup layers that prevent drawing review chaos between architects, engineers, and general contractors.
   - Drawing sheet revision overlay diffing, saving hours of manual blueprint cross-checking.
   - Precise coordinate pin dropping on large format architectural sheets (Arch D/E, A0/A1).

2. **Warm Paper Distinct Advantages:**
   - **Visual Serenity:** A warm, inviting, eye-friendly tactile paper design rather than stark clinical gray software.
   - **Unified Experience:** Seamless integration of personal document productivity (Module 1) and team engineering collaboration (Module 2) in a single platform.
   - **Genuine Processing & Universal Conversion:** 19 file formats converted via authentic sandboxed server engines without proprietary lock-in.
   - **Modern CRDT Inking:** State-of-the-art vector synchronization preventing overwrites even under high concurrent load or unstable site Wi-Fi.

