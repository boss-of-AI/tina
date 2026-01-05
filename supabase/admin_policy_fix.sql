
-- Relaxed Policies for Admin Dashboard (Dev Mode)

-- 1. DISHES
-- Allow anyone to update dishes for now (Simulating Admin)
create policy "Enable insert for authenticated users only" on public.dishes for insert with check (auth.role() = 'authenticated');
create policy "Enable update for authenticated users only" on public.dishes for update using (auth.role() = 'authenticated');

-- 2. APP CONFIG (The Brain)
alter table public.app_config enable row level security;
create policy "Enable read access for all users" on public.app_config for select using (true);
create policy "Enable update for authenticated users only" on public.app_config for update using (auth.role() = 'authenticated');
create policy "Enable insert for authenticated users only" on public.app_config for insert with check (auth.role() = 'authenticated');

-- 3. VENDORS
create policy "Enable insert for authenticated users only" on public.vendors for insert with check (auth.role() = 'authenticated');
