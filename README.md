# Oliva Mens & Colive PGMS

PG management system for Oliva Mens & Colive in Madhapur, Hyderabad.

## Login and user accounts

The app uses PostgreSQL user IDs and passwords. It does not use Google login and never stores plaintext passwords.

- Residents can create their own account from `/login`, then sign in with their new credentials.
- Resident account creation at `/login` collects account credentials and joining details together.
- Residents, supervisors, and owners can update their login ID, name, or password from **My account** while signed in.
- All account types can recover a forgotten password with a one-time recovery code generated in **My account**. The code is shown once, so users must save it before losing access.
- Owners can create resident, supervisor, and additional owner accounts from the dashboard's **Create user account** menu. Account creation is owner-only.
- PostgreSQL enforces a maximum of two active owners and five active supervisors.
- Passwords are bcrypt-hashed, and authenticated sessions use signed HTTP-only cookies.
- Owners can view and export usernames and account details from `/owner/users`. Passwords and password hashes are never shown or exported.
- The owner management directory supports resident search and deactivation, monthly payment records, complaint assignment, and final closure of work completed by a supervisor. Deactivated residents remain visible in a removed-residents view. Residents see their payment history and the number of distinct rent months recorded as paid.
- Supervisors can search the account directory and update their assigned complaints as incomplete or completed for owner review. Owners close completed work. Owner Excel exports include account, payment, complaint, and supervisor-request sheets.

## Supabase database setup

1. Create a Supabase project.
2. In **Project Settings → Database → Connection string**, choose the **Session pooler** and copy its URI.
3. Copy `.env.example` to `frontend/.env.local`. Set `DATABASE_URL` to that URI, `NEXT_PUBLIC_APP_URL` to the site URL, and set a unique random `AUTH_SECRET` (at least 32 characters). Confirm `NEXT_PUBLIC_UPI_ID` is the correct Oliva receiving UPI ID before accepting payments.
4. In Supabase **SQL Editor**, run `database/supabase-setup.sql` once. It creates the tables, including recovery-code storage, owner/supervisor limits, and denies direct anonymous/authenticated table access. For an existing database, run `database/migrations/003_account_recovery_codes.sql`.
5. Start the frontend:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

6. Start the app and open `http://localhost:3000`. Residents can create an account from the login page. An existing owner account is required to create owner/supervisor accounts; first-owner provisioning must be performed by a trusted database administrator.

If the app reports that PostgreSQL rejected its credentials, reset or verify the database password in Supabase, update the URI in `frontend/.env.local`, and restart the development server. Do not paste the connection URI into chat or commit it.

Do not put the Supabase connection URI in browser code or commit it. The app uses it only on the server. Keep database access limited to the owner-facing app screens; direct client API access is disabled by the security SQL. Project administrators in Supabase still have database-admin access.

When PostgreSQL is not configured, a development-only dashboard preview is available at `/api/dev-preview`. It displays sample data and is not an authenticated user.

## Deployment

Set `DATABASE_URL`, `AUTH_SECRET`, `NEXT_PUBLIC_APP_URL`, and the verified `NEXT_PUBLIC_UPI_ID` in the hosting provider's environment settings. Do not commit environment secrets. Apply the database setup or migration before deploying. The local Excel workbook is not used for authentication or durable production storage. Residents can open a UPI payment intent for their monthly rent; management must verify payments and record them in the owner dashboard.

### Deploy on Render for free

This repository includes a Render Blueprint (`render.yaml`) for a free Node web service. To deploy:

1. Push this repository to GitHub and connect it to Render.
2. In Render, create a **Blueprint** from the repository and select the free web service.
3. Use a Supabase free project for PostgreSQL; Render's web service does not provide a persistent disk on the free tier. Run `database/supabase-setup.sql` in the Supabase SQL Editor before using the app.
4. Enter the Supabase session-pooler URI as `DATABASE_URL` when Render asks for it. Render generates `AUTH_SECRET`; after the first deploy, set `NEXT_PUBLIC_APP_URL` to the deployed `https://<service-name>.onrender.com` URL and redeploy.

The free web service may sleep after 15 minutes without traffic and take about a minute to wake up. Keep resident records in PostgreSQL, not the local Excel workbook or the service filesystem: Render's free filesystem is ephemeral. Render states that free instances are intended for testing and hobby projects, not production applications; do not rely on this setup for live resident operations. Free-tier availability and limits are subject to Render and Supabase terms; avoid enabling paid resources to keep the bill at zero.

## Main routes

- Public website: `/`
- Login and resident registration: `/login`
- Account creation and login: `/login`
- User management: `/manage-users` (owner only)
- Resident dashboard: `/dashboard`
- Joining details are collected during resident account creation.
- Complaint form: `/complaint`
