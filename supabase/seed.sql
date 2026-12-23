-- LOCAL DEV ONLY. Never run this on production: the users below have the
-- public password 'password123'. Applied automatically by `supabase db reset`.

-- Categories and recipient: mirrors supabase/production-seed.sql (the Supabase
-- seeder does not support psql \i, so the statements are repeated).
insert into public.bill_categories (code, name, kind, billing_day, due_day, default_amount_sen, sort_order) values
  ('sewa',     'Sewa Rumah', 'fixed',    1,  7, 120000, 1),
  ('wifi',     'WiFi',       'fixed',    1, 15,  12000, 2),
  ('air',      'Air',        'variable', 10, 20,  null, 3),
  ('elektrik', 'Elektrik',   'variable', 10, 20,  null, 4)
on conflict (code) do nothing;

insert into public.payment_recipient default values
on conflict do nothing;

-- Local users: auth.users + auth.identities + occupants.
-- Login is username@setara.internal / password123.
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new
)
select
  '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated',
  u.username || '@setara.internal',
  extensions.crypt('password123', extensions.gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(),
  '', '', '', ''
from (values
  ('a0000000-0000-0000-0000-000000000001'::uuid, 'amin'),
  ('a0000000-0000-0000-0000-000000000002'::uuid, 'ali'),
  ('a0000000-0000-0000-0000-000000000003'::uuid, 'abu'),
  ('a0000000-0000-0000-0000-000000000004'::uuid, 'siti')
) as u(id, username);

insert into auth.identities (
  provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
)
select
  u.id::text, u.id,
  jsonb_build_object('sub', u.id::text, 'email', u.email,
    'email_verified', true, 'phone_verified', false),
  'email', now(), now(), now()
from auth.users u
where u.email like '%@setara.internal';

-- Direct inserts (not svc_create_occupant) so the seed leaves no audit_log rows.
insert into public.occupants (id, username, full_name, is_admin, must_change_password) values
  ('a0000000-0000-0000-0000-000000000001', 'amin', 'Amin (Admin)', true,  false),
  ('a0000000-0000-0000-0000-000000000002', 'ali',  'Ali',          false, false),
  ('a0000000-0000-0000-0000-000000000003', 'abu',  'Abu',          false, false),
  ('a0000000-0000-0000-0000-000000000004', 'siti', 'Siti',         false, false);
