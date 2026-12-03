cPanel / InfinityFree Deployment Instructions
============================================

1. Import Database in phpMyAdmin
--------------------------------
- Log in to cPanel / InfinityFree VistaPanel and open phpMyAdmin.
- Select your database: `if0_43599884_renesa_computer`
- Open the "Import" tab.
- Upload `phpmyadmin_if0_43599884_renesa_computer.sql` and click "Go".
- This creates all tables (site_settings, services, training_topics, certificates,
  admin_users, verification_logs, revoked_tokens) and seeds initial services,
  training courses, and sample verifiable certificates (e.g. CERT-2026-001).

2. Upload Website Files to cPanel / InfinityFree
------------------------------------------------
Option A (File Manager + ZIP):
- Open File Manager and navigate to `htdocs/` (InfinityFree) or `public_html/` (cPanel).
- Upload `htdocs-cpanel-upload.zip` into `htdocs/` (or `public_html/`) and Extract it there.
- Ensure `.htaccess` is present in `htdocs/` (enable "Show Hidden Files" in File Manager if needed).

Option B (FTP / Direct Folder Upload):
- Upload ALL files and folders inside `cpanel-upload/htdocs/` directly into your
  server's `htdocs/` (or `public_html/`) directory, including the `.htaccess` files.

3. Configured Database Credentials
----------------------------------
Already set in `backend/config/database.php`:
- Host: `sql112.infinityfree.com`
- Port: `3306`
- Database: `if0_43599884_renesa_computer`
- Username: `if0_43599884`
- Password: `lHnfTn3Ud3`

4. First-Run Verification & Admin Setup
---------------------------------------
- Visit `https://yourdomain.com/api/health` -> should return `{"status":"ok",...}`.
- Visit `https://yourdomain.com/` -> loads the site with seeded services & courses.
- Visit `https://yourdomain.com/verify` -> test `CERT-2026-001` (Valid), `CERT-2023-088` (Expired), `CERT-2025-019` (Revoked).
- Visit `https://yourdomain.com/admin` -> complete the one-time "Claim Administrator Access" form
  to create your admin email and password (stored hashed in MySQL `admin_users`).
