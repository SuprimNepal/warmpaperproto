# Warm Paper — Collaboration Architecture Specification

**Module:** Real-Time Canvas Collaboration & Layer Synchronization  
**Engine:** Yjs (CRDT) + WebSockets + Redis Pub/Sub  
**Concurrency Target:** 50+ concurrent users per drawing sheet; sub-50ms sync latency  

---

## 1. Collaboration Topology & Room Lifecycle

```mermaid
flowchart TD
    subgraph ClientA["Collaborator A (iPad)"]
        LocalDocA["Yjs Document A\n(Client State)"]
        LocalCanvasA["Canvas UI\n(Sub-16ms Inking)"]
    end

    subgraph ClientB["Collaborator B (Desktop Web)"]
        LocalDocB["Yjs Document B\n(Client State)"]
        LocalCanvasB["Canvas UI\n(Live Cursors)"]
    end

    subgraph GatewayCluster["WebSocket Gateway Cluster"]
        WSNode1["WebSocket Node 1\n(Socket.io / ws)"]
        WSNode2["WebSocket Node 2\n(Socket.io / ws)"]
    end

    subgraph MemorySync["In-Memory Sync Layer"]
        RedisPubSub["Redis 7 Pub/Sub Engine"]
        RedisPresence["Redis Presence & Ephemeral Cursors"]
    end

    subgraph Persistence["Storage & Persistence"]
        YjsRoomManager["CRDT Snapshot & Delta Worker"]
        PostgreSQL["PostgreSQL 16\n(Annotation & Layer Ledger)"]
    end

    ClientA <-->|WSS Binary Updates| WSNode1
    ClientB <-->|WSS Binary Updates| WSNode2

    WSNode1 <--> RedisPubSub
    WSNode2 <--> RedisPubSub

    WSNode1 --> RedisPresence
    WSNode2 --> RedisPresence

    RedisPubSub <--> YjsRoomManager
    YjsRoomManager --> PostgreSQL
```

---

## 2. Multi-Layer Markup Architecture & Sync Rules

To solve the classic architectural review problem of conflicting markups, Warm Paper implements a **Multi-Layer Transparent Worksheet Model**:

```
Layer Hierarchy on Canvas
┌──────────────────────────────────────────────┐
│  Layer 3: Personal Draft Layer (Private)     │ <── Only visible to Author
├──────────────────────────────────────────────┤
│  Layer 2: Discipline Overlay (Electrical)    │ <── Synced to Team; Toggleable
├──────────────────────────────────────────────┤
│  Layer 1: Public Master Layer (Shared)       │ <── Real-time synced to all
├──────────────────────────────────────────────┤
│  Layer 0: Underlying Architectural Blueprint │ <── Immutable vector PDF sheet
└──────────────────────────────────────────────┘
```

### 2.1 Layer Types & Permissions
1. **Public Master Layer:**
   - The official team markup layer.
   - Edits are committed to the room Yjs document and broadcasted live to all connected collaborators.
   - Any authorized collaborator can view; edits require `collaborator` or higher role.
2. **Personal Draft Layers (Private):**
   - An engineer or architect's scratchpad.
   - Enables reviewers to test calculations, sketch rough thoughts, or markup confidential notes without cluttering the public blueprint.
   - Markups in this layer are **never** broadcasted to the WebSocket room. They persist exclusively in the author's private client-side database partition.
   - **Publish Action:** A single click ("Publish to Public Layer") cleanly migrates selected draft annotations into the Public Master Layer.
3. **Discipline Layers:**
   - Dedicated layers per engineering trade (e.g., "Structural Comments", "MEP Clash Notes").
   - Users can toggle layer visibility with eye icons or adjust opacity sliders to declutter dense drawings.

---

## 3. Data Flow & Binary Protocol

### 3.1 Room Addressing
- Real-time rooms are partitioned at the **Sheet** level:
  `room:project:{projectId}:drawing:{drawingId}:sheet:{sheetIndex}`
- This prevents network congestion on large 200-page sets; users only receive traffic for the specific sheet they are viewing.

### 3.2 Ephemeral Presence vs. Persistent CRDT
Warm Paper strictly separates high-frequency ephemeral data from persistent document data:

| Metric | Ephemeral Channel (Presence) | Persistent Channel (CRDT Markups) |
| :--- | :--- | :--- |
| **Payload Content** | Mouse cursor $(x, y)$, stylus hover, active tool, selection box, viewport bounding box. | Vector pen strokes, shapes, text callouts, measurements, task pins. |
| **Protocol** | Lightweight JSON over WebSockets (`30Hz` throttle). | Compact binary Yjs updates (`lib0` encoded). |
| **Persistence** | In-memory Redis only; TTL = 10 seconds. | PostgreSQL database + local client IndexedDB/SQLite. |
| **Conflict Handling** | Last-Write-Wins (Discard on disconnect). | Yjs CRDT mathematically provable conflict-free merge. |

---

## 4. Reconnection & Offline Sync Protocol

```mermaid
sequenceDiagram
    autonumber
    actor User as Field Engineer
    participant Client as Client Sync Engine
    participant LocalDB as IndexedDB / SQLite
    participant Server as Yjs Gateway Server
    participant DB as Postgres Ledger

    Note over User,Client: Network Drops (Offline in Basement)
    User->>Client: Draws 10 vector strokes & drops 2 task pins
    Client->>LocalDB: Commit to Local Yjs Document & Local Mutation Queue
    Note over Client: Sync Status: "Offline (12 changes queued)"
    
    Note over User,Client: Wi-Fi Reconnected
    Client->>Server: WebSocket Connect & Authenticate (JWT)
    Client->>Server: Send Client State Vector: Y.encodeStateVector(localDoc)
    Server->>Client: Send Missing Remote Updates: Y.encodeStateAsUpdate(serverDoc, clientVector)
    Client->>LocalDB: Merge Remote Updates into Local State
    Client->>Server: Send Missing Local Updates: Y.encodeStateAsUpdate(localDoc, serverVector)
    Server->>DB: Persist Merged Updates to PostgreSQL
    Server->>Server: Broadcast New Deltas to Other Active Room Peers
    Note over Client: Sync Status: "Synced" (Green Checkmark)
```

