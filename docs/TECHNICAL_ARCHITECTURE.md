# Warm Paper — Technical Architecture Specification

**Product Name:** Warm Paper  
**Target Platforms:** Responsive Web (Chrome, Edge, Safari, Firefox), Desktop (Windows, macOS, Linux via Electron/Tauri), Mobile & Tablet (iOS/iPadOS, Android)  
**Architecture Style:** Modular Clean Architecture, Offline-First, Microservices / Containerized Services with Event-Driven Real-Time Synchronization  

---

## 1. System Architecture Diagram

```mermaid
flowchart TD
    subgraph Clients["Client Applications"]
        WebDesktop["Desktop & Web App\n(React 19 + TypeScript + Vite / Electron)\nPDFium/WebGL Canvas + Yjs CRDT"]
        MobileTablet["Mobile & Tablet App\n(Flutter / React Native Native-Bridge)\nPencilKit / Android Stylus Engine"]
    end

    subgraph GatewayLayer["API & Gateway Layer"]
        LoadBalancer["Cloudflare / NGINX Reverse Proxy\nSSL Termination, DDoS, Edge Caching"]
        APIGateway["Fastify / NestJS API Gateway\nREST Endpoints, Auth0 / JWT Validation"]
        WSGateway["WebSocket Gateway Cluster\nSocket.io / ws + Redis Adapter"]
    end

    subgraph RealTimeSync["Real-Time Collaboration Engine"]
        YjsServer["Yjs WebSocket / CRDT Room Manager"]
        RedisCluster["Redis 7 Cluster\nPub/Sub, Ephemeral Cursors, Presence & Cache"]
    end

    subgraph CoreServices["Backend Application Services"]
        ProjectService["Project & Drawing Service\n(Sheet Splitting, Title Block OCR)"]
        TaskService["Task, Issue & Pin Service\n(Spatial Coordinates, Pin Clustering)"]
        ReviewService["Review & Approval Workflow Service"]
        NotificationService["Notification & Activity Service"]
        AIService["AI & Intelligence Service\n(LLM Summarization, RAG, Embeddings)"]
    end

    subgraph ProcessingEngines["Document Processing & Conversion Workers"]
        JobQueue["BullMQ / Redis Job Queue"]
        WorkerPool["Containerized Conversion Sandbox\n(LibreOffice Headless, Ghostscript, Pandoc, libvips)"]
        OCREngine["Tesseract OCR / PaddleOCR Engine"]
    end

    subgraph StorageData["Data & Persistence Layer"]
        PostgreSQL["PostgreSQL 16 Primary + Replicas\n(Relational Schema, JSONB, PostGIS Spatial)"]
        ObjectStorage["S3-Compatible Object Storage\n(MinIO / AWS S3 / Cloudflare R2)\nContent-Addressable Storage (CAS)"]
    end

    Clients <-->|HTTPS REST| LoadBalancer
    Clients <-->|WSS WebSockets| LoadBalancer
    LoadBalancer --> APIGateway
    LoadBalancer --> WSGateway

    WSGateway <--> YjsServer
    YjsServer <--> RedisCluster
    WSGateway <--> RedisCluster

    APIGateway --> CoreServices
    CoreServices --> PostgreSQL
    CoreServices --> ObjectStorage
    CoreServices --> JobQueue

    JobQueue --> WorkerPool
    JobQueue --> OCREngine
    WorkerPool --> ObjectStorage
    OCREngine --> PostgreSQL
```

---

## 2. Technology Stack Evaluation & Recommendations

| Architectural Domain | Recommended Technology | Evaluated Alternatives | Rationale & Selection Criteria |
| :--- | :--- | :--- | :--- |
| **Web & Desktop Frontend** | **React 19, TypeScript, Vite, TailwindCSS, Zustand / Jotai** | Vue, Angular, SolidJS | Vast ecosystem for canvas/PDF libraries, ultra-fast Vite HMR, robust state management for complex canvas viewports. Desktop wrapped via **Tauri / Electron** for cross-platform hardware acceleration. |
| **Mobile & Tablet App** | **Flutter (Dart)** with native platform channels for Stylus, OR **React Native** | Native Swift / Kotlin, MAUI | Single codebase for iOS and Android with 120fps Skia/Impeller rendering pipeline. Native platform views bridge to Apple PencilKit and Android Direct Ink / S-Pen API for sub-16ms latency. |
| **PDF Rendering Engine** | **PDFium (WebAssembly / Native)** + **PDF.js fallback** with WebGL/WebGPU hardware acceleration | Native OS PDF kits, MuPDF | PDFium (Google Chrome's open-source engine compiled to WebAssembly) renders complex architectural CAD vector drawings 3-5x faster than pure JavaScript PDF.js, with precise font rendering and memory safety. |
| **Vector Inking & Markup** | **Custom HTML5 Canvas 2D / WebGL Vector Engine** + Catmull-Rom spline smoothing | Fabric.js, Konva.js, Paper.js | Off-the-shelf libraries buckle when handling 10,000+ vector strokes on a 150MB architectural drawing. A custom lightweight engine utilizing `pointerrawupdate` and WebGL shaders maintains constant 60-120fps. |
| **Real-Time Collaboration** | **Yjs (CRDT)** over WebSockets + **Redis Pub/Sub** | Operational Transformation (OT), Automerge, Liveblocks | Yjs is the industry standard high-performance CRDT library, offering sub-millisecond local updates, compact binary encoding, and peerless conflict-free merging for vector paths, text, and layer states. |
| **API & Backend Framework** | **Node.js (NestJS / Fastify with TypeScript)** | Go, Python, Elixir | High developer velocity, TypeScript end-to-end type safety, asynchronous event loop ideal for WebSocket orchestration, rich BullMQ job queue integration. |
| **Database** | **PostgreSQL 16** with **PostGIS** extension | MongoDB, MySQL, CockroachDB | Unmatched reliability, ACID guarantees, native JSONB support for annotation geometry, and PostGIS for spatial bounding box searches and blueprint coordinate $(u, v)$ pin proximity indexing. |
| **Caching & Ephemeral State** | **Redis 7 (Redis Stack)** | Memcached, KeyDB | In-memory storage for active presence, collaborator cursor coordinates $(x, y)$, WebSocket session routing, distributed locking, and BullMQ task queues. |
| **File & Object Storage** | **S3-Compatible Storage (Cloudflare R2 / AWS S3 / MinIO)** | Local disk, GlusterFS | Content-addressable storage (CAS) indexed by document SHA-256 hash. R2/S3 offers infinite scalability, geo-redundancy, pre-signed URLs for secure direct-to-client uploads, and zero-egress fees (R2). |
| **Document Conversion Sandbox** | **Containerized Workers: LibreOffice (Headless), Ghostscript, Pandoc, libvips (sharp), Calibre** | CloudConvert API, Aspose | High fidelity, fully self-hosted, secure air-gapped sandboxes (gVisor / Docker) to protect against malicious macro attacks and memory corruption during parsing of DOCX/XLSX/PPTX/TIFF. |
| **OCR Engine** | **Tesseract OCR (v5.x) & PaddleOCR** | Google Cloud Vision, AWS Textract | High-accuracy local/self-hosted OCR engine for document indexing, searchable PDF generation, and drawing title block extraction without third-party vendor lock-in or privacy leakage. |

---

## 3. Detailed Component Architecture

### 3.1 PDF Rendering & Vector Inking Pipeline

```mermaid
sequenceDiagram
    autonumber
    actor User as Engineer / Stylus
    participant Surface as Canvas Surface (HTML5/WebGL)
    participant Smoother as Inking Pipeline (Catmull-Rom)
    participant LocalCRDT as Local CRDT Store (Yjs Doc)
    participant LocalDB as Client Cache (IndexedDB/SQLite)
    participant WSServer as WebSocket Gateway
    participant RedisPub as Redis Cluster
    actor Peer as Remote Collaborators

    User->>Surface: Pointer Down / Move (pointerrawupdate + pressure)
    Surface->>Smoother: Raw Point (x, y, pressure, tilt)
    Smoother->>Surface: Immediate Local Render (Sub-16ms)
    User->>Surface: Pointer Up (Stroke Completed)
    Smoother->>LocalCRDT: Commit Vector Stroke (UUID, Path, Color, Width)
    LocalCRDT->>LocalDB: Persist Snapshot & Delta Log
    LocalCRDT->>WSServer: Stream Binary CRDT Update (Y.encodeStateAsUpdate)
    WSServer->>RedisPub: Publish Room Update
    RedisPub->>Peer: Broadcast Binary Update to Active Sheet Peers
    Peer->>Peer: Remote CRDT Merge & Canvas Repaint
```

#### Vector Inking Optimizations:
1. **Unbuffered Pointer Events:** Bind to `pointerrawupdate` to bypass the browser's 60Hz event dispatching loop, capturing high-frequency (120Hz-240Hz) stylus input directly from Apple Pencil / Surface Pen digitizers.
2. **Coalesced Point Extraction:** Access `event.getCoalescedEvents()` to capture every coordinate reported between animation frames.
3. **Catmull-Rom Spline Interpolation:** Transform discrete pointer coordinates into smooth cubic polynomial curves.
4. **Variable Stroke Width:** Calculate instant width $W_i = W_{base} \times (pressure^\alpha) \times velocity\_factor$.
5. **Palm Rejection Algorithm:** Reject touch events whose contact geometry (`contactArea` or `width`/`height`) exceeds normal stylus stylus radius ($> 12px$) when active pen input is detected within the last 500ms.

---

### 3.2 Real-Time Collaboration & CRDT Topology

To prevent canvas desynchronization across dozens of active engineers on a multi-page drawing set, Warm Paper partitions real-time rooms by **Drawing Sheet ID**:
- **Room Key:** `project:{projectId}:drawing:{drawingId}:sheet:{sheetIndex}`
- **Yjs Document Model:**
  - `yLayers`: `Y.Map<LayerId, Y.Map<string, any>>` (Layer metadata, visibility, locks).
  - `yAnnotations`: `Y.Map<AnnotationId, Y.Map<string, any>>` (Vector paths, shapes, text, measurements).
  - `yPins`: `Y.Map<PinId, Y.Map<string, any>>` (Task/Issue location pins).
  - `yPresence`: Ephemeral WebSocket channel (Cursors, viewports, selection highlights).

**Private vs. Public Layer Isolation:**
- *Public Layers* synchronize bi-directionally with the room Yjs document.
- *Private Draft Layers* exist exclusively within the local client's Yjs sub-document and are persisted only to the author's private database partition until explicitly "Published".

---

### 3.3 Genuine Document Conversion Engine Architecture

To ensure zero fake conversions, all conversions are orchestrated via a secure background worker pipeline:

```mermaid
flowchart LR
    Upload[User Uploads File\ne.g., DOCX / XLSX / TIFF] --> Storage[Upload to Object Storage]
    Storage --> Queue[Enqueue Conversion Job in BullMQ]
    Queue --> Worker[Isolated Sandbox Worker\nDocker / gVisor Container]
    
    subgraph EngineExecution["Sandbox Processing"]
        direction TB
        Detect[Detect MIME & Magic Bytes]
        Route{Format Router}
        LibreOffice[LibreOffice Headless: DOCX/XLSX/PPTX/ODT]
        Ghostscript[Ghostscript: PostScript/PDF/PDF-A]
        Vips[libvips: TIFF/WEBP/PNG/JPEG]
        Pandoc[Pandoc: Markdown/HTML/RTF]
    end

    Worker --> EngineExecution
    Detect --> Route
    Route --> LibreOffice
    Route --> Ghostscript
    Route --> Vips
    Route --> Pandoc

    EngineExecution --> Result[Output Converted Stream\ne.g., Vector PDF or Target Format]
    Result --> CAS[Store in Object Storage\nIndexed by SHA-256]
    CAS --> Notify[Push Completion Event via WebSocket to User]
```

#### Conversion Security & Hardening:
- **Container Sandboxing:** Worker processes run in ephemeral, non-root, unprivileged containers with dropped Linux capabilities (`CAP_NET_RAW`, `CAP_SYS_ADMIN` disabled).
- **Network Isolation:** Conversion worker containers have `no-internet` egress, preventing SSRF attacks through malicious macro scripts or external entity inclusions (XXE).
- **Resource Constraints:** Hard CPU quota (max 2 cores), memory limits (max 1.5GB per task), and strict 60-second timeouts to eliminate DoS via zip bombs or recursive rendering loops.

---

### 3.4 Spatial Coordinate System for Blueprint Task Pins

To ensure pins remain positioned at the exact architectural location across varying zoom levels, DPI displays, viewport rotations, and device aspect ratios, coordinates are **strictly normalized**:

$$\text{Normalized Coordinates } (u, v) \in [0.0, 1.0] \times [0.0, 1.0]$$

$$u = \frac{x_{canvas} - x_{page\_origin}}{width_{page}}, \quad v = \frac{y_{canvas} - y_{page\_origin}}{height_{page}}$$

- **PDF CropBox Anchoring:** $(u, v)$ is calculated relative to the PDF page's native `CropBox` / `MediaBox` bounding box.
- **Rotation Invariance:** Normalized coordinates transform deterministically under 90°, 180°, and 270° rotations.
- **Revision Georeferencing / Alignment:** When a new revision is uploaded with slightly shifted crop boundaries, calibration tie-points (e.g., column intersections A-1 and D-4) are used to compute an affine transformation matrix, automatically re-projecting task pins to their correct structural locations.

---

### 3.5 Offline-First Synchronization Architecture

1. **Client Persistence:**
   - Web: `IndexedDB` wrapped via `Dexie.js`.
   - Desktop/Mobile: `SQLite` embedded database with encrypted storage.
2. **Local Mutation Queue:**
   - Every user action (create mark, move pin, change task status) is assigned a monotonic `UUIDv7`, an incrementing logical sequence number, and a client timestamp.
   - Operations write immediately to the local cache and the local mutation queue.
3. **Reconnection & Sync Replay:**
   - The sync manager detects network availability via heartbeat ping.
   - Upon reconnection, the client requests the server's current state vector (`Y.encodeStateVector`).
   - The client computes missing deltas (`Y.encodeStateAsUpdate`) and streams them to the server.
   - The server validates permissions, ingests deltas into the persistent Yjs ledger, and broadcasts deltas to active room peers.
   - The server sends missing remote deltas back to the client, which merges them seamlessly into the local document.

