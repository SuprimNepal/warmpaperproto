# Warm Paper — Tasks & Issues Specification

**Module Identity:** Location-Based Task & Issue Management  
**Benchmark:** Drawboard Projects Issue Tracking & Field Management  
**Design Reference:** `warm-paper-reference.png` (Task Badges & Priority Pins)  

---

## 1. Concept: Location-Anchored Blueprint Pins

In traditional construction projects, punch lists and action items are tracked in disconnected spreadsheets, making it difficult for trades to locate the exact physical issue on site. 

Warm Paper anchors every task and issue directly onto the architectural drawing using a **Normalized Spatial Coordinate Pin**:

```
        Pin Coordinate Normalization
(0.0, 0.0) ┌───────────────────────────────┐
           │                               │
           │        #TSK-104 (0.42, 0.28)  │
           │            📍 [ HVAC Leak ]    │
           │                               │
           │                               │
           │   #ISSUE-088 (0.75, 0.82)     │
           │       📍 [ Crack in Slab ]    │
           └───────────────────────────────┘ (1.0, 1.0)
```

$$\text{Normalized Coordinates: } u = \frac{x}{W_{sheet}}, \quad v = \frac{y}{H_{sheet}} \quad \text{where } u, v \in [0.0, 1.0]$$

---

## 2. Separate Pipelines: Tasks vs. Issues

Warm Paper maintains distinct workflows for **Tasks** and **Issues**:

| Attribute | Tasks (Action Items) | Issues (Defects & Punch List) |
| :--- | :--- | :--- |
| **Purpose** | Planned work assignments, design deliverables, drawing updates. | Unplanned defects, field clashes, safety hazards, RFIs. |
| **Prefix & Numbering**| `#TSK-101`, `#TSK-102` | `#ISSUE-201`, `#ISSUE-202` |
| **Default Statuses** | `Open` $\rightarrow$ `In Progress` $\rightarrow$ `Under Review` $\rightarrow$ `Completed` $\rightarrow$ `Void` | `Open` $\rightarrow$ `Pending Contractor` $\rightarrow$ `Work Complete` $\rightarrow$ `Verified / Closed` |
| **Severity / Priority**| Low, Medium, High, Critical | Minor, Major, Critical, Life Safety / Blocker |
| **Trade Assignment** | Architectural, Engineering, Interior Design | Subcontractor Trades (Drywall, HVAC, Electrical, Plumbing) |
| **Cost / Schedule** | Optional budget allocation | Tracks estimated cost impact ($) and schedule delay (days) |

---

## 3. Pin Anatomy & Canvas Interaction

### 3.1 Visual Pin Components
1. **Pin Head:** Teardrop vector marker with priority color ring (Red = Critical, Amber = Medium, Blue = Low, Green = Completed).
2. **Category Icon:** High-contrast symbol in the center of the pin head (e.g., Wrench for Mechanical, Bolt for Electrical, Clipboard for Punch list, Warning triangle for Safety).
3. **Sequence Badge:** Floating pill displaying the short ID (e.g. `#104`).
4. **Interactive Hover Tooltip:**
   - Hovering displays a warm ivory card with:
     - Task Title.
     - Assignee avatar and name.
     - Due date (with amber highlight if overdue).
     - Status pill.
     - "Open Thread" button.
5. **Dynamic Clustering:** When viewing an entire blueprint sheet at low zoom ($< 50\%$), dense pin clusters within a $30px$ radius automatically combine into a circular aggregate badge showing the total pin count (`5`). Clicking or zooming smoothly animates the cluster open.

---

## 4. Rich Task & Issue Detail Drawer

Clicking any pin opens the **Inspector Drawer** on the right side of the canvas:

### 4.1 Header & Status Controls
- Full Task ID and editable Title.
- Quick Status dropdown with color-coded transitions.
- Priority selector and due date picker.

### 4.2 Location & Document Links
- Sheet number and revision where the pin is anchored (`A-101 Ground Floor Plan - Rev C`).
- "Go to Pin" button (recenters canvas on the pin at 200% zoom).
- Linked documents: Attach related specification PDFs or submittal sheets.

### 4.3 Photo Attachments with In-Photo Markup
- Field engineers can snap jobsite photos via mobile/tablet or upload images.
- **In-Photo Inking:** Built-in markup tool allows users to draw red circles or arrows directly on site photos before saving.

### 4.4 Threaded Contextual Discussion
- Team members post comments, ask clarifying questions, and @mention trade contractors.
- Supports voice memo recordings (tap microphone icon to record 30-second audio note).
- Full audit timeline showing when status changed, who moved the pin, and when it was verified.

---

## 5. Centralized Project Task Dashboard

Beyond the drawing canvas, project managers require a high-level command center:

```
        Centralized Task Dashboard Views
┌────────────────────────────────────────────────────────┐
│ [ Register / List ]  [ Kanban Board ]  [ Matrix View ] │
├────────────────────────────────────────────────────────┤
│ Filter by: Status ▼ | Priority ▼ | Trade ▼ | Sheet ▼   │
├────────────────────────────────────────────────────────┤
│ #ID    Title            Sheet   Trade    Due    Status │
│ ────────────────────────────────────────────────────── │
│ #T-101 Relocate conduit A-102   Electr.  Nov 25 Open   │
│ #I-088 Concrete spall   S-201   Masonry  Nov 24 InProg │
│ #T-102 Fire damper RFI  M-301   HVAC     Nov 28 Review │
└────────────────────────────────────────────────────────┘
```

- **Export Options:** One-click export of the task/issue register to structured Excel (`.xlsx`), CSV, or formal branded PDF punch-list report with thumbnail photos and blueprint crops.

