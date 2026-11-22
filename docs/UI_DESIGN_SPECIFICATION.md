# Warm Paper — UI Design & Design System Specification

**Product Name:** Warm Paper  
**Design Reference:** `warm-paper-reference.png`  
**Aesthetic Style:** Tactile Warm Cream, Soft Ivory, Natural Linen, Golden Amber, Humanist Precision  

---

## 1. Visual Identity & Design Principles

Warm Paper replaces the cold, sterile, slate-gray aesthetic of traditional CAD and enterprise PDF software with a calm, tactile, paper-like visual atmosphere. It evokes the feeling of premium architectural vellum and heavy cotton bond paper under warm natural desk lighting.

```
       Warm Paper Signature Palette
┌────────────────────────────────────────┐
│  Primary Background: Cream (#FAF6F0)   │
│  Surface Card: Pure Ivory (#FFFFFF)    │
│  Accent CTA: Golden Amber (#F5A623)    │
│  Text Primary: Charcoal Brown (#2D261E)│
│  Border: Soft Sand Linen (#EBE4D8)     │
└────────────────────────────────────────┘
```

### 1.1 Core Principles
1. **Tactile Serenity:** Surfaces feel organic and physical. Subtly layered card surfaces with warm drop shadows (`rgba(139, 115, 85, 0.08)`) create depth without digital noise.
2. **Clutter-Free Ergonomics:** Complex engineering workflows (measurement, multi-sheet packages, issue registers) remain clean and accessible through contextual tool drawers and collapsible rails.
3. **High-Contrast Readability:** Charcoal brown (`#2D261E`) on warm cream (`#FAF6F0`) guarantees AAA contrast compliance while eliminating eye fatigue during 8+ hour blueprint review sessions.
4. **Drawing-First Hierarchy:** In the canvas, the drawing is king. Toolbars and palettes recede with soft translucency, allowing the architectural plan to dominate the viewport.

---

## 2. Design Tokens & Color Palette

### 2.1 Surfaces & Neutrals
- **Canvas Base Background:** `#FAF6F0` (Warm Cream / Soft Paper)
- **Sub-surface / Alt Background:** `#FBF8F2` (Linen Ivory)
- **Card Surface Background:** `#FFFFFF` (Pure White) with subtle `#FDFBF7` tints
- **Elevated Modals / Popovers:** `#FFFFFF` (Pure White) with warm ambient shadow
- **Border Normal:** `#EBE4D8` (Soft Sand Linen)
- **Border Subtle:** `#F3EDE4` (Feathered Cream)
- **Border Focus / Active:** `#F5A623` (Golden Amber)

### 2.2 Brand & Interaction Accents
- **Primary Brand / CTA:** `#F5A623` (Golden Amber)
- **Primary Brand Hover:** `#EAA023` (Deep Honey)
- **Primary Brand Active:** `#D98200` (Ochre Amber)
- **Primary Subtle / Selected:** `#FEF6E8` (Pale Honey Tint)
- **Secondary Accent:** `#2D261E` (Warm Charcoal Brown)
- **Selection Highlight:** `rgba(245, 166, 35, 0.20)` (Golden Amber Sheer)

### 2.3 Document Format Badges (from Reference UI)
- **PDF Badge:** `#E53935` (Brick Red) on `#FDE8E8` background
- **Word (.docx) Badge:** `#1E88E5` (Slate Blue) on `#E3F2FD` background
- **Excel (.xlsx) Badge:** `#43A047` (Forest Green) on `#E8F5E9` background
- **PowerPoint (.pptx) Badge:** `#FB8C00` (Warm Orange) on `#FFF3E0` background
- **Images / Media Badge:** `#8E24AA` (Plum Purple) on `#F3E5F5` background

### 2.4 Quick Note Sticky Card Colors
- **Project Ideas (Yellow):** `#FEF9E7` card, `#F9E79F` border, `#7D6608` text
- **Meeting Notes (Lavender):** `#F3EBF6` card, `#E1BEE7` border, `#4A235A` text
- **Quick Notes (Pale Sage):** `#EBF5ED` card, `#C8E6C9` border, `#1B5E20` text
- **Urgent Memos (Soft Peach):** `#FDF0EB` card, `#FFCCBC` border, `#7E2A0C` text

### 2.5 Status Indicators & Task Pins
- **Status Open / Needs Review:** `#1E88E5` (Slate Blue)
- **Status In Progress:** `#F5A623` (Golden Amber)
- **Status Approved / Closed:** `#2E7D32` (Emerald Green)
- **Status Revision Required / Issue Critical:** `#D32F2F` (Crimson Red)
- **Status Void / Archived:** `#757575` (Muted Slate)

---

## 3. Typography & Hierarchy

**Font Family:** Plus Jakarta Sans (Primary UI), Inter (Alternative), Fira Code (Engineering Coordinates & Scripting).

| Level | Size | Weight | Line Height | Letter Spacing | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Display 1** | 28px | 700 Bold | 36px | -0.02em | Splash Screen Title, Welcome Header |
| **Heading 1** | 22px | 700 Bold | 28px | -0.01em | Modal Headers, Section Titles ("All Tools") |
| **Heading 2** | 18px | 600 SemiBold | 24px | 0.00em | Card Titles, Sheet Number in Canvas Header |
| **Body Large** | 16px | 500 Medium | 22px | 0.00em | Document Names in Lists, Primary Buttons |
| **Body Medium** | 14px | 400 Regular | 20px | 0.00em | Standard Form Inputs, Comment Bodies |
| **Body Small** | 12px | 500 Medium | 16px | +0.01em | Metadata Badges, File Sizes ("2.4 MB • 2h ago") |
| **Caption / Pin** | 11px | 600 SemiBold | 14px | +0.02em | Pin Labels (`#TSK-104`), Page Numbers (`1 / 26`) |

---

## 4. UI Components & Patterns

### 4.1 Radial Tool Menu & Canvas Tool Dock
Inspired by Drawboard PDF's fast tool switching, Warm Paper features an ergonomic **Radial Tool Dial** and a docked **Tactile Toolbar**:
- **Radial Tool Dial (Stylus / Touch):**
  - Tapping the canvas with a two-finger gesture or holding the stylus side-button opens a circular 8-slot tool dial around the cursor.
  - Slots: Pen, Highlighter, Eraser, Measure Length, Measure Area, Callout Text, Drop Task Pin, Color Palette.
  - Quick flick selection without navigating to distant screen edges.
- **Docked Canvas Toolbar (Top/Bottom/Left):**
  - Floating pill container (`#FFFFFF` with `#EBE4D8` border and rounded `24px` radius).
  - Active tool is highlighted in vibrant Golden Amber (`#F5A623`) with a soft glow.
  - Expandable flyout sub-panels for stroke thickness (`0.5pt`, `1pt`, `2pt`, `4pt`, `8pt`), opacity slider (`10% - 100%`), and color swatches.

### 4.2 Document & Project Cards
- **Document Row Item (from Reference UI):**
  - Left: Format icon badge (e.g. Red PDF or Blue Word badge, `36x36px`, rounded `8px`).
  - Center: Document title (Bold 15px), subtitle with file size and relative timestamp (`12px #6E6559`).
  - Right: Three-dot overflow menu trigger with hit target of `40x40px`.
- **Project Card:**
  - Thumbnail preview of the primary drawing / cover sheet.
  - Project code badge (e.g., `PRJ-NORTH-TOWER`), title, discipline tags, active member avatars stack (+4), and status pill (`In Review`).

### 4.3 Drawing Canvas UI & Controls
- **Canvas Top Utility Bar:**
  - Left: Back arrow, Project Name, Sheet Number (`A-101 Ground Floor Plan - Rev C`), Revision picker dropdown.
  - Center: Multi-document tab bar (e.g., `[ A-101 ] [ A-102 ] [ Structural Details ] [ + ]`).
  - Right: Live collaborator presence avatars, Revision Overlay Compare toggle, Share button, Export menu.
- **Canvas Bottom Navigation & Scale Bar:**
  - Page navigation pill: `[ < ]  Page 1 / 26  [ > ]`.
  - Engineering scale indicator: `Scale: 1/4" = 1'-0" (Calibrated)`.
  - Zoom percentage pill with reset-to-fit (`100%`, `Fit Page`, `Fit Width`).
- **Collapsible Side Drawers:**
  - *Left Drawer:* Sheet Index tree (categorized by discipline: Architectural, Structural, MEP), Layers Manager, Bookmarks, and Thumbnails.
  - *Right Drawer:* Task & Issue Inspector, thread comments, linked documents, and activity history.

### 4.4 Task & Issue Location Pins
- **Visual Anatomy of a Pin:**
  - Teardrop / diamond vector marker anchored at $(u, v)$ coordinate.
  - Pin head displays priority color (Red = Critical, Amber = Medium, Blue = Low) and category icon (Punch list, RFI, Safety).
  - Center badge displays short task sequence number (`#12`).
  - Hover / Tap opens an interactive warm tooltip card: Task Title, Assignee avatar, Status dropdown, and "Open Discussion" button.
  - High-zoom clustering: Multiple pins within $24px$ radius cluster into a numbered circle pill (`5`), expanding upon zoom or click.

---

## 5. Responsive Layout & Breakpoints

```
Mobile (<768px)          Tablet (768px-1024px)       Desktop (>1024px)
┌──────────────┐        ┌────┬──────────────┐       ┌─────┬──────┬─────────────┬──────┐
│  Top Bar     │        │    │ Top Utility  │       │     │Tabs  │ Top Utility │      │
├──────────────┤        │ R  ├──────────────┤       │ Nav │──────┴─────────────┤ Task │
│  Canvas /    │        │ a  │ Canvas       │       │     │ Sheet │ Canvas      │ &    │
│  Doc Viewer  │        │ i  │ Workspace    │       │ S   │ Tree  │ Workspace   │ Issue│
├──────────────┤        │ l  │              │       │ i   │ &     │             │ In-  │
│  Docked Tool │        │    ├──────────────┤       │ d   │ Layer │             │ spec-│
├──────────────┤        │    │ Tool Dock    │       │ e   │ Drawer│             │ tor  │
│  Bottom Tabs │        └────┴──────────────┘       └─────┴───────┴─────────────┴──────┘
```

- **Mobile Viewport (< 768px):** Clean single-column layout strictly adhering to `warm-paper-reference.png`. Persistent 4-tab bottom navigation (`Home`, `Tools`, `Notes`, `Settings`). Drawing viewer utilizes full screen with auto-hiding navigation bars and quick bottom annotation strip (`Annotate`, `Highlight`, `Draw`, `More`).
- **Tablet Viewport (768px - 1024px):** Collapsible 64px left icon rail. Floating canvas tool dock positioned along bottom or right edge for thumb and Apple Pencil ergonomics.
- **Desktop Viewport (> 1024px):** 4-pane professional engineering layout:
  1. Main Navigation Sidebar (220px, collapsible to 64px icon mode).
  2. Sheet & Layer Management Drawer (260px, collapsible).
  3. Interactive Canvas (flexible width, WebGL/PDFium accelerated).
  4. Task, Issue & Discussion Inspector (340px, collapsible).

