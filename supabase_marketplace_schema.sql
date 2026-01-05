-- Enable UUID extension if not enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Create Vendors Table (if not exists)
CREATE TABLE IF NOT EXISTS public.vendors (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    name TEXT NOT NULL
);

-- 2. Add Missing Columns to Vendors (Safe Migration)
DO $$
BEGIN
    -- Add is_open
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vendors' AND column_name = 'is_open') THEN
        ALTER TABLE public.vendors ADD COLUMN is_open BOOLEAN DEFAULT true;
    END IF;

    -- Add image_url
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vendors' AND column_name = 'image_url') THEN
        ALTER TABLE public.vendors ADD COLUMN image_url TEXT;
    END IF;

    -- Add user_id
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vendors' AND column_name = 'user_id') THEN
        ALTER TABLE public.vendors ADD COLUMN user_id UUID REFERENCES auth.users(id);
    END IF;
END $$;

-- 3. Create Categories Table
CREATE TABLE IF NOT EXISTS public.categories (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    name TEXT NOT NULL UNIQUE,
    sort_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true
);

-- 4. Update Dishes Table
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'dishes' AND column_name = 'vendor_id') THEN
        ALTER TABLE public.dishes ADD COLUMN vendor_id UUID REFERENCES public.vendors(id);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'dishes' AND column_name = 'category_id') THEN
        ALTER TABLE public.dishes ADD COLUMN category_id UUID REFERENCES public.categories(id);
    END IF;
END $$;

-- 5. Enable RLS
ALTER TABLE public.vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

-- 6. Create Policies (Drop existing first to avoid errors if re-running)
DROP POLICY IF EXISTS "Public Read Vendors" ON public.vendors;
DROP POLICY IF EXISTS "Public Manage Vendors" ON public.vendors;
DROP POLICY IF EXISTS "Public Read Categories" ON public.categories;
DROP POLICY IF EXISTS "Public Manage Categories" ON public.categories;

CREATE POLICY "Public Read Vendors" ON public.vendors FOR SELECT USING (true);
CREATE POLICY "Public Manage Vendors" ON public.vendors FOR ALL USING (true);
CREATE POLICY "Public Read Categories" ON public.categories FOR SELECT USING (true);
CREATE POLICY "Public Manage Categories" ON public.categories FOR ALL USING (true);

-- 7. Insert Default Config
INSERT INTO public.app_config (key, value)
VALUES ('show_vendors_to_customers', 'false')
ON CONFLICT (key) DO NOTHING;

-- 8. Seed Data
INSERT INTO public.categories (name, sort_order) VALUES 
('Starters', 1),
('Main Course', 2),
('Desserts', 3),
('Beverages', 4)
ON CONFLICT (name) DO NOTHING;

-- Seed default vendor only if table is empty or specific vendor likely missing
INSERT INTO public.vendors (name, is_open) 
SELECT 'Main Kitchen', true
WHERE NOT EXISTS (SELECT 1 FROM public.vendors WHERE name = 'Main Kitchen');
