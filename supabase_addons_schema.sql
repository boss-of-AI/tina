-- Create the library of reusable add-ons
create table if not exists addon_library (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  price numeric not null,
  is_global boolean default false,
  created_at timestamptz default now()
);

-- Link shared add-ons to specific dishes
create table if not exists dish_addon_links (
   dish_id uuid references dishes(id) on delete cascade,
   addon_id uuid references addon_library(id) on delete cascade,
   primary key (dish_id, addon_id)
);

-- Policy to allow public read access (for menu)
create policy "Public Read Addons" on addon_library for select using (true);
create policy "Public Read Links" on dish_addon_links for select using (true);

-- Policy to allow authenticated (admin/vendor) write access
-- Assuming authenticated users can edit for now, or restrict to specific roles if needed
create policy "Admin Write Addons" on addon_library for all using (auth.role() = 'authenticated');
create policy "Admin Write Links" on dish_addon_links for all using (auth.role() = 'authenticated');

-- Enable RLS
alter table addon_library enable row level security;
alter table dish_addon_links enable row level security;
