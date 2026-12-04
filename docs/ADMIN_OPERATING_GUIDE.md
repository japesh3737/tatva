# Tatva Admin Operating Guide

## 1. Purpose & Access
The Tatva Admin Operations Portal (`/admin`) manages partner onboarding, workspace listings, cities & localities, customer enquiries, booking requests, configurable pricing/packages/commission rules, manual payments, promotions, legal notices, staff users, and immutable audit logs.

- **Admin Login URL**: `/admin/login`
- **Admin Console URL**: `/admin` (indexed as `noindex, nofollow` and protected by `HttpOnly` signed session cookies + PostgreSQL `AdminSession` validation)
- **Initial Bootstrap Account**: Created by `npx prisma db seed` using `ADMIN_SEED_EMAIL`, `ADMIN_SEED_PASSWORD`, and `ADMIN_SEED_NAME` from `.env` (must be set explicitly; minimum 10-character password, no default in code). **Change the bootstrap password immediately after first sign-in** and create individual staff accounts in **Users & Audit**.

---

## 2. Role-Based Access Control (RBAC)
| Role | Intended Team | Allowed Actions |
| --- | --- | --- |
| `SUPER_ADMIN` | Engineering / Founders | Full access across all modules, user creation/deactivation, settings & legal publishing |
| `OPS_MANAGER` | Operations Lead | Partner applications, listing approval/publish/pause/archive, cities, enquiries, bookings, promotions, CSV exports |
| `FINANCE` | Accounts & Finance | Pricing & packages, commission rules, manual payment recording/verification, refunds, commission ledger, CSV exports |
| `REVIEWER` | Onboarding & Concierge | Review partner applications, request info, draft/review listings, manage enquiries & bookings, view private files |
| `VIEWER` | Read-Only Stakeholders | Read-only dashboards, queues, and audit logs |

Every login, logout, status change, private file view, payment update, pricing edit, and user change is recorded in `AuditLog` (`Users & Audit` tab) with actor email, role, timestamp, IP, and before/after snapshots.

---

## 3. Exact Workflow Status Chains (Section 6)

### A. Partner Applications (`Partner Applications` tab)
`Draft` (optional) → `Submitted` → `Under Review` → `More Information Required` → `Approved` / `Rejected` / `On Hold`
- **Private Uploads**: Uploaded KYC documents and property photos are validated by magic bytes, scanned by the configured malware scanner (`MALWARE_SCAN_DRIVER`), and stored outside `public/` (private S3/R2 bucket or `.private-uploads/`). Click any file link in the application card to open via `/api/admin/files/[id]` (logged in `AuditLog`). Infected files (`INFECTED`) are quarantined and blocked.
- **Approving**: Moving an application to `Approved` automatically creates a `Partner` record if one is not yet linked.
- **CSV Export**: Use **Export CSV** for offline CRM/spreadsheet review.

### B. Workspace Listings & Cities (`Listings & Cities` tab)
`Draft` → `Pending Review` → `Approved` → `Published` → `Paused` → `Rejected` / `Archived`
- **Public Visibility Rule**: Only listings in `Published` status with an `approvedAt` timestamp and an unset or future `expiresAt` appear on public pages (`/`, `/virtual-addresses`, `/coworking-spaces`, `/meeting-rooms`, `/private-offices`, `/cities/*`, `/spaces/*`, `/sitemap.xml`).
- **Hiding / Pausing**: Moving a listing to `Paused` or `Archived` removes it from public directories immediately.
- **Virtual Address Provider Confirmations**: For `VIRTUAL_ADDRESS` listings, **Mailing Address**, **Registered-Office Use**, and **GST Registration Use** must be toggled and confirmed separately per property.
- **Cities & Localities**: Mark confirmed launch cities (`Mark Launch City`), toggle visibility, and add micro-market localities.

### C. Customer Enquiries & Booking Requests (`Enquiries & Bookings` tab)
- **Customer Enquiry**: `New` → `Assigned` → `Contacted` → `Qualified` → `Options Shared` → `Won` / `Closed` / `Lost` / `Spam`
  - Link candidate listings (`Link listing...`) to track shortlisted options, save internal notes, and export searchable queues via **Export Enquiries CSV**.
- **Booking Request**: `New` → `Availability Check` → `Awaiting Customer` → `Confirmed` → `Completed` / `Cancelled` / `Declined`
  - Exportable via **Export Bookings CSV**.

### D. Pricing, Packages & Commission Rules (`Pricing & Packages` tab)
- **Founding, Standard, and Premium Packages**: Seeded as `INACTIVE` placeholders (`fee = null`, `"Enquire for pricing"`). Edit INR pricing (`Decimal`), currency, tax treatment, registration-fee flag, visibility, display order, eligibility wording, benefits, and active flag directly in Admin without code deployments. Every package update creates an immutable `PartnerPackageVersion` history row.
- **Commission Rules**: Configure percentage (`PERCENTAGE`) or flat (`FIXED`) rules by vertical, partner, package tier/plan, or city, with basis, effective dates, and priority ordering.

### E. Payments & Commission Ledger (`Payments & Ledger` tab)
`Not Required` / `Pending` / `Initiated` / `Paid` / `Failed` / `Refunded` / `Manually Verified`
- **No Browser-Success Auto-Paid Shortcut**: A payment is **never** marked `Paid` because a browser reached a success URL.
- **Manual Verification**: Enter the bank UTR / NEFT / UPI / cheque reference before transitioning a payment to `Manually Verified` or `Paid`.
- **Immutable Ledger Snapshots**: When a payment is recorded, the active `CommissionRule` and `PackagePlan` are resolved and saved permanently inside `appliedCommissionSnapshot` / `appliedPackageSnapshot` and `CommissionLedger` so future rate changes never alter historical transactions.

### F. Promotions, Legal & Settings (`Promotions & Legal` tab)
- Manage `FEATURED_PLACEMENT`, `DISCOUNT`, and `LAUNCH_OFFER` promotions.
- Update `enquiry_routing` (destination emails per vertical) and `sla_targets` JSON settings.
- Edit and publish `/legal/privacy-policy`, `/legal/terms-of-use`, `/legal/partner-agreement`, and `/legal/refund-policy`, clearing the `Mark as Placeholder` checkbox once legal counsel signs off.

---

## 4. Operations: Email Testing, Backups & Rollback
- **Health Check**: `GET /api/health` returns database reachability and active storage/scan/payment drivers.
- **Test Email Delivery**: Run `npx tsx scripts/test-email.ts` with SMTP/Gmail env vars set. Even if email delivery fails on a user submission, the enquiry or partner application is already safely committed to PostgreSQL first, and `emailDelivered=false` + `emailError` are visible in Admin.
- **Database Backup**: Run `.\scripts\backup-db.ps1` (requires `DATABASE_URL` and `pg_dump` in PATH) to write a timestamped `.sql` dump to `backups/`.
- **Database Rollback / Restore**:
  1. Put the app into maintenance or stop writes.
  2. Restore the last verified dump: `psql $env:DATABASE_URL -f .\backups\tatva-db-YYYYMMDD-HHMMSS.sql`.
  3. Roll back the application deployment commit/image on your host (e.g., Render deploy rollback) and verify `/api/health`.
