-- Supabase-specific permissions for the server-side service_role key.
-- Keep separate from 001_init.sql so 001_init.sql stays 100% portable to AWS RDS Postgres.

grant usage on schema public to service_role;

grant select, insert, update, delete
  on table
    public.families,
    public.members,
    public.letters,
    public.letter_recipients,
    public.meal_snaps
  to service_role;
