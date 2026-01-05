
-- FoodieSocial Master Schema (Reset Version)

-- 0. CLEANUP (Drop tables if they exist to force a fresh start)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();

DROP TABLE IF EXISTS public.order_items CASCADE;
DROP TABLE IF EXISTS public.orders CASCADE;
DROP TABLE IF EXISTS public.foodie_groups CASCADE;
DROP TABLE IF EXISTS public.dishes CASCADE;
DROP TABLE IF EXISTS public.vendors CASCADE;
DROP TABLE IF EXISTS public.marketing_campaigns CASCADE;
DROP TABLE IF EXISTS public.app_config CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

-- 1. PROFILES (Clients, Vendors, Riders, Admins)
create table public.profiles (
  id uuid references auth.users not null primary key,
  email text,
  role text default 'client', -- 'client', 'vendor', 'admin', 'rider'
  full_name text,
  avatar_url text,
  created_at timestamp with time zone default timezone('utc'::text, now())
);
alter table public.profiles enable row level security;
create policy "Public profiles are viewable by everyone." on public.profiles for select using (true);
create policy "Users can insert their own profile." on public.profiles for insert with check (auth.uid() = id);
create policy "Users can update own profile." on public.profiles for update using (auth.uid() = id);

-- 2. VENDORS (Stores)
create table public.vendors (
  id uuid default gen_random_uuid() primary key,
  owner_id uuid references public.profiles(id),
  name text not null,
  description text,
  image_url text,
  is_active boolean default true,
  created_at timestamp with time zone default timezone('utc'::text, now())
);
alter table public.vendors enable row level security;
create policy "Vendors viewable by everyone" on public.vendors for select using (true);

-- 3. DISHES (Menu Items with Advanced Options)
create table public.dishes (
  id uuid default gen_random_uuid() primary key,
  vendor_id uuid references public.vendors(id),
  name text not null,
  description text,
  price numeric not null,
  image_url text,
  category text, -- 'Starter', 'Main', 'Dessert'
  is_approved boolean default false, -- Admin approval flow
  is_out_of_stock boolean default false,
  stock_visual_style text default 'grayscale', -- 'grayscale', 'blur', 'opacity'
  created_at timestamp with time zone default timezone('utc'::text, now())
);
alter table public.dishes enable row level security;
create policy "Dishes viewable by everyone" on public.dishes for select using (true);

-- 4. FOODIE GROUPS (Shared Cart)
create table public.foodie_groups (
  id uuid default gen_random_uuid() primary key,
  creator_id uuid references public.profiles(id),
  name text,
  status text default 'active', -- 'active', 'ordered', 'closed'
  timer_ends_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- 5. ORDERS (Now supports scheduling)
create table public.orders (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id),
  vendor_id uuid references public.vendors(id),
  group_id uuid references public.foodie_groups(id), -- Null if individual
  status text default 'pending', -- 'pending', 'accepted', 'prepared', 'out_for_delivery', 'reached', 'completed'
  total_amount numeric not null,
  delivery_fee numeric default 0,
  payment_method text, -- 'upi', 'cod', 'card'
  payment_status text default 'pending',
  
  -- Scheduling Fields
  is_preordered boolean default false,
  scheduled_for timestamp with time zone, -- Null = ASAP
  
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- 6. ORDER ITEMS (Line items)
create table public.order_items (
  id uuid default gen_random_uuid() primary key,
  order_id uuid references public.orders(id),
  dish_id uuid references public.dishes(id),
  quantity integer default 1,
  price_at_time numeric not null,
  customizations jsonb, -- e.g. {"spicy": "high", "extra_cheese": true}
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- 7. APP CONFIG (Global Dynamic Settings - The "Brain")
create table public.app_config (
  key text primary key,
  value text not null,
  description text,
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

-- 8. NOTIFICATIONS / MARKETING CAMPAIGNS
create table public.marketing_campaigns (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  message text not null,
  image_url text,
  target_audience text default 'all',
  scheduled_for timestamp with time zone,
  is_sent boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- SEED INITIAL CONFIG
insert into public.app_config (key, value, description) values
  ('min_order_individual', '200', 'Minimum order amount for individual orders'),
  ('free_delivery_threshold_individual', '500', 'Cart value for free delivery (Individual)'),
  ('free_delivery_threshold_group', '350', 'Cart value for free delivery (Group Cart)'),
  ('happy_hour_start', '14:00', 'Start time for Happy Hour (24h format)'),
  ('happy_hour_end', '17:00', 'End time for Happy Hour (24h format)'),
  ('happy_hour_min_order', '150', 'Min order during happy hour for free delivery'),
  ('enable_scheduled_orders', 'true', 'Master toggle for scheduling feature'),
  ('prepay_only_for_scheduled', 'true', 'If true, scheduled orders must be paid in advance');

-- TRIGGER for New User Profile
create or replace function public.handle_new_user() 
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name', 'client');
  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
