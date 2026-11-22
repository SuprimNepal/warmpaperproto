# Warm Paper — Technical Risks & Critical Engineering Challenges

**Document Purpose:** In-depth technical risk analysis, failure mode identification, performance bottlenecks, and concrete architectural mitigations across the 7 most demanding technical domains of Warm Paper.

---

## 1. Risk Matrix Overview

| # | Technical Challenge Domain | Severity | Complexity | Primary Failure Mode | Architectural Mitigation Strategy |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | Real-Time Document Collaboration | Critical | Very High | Canvas lag, WebSocket saturation, desynchronized drawing state across 20+ concurrent users. | Per-sheet Yjs CRDT room partitioning, binary update streaming, Redis Pub/Sub cluster, decoupled render loop. |
| **2** | Annotation Synchronization & Scale | High | Very High | Memory blowout and frame drop when rendering 10,000+ vector strokes on a 200MB architectural CAD drawing. | Spatial quadtree indexing, viewport culling, offscreen WebGL tile render buffers, non-blocking worker thread smoothing. |
| **3** | Drawing Revision Overlays & Diffing | High | High | False differences caused by slight PDF crop box shifts, DPI mismatches, or scan rotations. | Two-point affine tie-point calibration, vector-layer XOR chromatic blending (Magenta/Cyan), sub-pixel normalization. |
| **4** | Task Pins & Spatial Coordinate Mapping | High | Medium | Pins drifting away from intended blueprint features when zoomed, rotated, or when sheets have non-standard crop boxes. | Normalized $[0.0, 1.0]$ unit coordinates relative to PDF `CropBox`, rotation transform matrix, dynamic clustering at low zoom. |
| **5** | Offline Synchronization & Conflicts | Critical | Very High | Data loss, duplicated pins, or corrupted drawing history after hours of offline field inking. | Local append-only mutation queue in IndexedDB/SQLite, CRDT vector clocks for markups, deterministic LWW for task statuses. |
| **6** | Genuine Document Conversion Fidelity | High | High | Macro exploits, server DoS (zip bombs), memory leaks in LibreOffice, font substitution errors. | Air-gapped container sandboxes (gVisor), dropped network egress, strict resource/time limits, pre-bundled Microsoft/Google fonts. |
| **7** | Cross-Platform Stylus & Palm Rejection | High | High | Inking lag ($> 30ms$), jagged strokes, accidental palm marks on iPads and Surface tablets. | `pointerrawupdate` unbuffered event loop, coalesced points, Catmull-Rom smoothing, contact area palm filter, native PencilKit bridges. |

---

## 2. Deep Dive: Technical Challenges & Mitigations

### 2.1 Challenge 1: Real-Time Multi-User Document Collaboration
- **The Problem:** Architects and engineers frequently review large drawing packages together during live coordination meetings. If 15 collaborators pan, zoom, and draw simultaneously, broadcasting raw mouse events quickly saturates WebSocket bandwidth and locks browser UI threads.
- **Root Cause Analysis:**
  - Broadcasting JSON-serialized vector objects on every mouse move creates massive message volume ($\sim 120 \text{ msgs/sec per user} \times 15 = 1,800 \text{ msgs/sec}$).
  - Naive Operational Transformation (OT) requires a centralized server to serialize and transform every single point, creating latency bottlenecks.
- **Architectural Solution:**
  1. **Binary CRDT Streaming:** Use `Yjs` with compact lib0 binary encoding. Incomplete strokes are rendered locally in a temporary scratch buffer; only completed stroke paths or batched delta chunks are committed to the Yjs document.
  2. **Presence Decoupling:** Live collaborator cursors and viewports bypass the CRDT persistence engine entirely, traveling over an ephemeral WebSocket channel with 30Hz throttle and client-side spline interpolation.
  3. **Room Sharding by Sheet:** Instead of synchronizing the entire 100-page project in one monolithic socket room, rooms are dynamically scoped to the active sheet (`project:X:drawing:Y:sheet:Z`). When a user flips pages, they unsubscribe from the previous sheet room and subscribe to the new sheet room in $< 20ms$.

---

### 2.2 Challenge 2: Annotation Synchronization & Canvas Performance at Scale
- **The Problem:** Large civil and structural engineering drawings often accumulate tens of thousands of vector marks, measurements, and text callouts over months of construction. Redrawing all 10,000 vector strokes on every pan/zoom frame causes catastrophic frame drops ($< 15fps$).
- **Architectural Solution:**
  1. **Spatial QuadTree Indexing:** Every annotation's bounding box is indexed in a client-side QuadTree. During canvas render passes, only annotations intersecting the current viewport bounding box are submitted to the renderer.
  2. **Layered Offscreen Raster Caching:** The canvas is split into three hardware-accelerated planes:
     - *Background Plane:* Pre-rendered PDF page tiles (cached in WebGL textures).
     - *Static Annotation Plane:* Flattened bitmap buffer of existing committed annotations.
     - *Active Scratch Plane:* Lightweight dynamic layer rendering only the current active inking stroke.
     When a stroke finishes, it is burned into the static annotation plane, maintaining a constant 60–120fps regardless of total annotation count.

---

### 2.3 Challenge 3: Drawing Revision Management & Chromatic Overlays
- **The Problem:** In AEC, Revision B often contains subtle modifications (e.g., a duct moved 6 inches, a column shifted). Visual overlays must highlight these changes instantly. However, architects frequently re-export PDFs from Revit/AutoCAD with slightly different page origins, margins, or title block shifts, causing the entire sheet to register as a false difference.
- **Architectural Solution:**
  1. **Two-Point Affine Calibration:** The user selects two known static reference points common to both revisions (e.g., structural grid intersections A-1 and D-4). Warm Paper computes the affine transformation matrix $[T]$ (translation, rotation, scale):
     $$\begin{bmatrix} x' \\ y' \\ 1 \end{bmatrix} = \begin{bmatrix} s \cos\theta & -s \sin\theta & t_x \\ s \sin\theta & s \cos\theta & t_y \\ 0 & 0 & 1 \end{bmatrix} \begin{bmatrix} x \\ y \\ 1 \end{bmatrix}$$
  2. **Chromatic Vector Diff Shaders:**
     - Revision A (Old) is rendered into the Red channel.
     - Revision B (New) is rendered into the Cyan (Green + Blue) channel.
     - Elements identical in both align to form a neutral dark gray/black.
     - Added elements glow in vivid Cyan; deleted/moved elements glow in vivid Magenta/Red.

---

### 2.4 Challenge 4: Spatial Task Pins & Location Invariance
- **The Problem:** Task pins placed on a blueprint must point to the exact physical door, pipe, or rebar detail across all devices, DPIs, canvas rotations, and sheet revisions.
- **Architectural Solution:**
  1. **Normalized Unit Coordinates:** Pin coordinates are stored strictly as unit fractions $(u, v) \in [0.0, 1.0]$ relative to the PDF's unrotated `MediaBox`/`CropBox` points.
  2. **Screen Coordinate Re-projection:**
     $$x_{screen} = (u \times W_{pdf} \times S) + \Delta x_{pan}, \quad y_{screen} = (v \times H_{pdf} \times S) + \Delta y_{pan}$$
     Where $S$ is current zoom scale and $(\Delta x, \Delta y)$ is pan translation.
  3. **Revision Migration Engine:** When a new revision is uploaded, a migration wizard maps unresolved pins to the new sheet using the calculated affine alignment matrix, warning users if an anchored element has moved significantly.

---

### 2.5 Challenge 5: Offline Synchronization & Field Operation
- **The Problem:** Field engineers work in basements and remote construction sites with zero cellular connectivity for hours. They may create hundreds of markups, drop punch-list pins, and update task statuses while teammates in the office update the same project online.
- **Architectural Solution:**
  1. **Append-Only Local Mutation Log:** All offline operations write to an IndexedDB / SQLite transaction log with monotonic `UUIDv7` identifiers and local vector clocks.
  2. **Hybrid Resolution Model:**
     - *Vector Inking & Annotations:* Merged via Yjs CRDTs. Concurrent strokes never overwrite each other; they simply coexist on their respective layers.
     - *Task & Issue Metadata (Status, Assignee):* Resolved via deterministic Last-Write-Wins (LWW) based on NTP-synchronized client timestamps. If an offline change conflicts with an online change, the user is notified with an inline reconciliation banner allowing them to review or revert.

---

### 2.6 Challenge 6: Genuine Universal Document Conversion
- **The Problem:** Converting multi-format documents (DOCX, XLSX, PPTX, TIFF) to high-fidelity PDF without proprietary cloud APIs requires running headless software like LibreOffice. LibreOffice is vulnerable to crafted file exploits, consumes high memory, and can hang on complex macro scripts.
- **Architectural Solution:**
  1. **Container Isolation (gVisor / Docker):** Conversion workers run in lightweight ephemeral containers with read-only root filesystems, zero network egress, and dropped Linux capabilities.
  2. **Strict Timeouts & Watchdog Process:** Each conversion job is wrapped in a hard 60-second watchdog timer. If LibreOffice exceeds 1.5GB of RAM or 60 seconds of CPU, the container is killed and an error is reported gracefully.
  3. **Universal Font Pack:** To prevent ugly font substitution artifacts when converting Office files, the worker containers pre-install the complete Microsoft TrueType core fonts, Google Noto fonts, and standard open-source metric-compatible alternatives (Liberation Fonts).

---

### 2.7 Challenge 7: Cross-Platform Stylus Latency & Palm Rejection
- **The Problem:** Drawing with an Apple Pencil or Surface Pen in standard web browsers often feels sluggish ($\sim 40\text{–}60ms$ latency) compared to native apps like Drawboard PDF or Procreate ($< 16ms$). Resting a palm on the screen triggers unintended gestures or stray lines.
- **Architectural Solution:**
  1. **Direct Pointer Pipeline:** Bind to `window.addEventListener('pointerrawupdate', ...)` which dispatches touch/pen samples immediately upon hardware digitizer read, bypassing the browser's vsync-bound event queue.
  2. **Coalesced Point Processing:** Process all points in `e.getCoalescedEvents()`, ensuring ultra-smooth curves even during rapid handwriting.
  3. **Heuristic Palm Rejection:**
     - If `pointerType === 'pen'`, ignore any concurrent `pointerType === 'touch'` events within a $500ms$ window if their contact area (`width * height`) exceeds a stylus contact profile ($> 15px$).
  4. **Native App Bridge:** For iOS/iPadOS and Windows native builds, bridge directly to native OS inking frameworks (Apple PencilKit on iPadOS; DirectInk / InkCanvas on Windows) for zero-latency hardware inking.

