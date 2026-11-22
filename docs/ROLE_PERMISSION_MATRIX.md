# Warm Paper — Role & Permission Matrix (RBAC)

**Security Model:** Role-Based Access Control (RBAC) + Attribute-Based Access Control (ABAC) for Project Scoping  
**Tenancy Scope:** Organization $\rightarrow$ Workspace $\rightarrow$ Project  

---

## 1. System Roles Overview

| Role | Target Persona | Responsibilities |
| :--- | :--- | :--- |
| **Owner** | Company Principal, Managing Director | Full organizational ownership, billing, enterprise security policies, root deletion rights. |
| **Administrator** | IT Director, BIM/VDC Manager | Organization-wide administration, user provisioning, custom roles, project template management. |
| **Project Manager** | Lead Project Architect, General Contractor PM | Project creation, team member assignments, workflow setup, drawing package uploads, review approvals. |
| **Collaborator** | Project Architect, Design Engineer, Consultant | Full drawing review, creation of public and private markups, creating and updating tasks and issues. |
| **Reviewer** | Client Representative, Code Official, Lead Engineer | Formal review sets, approving or rejecting submittals, adding review notes, creating punch-list issues. |
| **Reader** | Subcontractor, Field Foreman, Estimator | Read-only access to approved drawings, public markups, and assigned tasks; cannot modify blueprints. |
| **Guest** | External Auditor, Bidding Contractor | Time-limited, strictly scoped read access to specific drawing sets with watermarking and download restrictions. |

---

## 2. Granular Permissions Matrix

| Functional Resource / Action | Owner | Admin | Project Manager | Collaborator | Reviewer | Reader | Guest |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Organization & Billing Settings** | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **Manage Users & Invite Members** | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **Create & Archive Projects** | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Assign Project Members & Roles** | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Upload Drawing Packages & Revisions** | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Delete Drawings or Revisions** | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| **View Drawings & Documents** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ (Scoped) |
| **Create / Edit Public Master Markups** | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| **Create Personal Draft Markups** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| **Publish Draft to Public Layer** | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Delete Others' Public Markups** | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Create & Drop Task / Issue Pins** | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| **Edit Task Status & Assignees** | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Close / Verify Issues** | ✅ | ✅ | ✅ | ❌ | ✅ | ❌ | ❌ |
| **Post Comments & @Mentions** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ (Assigned) | ❌ |
| **Manage Formal Review Sets** | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Sign Off & Approve / Reject Reviews** | ✅ | ✅ | ✅ | ❌ | ✅ | ❌ | ❌ |
| **Export Drawings with Markups** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ (View only) |
| **Access Audit Activity Logs** | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |

---

## 3. Time-Limited Guest Access Policies
- Guests can be granted access with an explicit **Expiry Timestamp** (`expires_at`).
- Dynamic watermarking: Whenever a Guest views a drawing sheet, their email and access timestamp are rendered as a translucent diagonal background watermark to prevent unauthorized leaks.
- Guests have download and printing controls enforced via signed token streaming.

