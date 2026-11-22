# Warm Paper — Database Design & Schema Specification

**Database Engine:** PostgreSQL 16+ with `uuid-ossp`, `pgcrypto`, `postgis` (spatial coordinates), and `pg_trgm` (fuzzy search).  
**Primary Key Convention:** `UUIDv7` (Time-ordered sequential UUIDs for optimal B-Tree index locality).  
**Timezone Standard:** `TIMESTAMPTZ` (UTC).  
**Deletion Strategy:** Soft deletes via `deleted_at TIMESTAMPTZ` with row-level security (RLS) policies.  

---

## 1. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    ORGANIZATIONS ||--o{ WORKSPACES : owns
    ORGANIZATIONS ||--o{ USERS : employs
    WORKSPACES ||--o{ PROJECTS : contains
    PROJECTS ||--o{ PROJECT_MEMBERS : assigns
    USERS ||--o{ PROJECT_MEMBERS : belongs_to
    ROLES ||--o{ PROJECT_MEMBERS : defines

    PROJECTS ||--o{ DRAWING_PACKAGES : groups
    DRAWING_PACKAGES ||--o{ DRAWINGS : splits_into
    PROJECTS ||--o{ DOCUMENTS : contains
    DRAWINGS ||--o{ DRAWING_REVISIONS : tracks
    DOCUMENTS ||--o{ DOCUMENT_REVISIONS : tracks

    DRAWING_REVISIONS ||--o{ ANNOTATION_LAYERS : hosts
    ANNOTATION_LAYERS ||--o{ ANNOTATIONS : contains
    USERS ||--o{ ANNOTATIONS : creates

    PROJECTS ||--o{ TASKS : manages
    PROJECTS ||--o{ ISSUES : tracks
    DRAWING_REVISIONS ||--o{ TASK_PINS : anchors
    TASKS ||--o| TASK_PINS : has_coordinate
    ISSUES ||--o| TASK_PINS : has_coordinate

    TASKS ||--o{ COMMENTS : discusses
    ISSUES ||--o{ COMMENTS : discusses
    ANNOTATIONS ||--o{ COMMENTS : contextualizes
    USERS ||--o{ COMMENTS : authors
    COMMENTS ||--o{ ATTACHMENTS : attaches

    PROJECTS ||--o{ REVIEW_SETS : organizes
    REVIEW_SETS ||--o{ REVIEW_APPROVALS : evaluates
    USERS ||--o{ REVIEW_APPROVALS : signs
```

---

## 2. Table Definitions & Schemas

### 2.1 Core Multi-Tenancy & Access Control

```sql
-- Organizations (Tenants)
CREATE TABLE organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    logo_url TEXT,
    tier VARCHAR(50) NOT NULL DEFAULT 'enterprise', -- starter, pro, enterprise
    settings JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX idx_organizations_slug ON organizations(slug) WHERE deleted_at IS NULL;

-- Users
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255), -- Nullable for SSO / OAuth users
    full_name VARCHAR(255) NOT NULL,
    avatar_url TEXT,
    system_role VARCHAR(50) NOT NULL DEFAULT 'member', -- superadmin, org_admin, member
    preferences JSONB NOT NULL DEFAULT '{"theme": "warm_cream", "reader_mode": "paper"}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX idx_users_org_id ON users(organization_id);
CREATE INDEX idx_users_email ON users(email);

-- Workspaces
CREATE TABLE workspaces (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX idx_workspaces_org ON workspaces(organization_id);

-- Projects
CREATE TABLE projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    code VARCHAR(50) NOT NULL, -- e.g. PRJ-2026-001
    name VARCHAR(255) NOT NULL,
    description TEXT,
    owner_id UUID NOT NULL REFERENCES users(id),
    status VARCHAR(50) NOT NULL DEFAULT 'active', -- active, archived, completed
    location VARCHAR(255),
    start_date DATE,
    end_date DATE,
    settings JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    UNIQUE(workspace_id, code)
);
CREATE INDEX idx_projects_workspace ON projects(workspace_id);
CREATE INDEX idx_projects_status ON projects(status);

-- Roles & Permissions (RBAC)
CREATE TABLE roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE, -- NULL = System predefined role
    name VARCHAR(100) NOT NULL, -- Owner, Administrator, Project Manager, Collaborator, Reviewer, Reader, Guest
    permissions JSONB NOT NULL, -- {"projects": ["create", "read", "update"], "annotations": ["create_public"]}
    is_custom BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Project Members
CREATE TABLE project_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id UUID NOT NULL REFERENCES roles(id),
    invited_by UUID REFERENCES users(id),
    expires_at TIMESTAMPTZ, -- For temporary guest access
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(project_id, user_id)
);
CREATE INDEX idx_project_members_user ON project_members(user_id);
CREATE INDEX idx_project_members_project ON project_members(project_id);
```

---

### 2.2 Documents, Drawings & Revisions

```sql
-- Drawing Packages (e.g. Uploaded multi-sheet blueprint sets)
CREATE TABLE drawing_packages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    original_file_name VARCHAR(255) NOT NULL,
    file_size_bytes BIGINT NOT NULL,
    sha256_hash CHAR(64) NOT NULL,
    total_sheets INT NOT NULL DEFAULT 1,
    uploaded_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Drawings (Individual blueprint sheets)
CREATE TABLE drawings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    package_id UUID REFERENCES drawing_packages(id) ON DELETE SET NULL,
    sheet_number VARCHAR(100) NOT NULL, -- e.g. A-101, S-204, MEP-001
    title VARCHAR(255) NOT NULL, -- Ground Floor Architectural Plan
    discipline VARCHAR(100) NOT NULL DEFAULT 'Architectural', -- Structural, Electrical, Mechanical, Civil
    tags TEXT[] DEFAULT '{}',
    current_revision_id UUID, -- Foreign key set after revision creation
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    UNIQUE(project_id, sheet_number)
);
CREATE INDEX idx_drawings_project ON drawings(project_id);
CREATE INDEX idx_drawings_sheet_number ON drawings(sheet_number);
CREATE INDEX idx_drawings_discipline ON drawings(discipline);

-- Drawing Revisions
CREATE TABLE drawing_revisions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    drawing_id UUID NOT NULL REFERENCES drawings(id) ON DELETE CASCADE,
    revision_index INT NOT NULL DEFAULT 1,
    revision_label VARCHAR(50) NOT NULL, -- Rev A, Rev B, v1.0
    storage_key TEXT NOT NULL, -- S3 object key for PDF sheet
    thumbnail_key TEXT,
    page_width_pts NUMERIC(10,2) NOT NULL, -- e.g. 2592.00 pts (Arch D)
    page_height_pts NUMERIC(10,2) NOT NULL, -- e.g. 1728.00 pts
    scale_ratio NUMERIC(12,6), -- Calibrated scale factor
    scale_unit VARCHAR(20) DEFAULT 'inch_to_feet', -- 1/4" = 1'-0"
    ocr_status VARCHAR(50) NOT NULL DEFAULT 'pending', -- pending, completed, failed
    ocr_data JSONB, -- Extracted text boxes & title block metadata
    uploaded_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(drawing_id, revision_index)
);
CREATE INDEX idx_drawing_revisions_drawing ON drawing_revisions(drawing_id);

-- Standalone Documents (Specs, Contracts, Reports)
CREATE TABLE documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    format VARCHAR(20) NOT NULL, -- pdf, docx, xlsx, pptx
    category VARCHAR(100) DEFAULT 'General',
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);
```

---

### 2.3 Annotation Layers & Vector Annotations

```sql
-- Annotation Layers
CREATE TABLE annotation_layers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    drawing_revision_id UUID NOT NULL REFERENCES drawing_revisions(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL, -- Public Master, Structural Notes, Personal Draft
    type VARCHAR(50) NOT NULL DEFAULT 'public', -- public, private, discipline
    owner_id UUID NOT NULL REFERENCES users(id), -- Creator of the layer
    discipline VARCHAR(100),
    color_hex VARCHAR(7) DEFAULT '#F5A623',
    z_index INT NOT NULL DEFAULT 0,
    is_visible BOOLEAN NOT NULL DEFAULT TRUE,
    is_locked BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_layers_revision ON annotation_layers(drawing_revision_id);

-- Annotations (Vector marks, shapes, measurements, text)
CREATE TABLE annotations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    layer_id UUID NOT NULL REFERENCES annotation_layers(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL, -- ink, highlight, line, arrow, rect, ellipse, polygon, cloud, text, callout, measure_len, measure_area, stamp
    geometry JSONB NOT NULL, 
    -- For ink: {"points": [{"x": 102.4, "y": 204.1, "p": 0.8}, ...], "smoothing": "catmull_rom"}
    -- For measure: {"p1": [x1, y1], "p2": [x2, y2], "calibrated_length": "14' - 6\"", "raw_distance": 348.0}
    style JSONB NOT NULL, -- {"stroke_color": "#F5A623", "stroke_width": 2.0, "fill_color": "transparent", "opacity": 1.0}
    z_index INT NOT NULL DEFAULT 0,
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX idx_annotations_layer ON annotations(layer_id);
CREATE INDEX idx_annotations_geometry_gin ON annotations USING GIN (geometry);

-- Annotation History / Audit Ledger
CREATE TABLE annotation_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    annotation_id UUID NOT NULL REFERENCES annotations(id) ON DELETE CASCADE,
    operation VARCHAR(50) NOT NULL, -- create, update, delete, transform
    delta JSONB NOT NULL,
    performed_by UUID NOT NULL REFERENCES users(id),
    performed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

### 2.4 Tasks, Issues & Spatial Coordinate Pins

```sql
-- Spatial Task Pins (Anchored to drawing coordinates)
CREATE TABLE task_pins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    drawing_revision_id UUID NOT NULL REFERENCES drawing_revisions(id) ON DELETE CASCADE,
    coord_u NUMERIC(10, 8) NOT NULL CHECK (coord_u >= 0.0 AND coord_u <= 1.0), -- Normalized X [0.0 - 1.0]
    coord_v NUMERIC(10, 8) NOT NULL CHECK (coord_v >= 0.0 AND coord_v <= 1.0), -- Normalized Y [0.0 - 1.0]
    sheet_page_number INT NOT NULL DEFAULT 1,
    color_hex VARCHAR(7) DEFAULT '#F5A623',
    icon VARCHAR(50) DEFAULT 'pin',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_task_pins_revision ON task_pins(drawing_revision_id);
CREATE INDEX idx_task_pins_coords ON task_pins(coord_u, coord_v);

-- Tasks (Work action items)
CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    pin_id UUID UNIQUE REFERENCES task_pins(id) ON DELETE SET NULL, -- Optional coordinate anchor
    task_number INT NOT NULL, -- Sequential per project: #TSK-101
    title VARCHAR(255) NOT NULL,
    description TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'open', -- open, in_progress, review, completed, void
    priority VARCHAR(50) NOT NULL DEFAULT 'medium', -- low, medium, high, critical
    category VARCHAR(100) DEFAULT 'General',
    assignee_id UUID REFERENCES users(id),
    reporter_id UUID NOT NULL REFERENCES users(id),
    due_date TIMESTAMPTZ,
    tags TEXT[] DEFAULT '{}',
    custom_fields JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    UNIQUE(project_id, task_number)
);
CREATE INDEX idx_tasks_project ON tasks(project_id);
CREATE INDEX idx_tasks_assignee ON tasks(assignee_id);
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_tasks_priority ON tasks(priority);

-- Issues (Defects, Punch List, RFIs)
CREATE TABLE issues (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    pin_id UUID UNIQUE REFERENCES task_pins(id) ON DELETE SET NULL,
    issue_number INT NOT NULL, -- Sequential per project: #ISSUE-204
    title VARCHAR(255) NOT NULL,
    description TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'open', -- open, pending_contractor, resolved, verified, closed
    severity VARCHAR(50) NOT NULL DEFAULT 'major', -- minor, major, critical, blocker
    type VARCHAR(100) NOT NULL DEFAULT 'Punch List', -- Punch List, RFI, Safety, Non-Conformance
    trade VARCHAR(100), -- Electrical, Plumbing, HVAC, Drywall
    assignee_id UUID REFERENCES users(id),
    reporter_id UUID NOT NULL REFERENCES users(id),
    cost_impact NUMERIC(12, 2),
    schedule_impact_days INT,
    due_date TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    UNIQUE(project_id, issue_number)
);
CREATE INDEX idx_issues_project ON issues(project_id);
CREATE INDEX idx_issues_type ON issues(type);
```

---

### 2.5 Discussions, Comments, Mentions & Attachments

```sql
-- Threaded Comments
CREATE TABLE comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    parent_comment_id UUID REFERENCES comments(id) ON DELETE CASCADE,
    task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
    issue_id UUID REFERENCES issues(id) ON DELETE CASCADE,
    annotation_id UUID REFERENCES annotations(id) ON DELETE CASCADE,
    author_id UUID NOT NULL REFERENCES users(id),
    body_markdown TEXT NOT NULL,
    voice_recording_url TEXT, -- Audio memo pin
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    CHECK (task_id IS NOT NULL OR issue_id IS NOT NULL OR annotation_id IS NOT NULL)
);
CREATE INDEX idx_comments_task ON comments(task_id);
CREATE INDEX idx_comments_issue ON comments(issue_id);
CREATE INDEX idx_comments_annotation ON comments(annotation_id);

-- @Mentions
CREATE TABLE comment_mentions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    comment_id UUID NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
    mentioned_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_mentions_user ON comment_mentions(mentioned_user_id);

-- Attachments
CREATE TABLE attachments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
    issue_id UUID REFERENCES issues(id) ON DELETE CASCADE,
    comment_id UUID REFERENCES comments(id) ON DELETE CASCADE,
    file_name VARCHAR(255) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    file_size_bytes BIGINT NOT NULL,
    storage_key TEXT NOT NULL,
    uploaded_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

### 2.6 Review Workflows, Approvals & Audit History

```sql
-- Formal Review Sets
CREATE TABLE review_sets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL, -- e.g. 50% Construction Documents Review
    status VARCHAR(50) NOT NULL DEFAULT 'in_review', -- draft, in_review, completed, rejected
    deadline TIMESTAMPTZ,
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

-- Review Set Items (Drawings or Documents in review)
CREATE TABLE review_set_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    review_set_id UUID NOT NULL REFERENCES review_sets(id) ON DELETE CASCADE,
    drawing_revision_id UUID REFERENCES drawing_revisions(id) ON DELETE CASCADE,
    document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
    status VARCHAR(50) NOT NULL DEFAULT 'needs_review' -- needs_review, approved, approved_as_noted, rejected
);

-- Review Approvals (Sign-offs)
CREATE TABLE review_approvals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    review_set_item_id UUID NOT NULL REFERENCES review_set_items(id) ON DELETE CASCADE,
    reviewer_id UUID NOT NULL REFERENCES users(id),
    decision VARCHAR(50) NOT NULL, -- approved, approved_as_noted, revision_required, rejected
    signature_vector TEXT, -- Encrypted vector signature data
    comments TEXT,
    signed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Immutable Activity Logs
CREATE TABLE activity_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    entity_type VARCHAR(100) NOT NULL, -- drawing, revision, task, pin, review, layer
    entity_id UUID NOT NULL,
    action VARCHAR(100) NOT NULL, -- created, updated, approved, pin_moved, status_changed
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    ip_address INET,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_activity_project ON activity_logs(project_id, created_at DESC);
```

