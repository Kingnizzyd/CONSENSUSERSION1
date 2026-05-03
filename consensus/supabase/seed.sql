-- Seed sample battle rap polls (safe to run multiple times)
insert into public.polls (id, title, description, entity_a_name, entity_b_name, category, rounds, featured)
values
  ('11111111-1111-1111-1111-111111111111',
   'Loaded Lux vs Calicoe',
   'URL Summer Madness 2 classic. Who actually won?',
   'Loaded Lux', 'Calicoe', 'Battle Rap', 3, true),
  ('22222222-2222-2222-2222-222222222222',
   'Hollow Da Don vs Danny Myers',
   '3-round chess match. Round-by-round scoring.',
   'Hollow Da Don', 'Danny Myers', 'Battle Rap', 3, true),
  ('33333333-3333-3333-3333-333333333333',
   'Tsu Surf vs Tay Roc',
   'Two rap legends, one war.',
   'Tsu Surf', 'Tay Roc', 'Battle Rap', 3, false),
  ('44444444-4444-4444-4444-444444444444',
   'LeBron vs Jordan — GOAT',
   'The eternal basketball debate.',
   'LeBron James', 'Michael Jordan', 'Basketball', 1, true),
  ('55555555-5555-5555-5555-555555555555',
   'Kendrick Lamar vs Drake',
   'Who won the 2024 beef, for real?',
   'Kendrick Lamar', 'Drake', 'Hip-Hop', 1, true)
on conflict (id) do nothing;
