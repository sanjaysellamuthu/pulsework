# PulseWorks backend

## Supabase setup

1. Create a Supabase project.
2. In the Supabase SQL Editor, run `db/schema.sql`.
3. Copy `.env.example` to `.env`, then set `SUPABASE_URL` and
   `SUPABASE_SERVICE_ROLE_KEY` from the project's API settings.
4. Create the first account in Supabase Authentication, then promote it to an
   admin in the SQL Editor:

   ```sql
   update public.profiles
   set role = 'admin'
   where email = 'admin@example.com';
   ```

5. Set `FRONTEND_URL` to the frontend origin and start the API:

   ```sh
   npm install
   npm start
   ```

For cross-site production deployments, set `COOKIE_SAME_SITE=none` and
`COOKIE_SECURE=true`. Keep the service role key on the server only; never add
it to frontend environment variables. New Supabase Auth users get a `profiles`
row from the schema trigger. Existing MongoDB records are not migrated by this
code and must be exported/imported separately if they need to be retained.
