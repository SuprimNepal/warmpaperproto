# Warm Paper — Projects Module Specification

**Module Identity:** Warm Paper Projects  
**Benchmark:** Drawboard Projects  
**Purpose:** Comprehensive Engineering Blueprint & Construction Document Management, Team Collaboration, and Multi-Discipline Review  

---

## 1. Module Overview & Functional Pillars

Warm Paper Projects transforms static engineering PDF sets into an interactive, multi-user project workspace. It eliminates blueprint version confusion, streamlines punch list reviews, and connects office architects directly with field contractors.

```
       Warm Paper Projects Hierarchy
┌──────────────────────────────────────────────┐
│  Organization (Enterprise Tenant)           │
│   └── Workspaces (Regional / Team Hubs)      │
│        └── Projects (Commercial Tower B)     │
│             ├── Drawing Packages (50% CDs)   │
│             │    └── Individual Sheets       │
│             │         ├── Revisions (Rev C)  │
│             │         ├── Layers (Public/Priv)
│             │         └── Task / Issue Pins  │
│             ├── Review Sets (Permit Package) │
│             └── Project Task Register        │
└──────────────────────────────────────────────┘
```

---

## 2. Drawing Package Ingestion & Sheet Management

### 2.1 Drawing Package Ingest Pipeline
1. **Multi-Page Blueprint Upload:** Users upload large multi-page PDF blueprint packages (often 50–500 pages, 100MB–1GB in size).
2. **Automated Sheet Splitting Worker:**
   - The backend worker inspects the PDF structure, extracts each individual page into a standalone single-page PDF sheet, and stores it in Object Storage (S3/R2) indexed by SHA-256.
   - Generates high-resolution raster thumbnails (WebP format, 400x300px) for fast visual browsing.
3. **Automated Title Block Recognition (OCR Engine):**
   - Architectural and engineering blueprints feature standardized title blocks (typically located in the bottom-right corner or right margin).
   - The worker executes targeted OCR over title block bounding regions.
   - Extracts:
     - **Sheet Number:** (e.g., `A-101`, `S-201`, `M-001`, `E-302`).
     - **Sheet Title:** (e.g., "Ground Floor Plan", "Foundation Details", "HVAC Riser Diagram").
     - **Revision Index:** (e.g., `Rev 0`, `Rev A`, `Rev 3`).
     - **Issue Date:** (e.g., `2026-11-22`).
     - **Author / Drawn By:** (e.g., `J. Smith`).
   - If OCR confidence is $< 90\%$, the sheet is flagged for quick manual verification in the UI.

### 2.2 Discipline Tagging & Organization
- Drawings are categorized by architectural and engineering disciplines:
  - **A:** Architectural
  - **S:** Structural
  - **M / HVAC:** Mechanical
  - **E:** Electrical
  - **P:** Plumbing
  - **C:** Civil & Site
  - **L:** Landscape
  - **FP:** Fire Protection
- Full-text search allows engineers to filter sheets by number, keyword, tag, or discipline.

### 2.3 Interactive Drawing Navigation & Detail Callout Hyperlinks
- Modern architectural sets contain hundreds of cross-references (e.g., detail indicators reading `"3 / S-502"` or section cuts `"A / A-301"`).
- Warm Paper automatically parses detail bubble text using OCR regex.
- When detected, the callout becomes an interactive clickable hyperlink on the canvas.
- Hovering shows a live preview popover of the target detail sheet.
- Clicking navigates directly to the target drawing, centered on the exact detail coordinate.

---

## 3. Drawing Revision Management & Visual Comparison

Managing revisions is critical to avoid building off obsolete blueprints.

### 3.1 Revision Tracking
- Each drawing maintains an immutable revision ledger (`Rev A` $\rightarrow$ `Rev B` $\rightarrow$ `Rev C`).
- New revisions can be uploaded as individual replacement sheets or as updated drawing packages.
- All historical revisions remain accessible; engineers can step backwards in time to see exactly what was approved at earlier milestones.

### 3.2 Chromatic Revision Overlay (Visual Diff)
- Rather than manually hunting for changes between two 36x24 inch sheets, Warm Paper provides an automatic **Chromatic Overlay Diff**:
  - **Revision A (Prior):** Rendered in the Red/Magenta spectrum.
  - **Revision B (Latest):** Rendered in the Cyan/Blue spectrum.
  - **Unchanged Lines:** Blend into neutral dark charcoal/gray.
  - **Added Geometry:** Highlights in vivid Cyan.
  - **Deleted / Moved Geometry:** Highlights in vivid Magenta.
- **Two-Point Calibration:** If the architect shifted margins between exports, the user clicks two known grid points (e.g. column A-1 and C-3), and the software mathematically re-aligns the sheets with sub-pixel precision.

### 3.3 Synchronized Side-by-Side Comparison
- Dual-canvas view showing Revision A on the left and Revision B on the right.
- Zooming, panning, or rotating either canvas mirrors instantly on the adjacent canvas.

### 3.4 Selective Markup Migration (Carry Forward)
- When Rev B is issued, markups from Rev A do not disappear.
- The project manager can selectively "carry forward" open punch-list items, unresolved RFI pins, or pending engineer notes onto the new revision sheet with full audit history.

---

## 4. Review Sets & Formal Approval Workflows

Warm Paper Projects provides structured review pipelines for contractual submittals, permit sets, and milestone design reviews.

### 4.1 Review Set Configuration
- Create a **Review Set** (e.g., `"100% Schematic Design Review"` or `"Bid Package 3"`).
- Select sheets, assign specific reviewers (Architect, Structural Engineer, Client Rep), and set an approval deadline.

### 4.2 Review Status Lifecycle
```
[ Needs Review ] ──> [ In Progress ] ──┬──> [ Approved ]
                                       ├──> [ Approved as Noted ]
                                       ├──> [ Revision Required ]
                                       └──> [ Rejected ]
```

### 4.3 Digital Sign-Off & Review Certificates
- Reviewers sign off using an encrypted digital signature pad.
- Upon completion of all reviews, Warm Paper generates a formal **Review Certificate PDF** containing:
  - List of all reviewed sheets and revision numbers.
  - Reviewer decision, timestamp, and digital signature.
  - Consolidated list of open and closed markups/issues.
  - Tamper-evident SHA-256 verification seal.

