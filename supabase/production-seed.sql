-- Production seed: run ONCE on a new project, after the migrations have been applied.
-- Safe to run twice (on conflict do nothing). Contains no users; create the first
-- admin with scripts/create-first-admin.mjs.

insert into public.bill_categories (code, name, kind, billing_day, due_day, default_amount_sen, sort_order) values
  ('sewa',     'Sewa Rumah', 'fixed',    1,  7, 120000, 1),
  ('wifi',     'WiFi',       'fixed',    1, 15,  12000, 2),
  ('air',      'Air',        'variable', 10, 20,  null, 3),
  ('elektrik', 'Elektrik',   'variable', 10, 20,  null, 4)
on conflict (code) do nothing;

insert into public.payment_recipient default values
on conflict do nothing;
