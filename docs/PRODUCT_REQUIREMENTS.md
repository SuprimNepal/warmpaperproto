# Warm Paper — Product Requirements Document (PRD)

**Product Name:** Warm Paper  
**Tagline:** Professional Document Productivity, PDF Engineering & Collaborative Drawing Management  
**Benchmark:** Drawboard PDF & Drawboard Projects  
**Visual Reference:** Warm cream, beige, linen, and golden-amber visual identity (`warm-paper-reference.png`)  
**Version:** 2.0 (Master Unified Specification)  
**Status:** Architecture & Specification Phase  

---

## 1. Executive Summary & Product Vision

**Warm Paper** is an all-in-one document productivity, professional PDF annotation, document processing, and engineering project collaboration platform designed for architecture, engineering, construction (AEC), design, legal, and enterprise teams.

The product bridges two foundational paradigms:
1. **Warm Paper PDF:** A fast, responsive, tactile PDF reader, vector annotation studio, engineering measurement suite, and document processor that delivers desktop-class stylus inking, calibrated measurement, and genuine format conversions.
2. **Warm Paper Projects:** A cloud-synchronized collaborative engineering workspace providing multi-user drawing reviews, transparent markup layers (private draft vs. public shared), location-anchored task/issue pins on blueprints, multi-revision overlays, and formal review/approval workflows.

### 1.1 Core Value Propositions
- **Human-Centric & Tactile Aesthetic:** Rejecting sterile corporate gray dashboards in favor of an organic, warm cream/linen palette (`#FAF6F0`, `#FBF8F2`, `#F5A623`) that feels like working on premium architectural bond paper.
- **Sub-16ms Inking & Vector Fidelity:** Pressure-sensitive, lag-free stylus ink with palm rejection, Catmull-Rom spline smoothing, and ISO 32000-1 (PDF) specification compliance.
- **Engineering-Grade Precision:** Calibrated imperial/metric measurements (length, area, perimeter, protractor), snapping, grids, hatch patterns, and engineering line styles.
- **Single Source of Blueprint Truth:** Drawing packages split into individual numbered sheets with automated title-block indexing, multi-revision comparison with color-coded overlays, and location-based pins that turn static blueprints into actionable issue trackers.
- **Genuine Offline-First Architecture:** Local CRDT-based storage allowing field engineers to annotate and pin issues offline on site, syncing seamlessly without merge conflicts once connectivity is restored.

---

## 2. Visual Design & Brand Identity

Warm Paper preserves the aesthetic shown in `warm-paper-reference.png`:

| Design Element | Specification & Values | Purpose / Application |
| :--- | :--- | :--- |
| **Canvas Background** | Warm Cream / Soft Paper (`#FAF6F0`, `#FBF8F2`, `#FFFDF9`) | Eliminates eye strain, creates tactile drafting feel |
| **Primary Brand CTA** | Golden Amber / Warm Honey (`#F5A623`, `#D98200`, `#F7B944`) | Action buttons, active tools, prominent selections |
| **Card & Surface** | Pure White / Light Ivory (`#FFFFFF`, `#F7F3EB`) with 1px border (`#EBE4D8`) | Clean container isolation with subtle warm depth |
| **Typography Color** | Charcoal Brown (`#2D261E`), Muted Taupe (`#6E6559`), Subtle (`#9C9184`) | High contrast readability without harsh pitch black |
| **Document Badges** | PDF (Brick Red `#E53935`), Word (Slate Blue `#1E88E5`), Excel (Forest Green `#43A047`), PPT (Warm Orange `#FB8C00`) | Instant visual recognition in document lists |
| **Note Card Palette** | Soft Lemon (`#FEF9E7`), Pale Lavender (`#F3EBF6`), Sage Tint (`#EBF5ED`), Peach Whisper (`#FDF0EB`) | Visual categorization for quick notes and memos |
| **Corner Radius** | `12px` (Cards/Modals), `8px` (Buttons/Badges), `24px` (Pills/Radial Menu) | Friendly, modern, professional tactile feel |

---

## 3. Module 1: Warm Paper PDF (Productivity & Processing)

### 3.1 PDF Viewer & Navigation
- **High-Performance Rendering:** Multi-threaded PDF rendering with progressive tiling, zoom from 10% to 6400%, sub-pixel text rendering, and vector anti-aliasing.
- **Adaptive Document Workspace:** Single-page, continuous vertical, continuous horizontal, two-page book mode, and presentation/reading mode.
- **Document Navigation:** Fast search with occurrence counter, thumbnail grid with reordering, interactive bookmarks hierarchy, document outline (TOC), and hyperlinked page jumping.
- **Multi-Document Tabs:** Tabbed workspace allowing multiple PDFs and project drawings open simultaneously with split-screen side-by-side viewing.

### 3.2 Vector Annotation Suite
- **Freehand Inking:** Pressure-sensitive pen, fountain pen, and technical fineliner with configurable stroke width (0.25pt to 72pt), opacity, and smoothing.
- **Highlighter:** Text-snapping semi-transparent highlighter with multiply blend mode preserving underlying text legibility.
- **Eraser:** Dual-mode eraser: Stroke Eraser (removes entire stroke) and Point/Precision Eraser (cuts stroke paths).
- **Geometric Shapes:** Rectangles, rounded boxes, ellipses, polygons, polylines, arrows, double-headed arrows, dimension lines, and cloud callouts (revision clouds).
- **Text & Callouts:** Rich text boxes, single-click callout text boxes with directional leader lines and arrowheads.
- **Standard Markups:** Underline, strikethrough, squiggly underline with customizable review colors (e.g., Red = delete, Green = add, Blue = clarification).
- **Media & Assets:** Image insertion (PNG, JPG, SVG), signature capture (draw, type, or upload vector signature with secure local vault), custom engineering and review stamps ("APPROVED", "REVISED", "CONFIDENTIAL", "FOR CONSTRUCTION", custom vector stamps).
- **Interactive Elements:** Hyperlink creation (URL, internal page destination, external project drawing), audio notes (record and attach voice memo pins directly to coordinates), LaTeX equation rendering.
- **Custom Annotation Libraries:** Save frequently used markups, details, callouts, or symbols into a personal or shared team palette for rapid drag-and-drop reuse.
- **History & Undo/Redo:** Unlimited undo/redo stack with detailed annotation history ledger showing author, timestamp, and edit operations.

### 3.3 Advanced Engineering & Measurement Tools
- **Calibrated Length:** Point-to-point measurement with user-defined scale calibration (e.g., $1/4'' = 1'-0''$ or $1:50$, $1:100$). Supports imperial (feet, inches, fractional inches) and metric (mm, cm, m).
- **Area & Perimeter:** Polygon and rectangular area measurement with live perimeter readout and auto-calculated square footage or square meters.
- **Protractor & Angle:** Three-point angle measurement with degree/radian readout.
- **Grids & Guides:** Configurable background grids (standard square, metric millimeter, isometric grid for 3D technical sketching), ruler guides, and margins.
- **Engineering Line Styles:** Continuous, dashed, dotted, dash-dot (centerlines), phantom lines, and custom dash patterns with customizable line caps and joins.
- **Hatch Patterns:** Solid, diagonal, cross-hatch, concrete, stipple, insulation, and earth fill patterns for architectural and structural details.
- **Object Manipulation:** Snapping (snap to PDF geometry/endpoints, snap to grid, snap to 45°/90° angles), multi-select alignment (align left, right, center, distribute horizontally/vertically), object grouping, z-order reordering (bring to front, send to back), and overlay comparison.

### 3.4 PDF Document Processing
- **Page Manipulation:** Insert blank/grid/isometric page, duplicate, delete, extract page range, reorder via visual drag-and-drop thumbnail grid, and rotate (90° CW/CCW, 180°).
- **Document Operations:** Merge multiple PDF files into one, split by page range or bookmark outlines, compress (downsample images, strip unreferenced streams, font subsetting), and flatten annotations into permanent raster/vector PDF content.
- **Security & Standards:** Password encryption (AES-256), permission restrictions (disable printing, copying, modification), PDF/A conversion (PDF/A-1b, PDF/A-2b for long-term archiving).
- **Layout Enhancements:** Custom headers, footers with page numbers ($Page\ X\ of\ Y$), bates numbering for legal/AEC discovery, dynamic text/image watermarks with angle and opacity control.
- **Form Filling:** Interactive AcroForms and XFA form-filling, text fields, checkboxes, radio buttons, dropdowns, digital signature field signing, and form data export/import (FDF/XFDF/JSON).

### 3.5 Universal Document Conversion
Warm Paper supports genuine, high-fidelity conversions without dummy extension renaming. Supported formats:
- **Documents:** PDF $\leftrightarrow$ DOCX, DOC, ODT, RTF, TXT, HTML.
- **Spreadsheets:** XLSX, XLS, ODS, CSV $\rightarrow$ PDF (with gridline, sheet selection, and fit-to-page rules).
- **Presentations:** PPTX, PPT, ODP $\rightarrow$ PDF (slide rasterization/vector preservation).
- **Images:** JPG, JPEG, PNG, WEBP, TIFF $\leftrightarrow$ PDF (multi-page TIFF support, lossless or configurable image compression).
- **Engine Pipeline:** Containerized LibreOffice headless, Ghostscript, Pandoc, and `sharp`/libvips processing workers in an isolated security sandbox.

---

## 4. Module 2: Warm Paper Projects (Engineering Collaboration)

### 4.1 Project & Workspace Management
- **Hierarchical Organization:** Organizations $\rightarrow$ Workspaces $\rightarrow$ Projects $\rightarrow$ Drawing Sets / Folders $\rightarrow$ Drawings & Documents.
- **Project Metadata:** Title, code/number, description, project owner, start/end dates, location, client name, custom tags, and custom fields.
- **Access & Team:** Member assignments with role-based access control, guest invitations with time-limited expiry, and organization-wide permission policies.
- **Search & Filtering:** Global project search, faceted filters (status, owner, date range, discipline), project archiving, and one-click restoration.
- **Project Activity Dashboard:** Live metrics showing total drawings, open issues/tasks, review approval progress, recent contributor activity, and exportable executive audit reports.

### 4.2 Drawing Management & Package Processing
- **Drawing Package Upload:** Batch upload multi-page blueprint PDF sets.
- **Automated Sheet Splitting:** Uploaded drawing packages can automatically be split into individual managed sheets while maintaining package association.
- **Automated Title Block Recognition (OCR/Regex):** Extract sheet number (e.g., `A-101`), sheet title ("Ground Floor Plan"), revision letter (`Rev C`), and date directly from drawing title blocks.
- **Metadata & Discipline Tagging:** Tag drawings by discipline (Architectural, Structural, MEP, Civil, Landscape, Electrical).
- **Reviewer Assignment:** Assign specific sheets or entire sets to designated team reviewers with deadlines.
- **Drawing Navigation & Hyperlinking:** Automatic detection of sheet callouts (e.g., "See Detail 3 / S-201") and click-to-jump navigation between linked drawings.

### 4.3 Collaborative Canvas
- **Multi-User Live Collaboration:** Real-time synchronized markup viewing powered by WebSockets and CRDTs.
- **Live Collaborator Cursors & Presence:** See where active teammates are panning, zooming, and drawing with colored name tags and live cursor pointers.
- **Multi-Layer Markup Architecture:**
  - *Public Layers:* Shared project markups visible to the entire authorized team.
  - *Private Draft Layers:* Personal markup layers visible only to the author; markups can be vetted privately before being published to the public layer.
  - *Discipline Layers:* Dedicated layers per trade (e.g., "Electrical Overlay", "HVAC Coordination").
  - *Layer Management:* Toggle layer visibility, lock layers to prevent edits, reorder z-index, and filter canvas by contributor or timestamp.
- **Multi-Document Canvas & Split View:** View and markup two drawings side-by-side or overlay one drawing on top of another.
- **Shared Canvas Comments & Activity Stream:** Threaded discussions tied directly to drawing regions or annotations.

### 4.4 Location-Based Task & Issue Management
- **Blueprint Pin Dropping:** Drop spatial task/issue pins directly onto exact drawing coordinates $(x, y)$ on any PDF sheet.
- **Rich Task Metadata:**
  - Unique ID (e.g., `#TSK-1042`, `#ISSUE-088`).
  - Title, description, status (Open, In Progress, In Review, Closed, Void).
  - Priority (Low, Medium, High, Critical) with color-coded pin badges.
  - Category / Type (Punch List, RFI, Safety Hazard, Code Violation, Design Change).
  - Assignee and Watchers.
  - Due date and SLA tracking.
  - Photo attachments with in-photo markup, document attachments.
  - Threaded comment discussion with @mentions and activity history log.
  - Linked documents, drawings, and parent/sub-tasks.
- **Dual List Architecture:** Dedicated separate workflows for **Tasks** (action items, work assignments) and **Issues** (defects, punch-list items, RFIs).
- **Custom Admin Configurations:** Custom statuses, categories, types, pin colors, custom icons, and task templates per project.
- **Centralized Project Task Dashboard:** Filter, search, group, and sort all project tasks across all drawings; export task registers to PDF and Excel/CSV.

### 4.5 Discussion & Communication
- **On-Drawing Conversations:** Click any annotation or task pin to open its conversation drawer.
- **Threaded Discussions:** Nested replies, rich text, code snippets, image attachments.
- **Team @Mentions:** Type `@username` to trigger real-time notifications via in-app notification center and email.
- **Contextual Notifications:** Clicking a notification navigates directly to the specific project, opens the target drawing, zooms to the exact coordinate pin, and highlights the relevant thread.

### 4.6 Review and Approval Workflows
- **Formal Review Sets:** Group drawings into a review package with an assigned workflow (e.g., "50% CD Review", "Permit Submittal").
- **Reviewer Roles & Deadlines:** Sequential or parallel reviewer approvals with automated deadline reminders.
- **Status Progression:** Configurable states: `Needs Review` $\rightarrow$ `In Progress` $\rightarrow$ `Approved` / `Approved as Noted` / `Revision Required` / `Rejected`.
- **Sign-Off & Audit History:** Timestamped digital signatures and sign-off records with tamper-evident audit logs.
- **Review Summary Reports:** Generate formal review package summary PDFs complete with stamped approval certificates and punch-list appendices.

### 4.7 Team & Permission Management (RBAC)
Granular permissions across 7 predefined roles:
1. **Owner:** Full organizational control, billing, workspace deletion, license management.
2. **Administrator:** System configuration, role assignment, project creation, organization templates.
3. **Project Manager:** Project management, member assignment, workflow configuration, drawing package uploads, task/issue admin.
4. **Collaborator:** Create public and private markups, create/edit tasks, reply to comments, upload revisions.
5. **Reviewer:** Perform formal reviews, approve/reject drawings, add review notes, create issues.
6. **Reader:** Read-only access to drawings, public markups, and tasks; no editing permissions.
7. **Guest:** Temporary, strictly scoped access to specific drawings or review packages with optional expiry dates.

### 4.8 Version & Revision Management
- **Automatic Revision Numbering:** Upload new sheets or packages to auto-increment revision indices (`Rev A`, `Rev B` or `v1`, `v2`).
- **Visual Revision Overlay (Color-Coded Diff):** Overlay an older revision on top of a newer revision with automatic chromatic diffing (e.g., Old geometry in Magenta/Red, New geometry in Cyan/Blue, Unchanged in Dark Gray).
- **Side-by-Side Comparison:** Synchronized dual-canvas viewer where zooming or panning in Revision A mirrors simultaneously in Revision B.
- **Carrying Markups Forward:** Selectively migrate unresolved markups and active task pins from older revisions to the latest drawing revision.
- **Full Revision History & Rollback:** View any historical revision with its historical annotations intact; restore prior versions if needed.

### 4.9 Offline Functionality & Synchronization
- **Offline Cache:** Store active drawings, metadata, and markups in client-side storage (IndexedDB on Web, SQLite on Desktop/Mobile).
- **Offline Markups & Pins:** Full freedom to draw, annotate, measure, create tasks, and edit issues without active network access.
- **Local Change Queue:** Outgoing modifications are recorded in an append-only local mutation log.
- **Sync Engine & Conflict Resolution:** Upon network reconnection, local mutations are replayed to the WebSocket server using CRDT vector clocks. Non-conflicting edits merge seamlessly; concurrent conflicting edits (e.g., task status modified by two users offline) resolve via deterministic Last-Write-Wins (LWW) with full audit preservation.
- **Sync Status Indicator:** Real-time UI indicator: `Synced` (Green), `Syncing...` (Amber pulse), `Offline (N changes queued)` (Soft Gray).

### 4.10 External Integrations
- **Cloud Storage:** Google Drive, Microsoft OneDrive, Dropbox (two-way sync, folder watching, direct export).
- **Communication:** Microsoft Teams, Slack, Webhooks for task/review event notifications.
- **AEC & Construction Platforms:** Procore (RFI & submittal syncing), Autodesk Construction Cloud / BIM 360 / Revit (drawing import/export), Oracle Aconex (drawing registration).

---

## 5. Module 3: AI & Productivity

All AI features adhere strictly to privacy boundaries: zero data training on customer documents, local/private LLM processing options, and mandatory user opt-in before document text is sent to processing endpoints.

- **AI Document Summarization:** Executive summaries of long contracts, specifications, code documents, and engineering reports.
- **Interactive Document Q&A:** Grounded conversational agent answering queries citing exact page numbers and highlighted paragraphs.
- **AI Rewriting, Translation & Grammar:** Refine notes, rewrite specifications, translate foreign engineering documents across 30+ languages.
- **Intelligent OCR & Search:** Multi-language OCR for scanned drawings and legacy PDFs; full-text vector embeddings for semantic document search.
- **Smart Note Generation:** Automatically convert on-drawing discussion threads and review comments into structured meeting minutes and action items.
- **Automated Document Comparison:** Natural language change summary detailing key contractual or architectural modifications between two document revisions.
- **Task & RFI Extraction:** Automatically parse specifications or review notes to extract actionable tasks, deadlines, and assigned trades.

---

## 6. Updated Application Navigation & Information Architecture

The application adopts an adaptive layout tailored to mobile, tablet, and desktop viewports:

```
Warm Paper Information Architecture
├── 1. Home (Welcome banner, quick action tools, recent documents, active project cards)
├── 2. My Documents (Personal files, search, format filter tabs [All, PDF, Word, Excel, PPT, More])
├── 3. PDF Studio (High-performance multi-tab PDF reading, annotation, measurement canvas)
├── 4. All Tools (Categorized tool directory: Conversion, Document Tools, Edit & Annotate, Engineering)
├── 5. Projects (Organization workspaces, project directory, project cards, activity dashboards)
├── 6. Workspaces (Multi-project team spaces, client portals, shared document repositories)
├── 7. Tasks (Project-wide centralized task and issue register, Kanban, list, calendar, matrix views)
├── 8. Notes (Tactile grid of colored memo cards, project ideas, quick memos, meeting notes)
├── 9. Team (Organization directory, member roles, guest invitations, permission manager)
├── 10. Notifications (Contextual alerts, @mentions, review deadlines, assignment updates)
└── 11. Settings (Privacy controls, appearance, paper reader modes, languages, cloud storage accounts)
```

### 6.1 Viewport Adaptations
- **Mobile (< 768px):** Bottom 4-tab bar (`Home`, `Tools`, `Notes`, `Settings`) + top sliding drawer for `Projects`, `Tasks`, `Team`. Streamlined reading and quick-tool workflows matching `warm-paper-reference.png`.
- **Tablet (768px - 1024px):** Collapsible warm navigation rail with quick-expand drawers; dual-pane document/tool layout optimized for Apple Pencil and stylus touch.
- **Desktop (> 1024px):** Full professional engineering workspace: persistent left navigation sidebar, multi-document tab bar, top utility header, collapsible drawing sheet tree / layer drawer (left), high-performance canvas (center), floating radial tool dock / tool properties bar, and collapsible task/comment inspector drawer (right).

