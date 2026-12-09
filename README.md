# PulseWorks

PulseWorks is a Vite/React frontend with an Express API in `backend/`. The API
uses Supabase Auth and Postgres.

## Run locally

1. Follow `backend/README.md` to create the Supabase schema and configure the
   backend `.env`.
2. Copy `.env.example` to `.env` and set `VITE_API_URL` to
   `http://localhost:20000/api/v1`.
3. Install dependencies and start the frontend:

   ```sh
   npm install
   npm run dev
   ```

## Deploy

1. Create a Supabase project and run `backend/db/schema.sql` in its SQL Editor.
   Keep the service-role key private.
2. Import this repository into Render as a Blueprint using the root
   `render.yaml`. Set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and
   `FRONTEND_URL` in the Render environment. Set `FRONTEND_URL` to the final
   Vercel origin.
3. Import the same repository into Vercel with the repository root as the
   project root. Add `VITE_API_URL` as a build environment variable with the
   Render API URL ending in `/api/v1`, then deploy.
4. Update `FRONTEND_URL` in Render to the Vercel production origin if it was not
   known during initial setup. Render uses secure cross-site cookies in
   production.
5. In Supabase Authentication, create the first user, then set that user's
   `public.profiles.role` to `admin` using the SQL in `backend/README.md`.
