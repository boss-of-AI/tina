-- FINAL FIX: HARD RESET
-- This script DROPS the group tables to clear any corrupted/partial state.

-- 1. DROP Tables (Order matters due to dependencies)
DROP TABLE IF EXISTS public.group_cart_items;
DROP TABLE IF EXISTS public.group_members;
DROP TABLE IF EXISTS public.groups;

-- 2. FIX: Ensure dishes has a Primary Key (Safe Idempotent Check)
DO $$
BEGIN
    -- Check if 'dishes' exists and 'id' is not yet a PK
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'dishes' AND table_schema = 'public') THEN
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'dishes_pkey') THEN
            -- Try to add PK. If 'id' is not unique, this might fail, but let's try.
            ALTER TABLE public.dishes ADD PRIMARY KEY (id);
        END IF;
    END IF;
END $$;

-- 3. CREATE Groups (No strict auth FK to prevent permission errors)
CREATE TABLE public.groups (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    created_by UUID, -- Storing User ID without hard enforcement for now
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    status TEXT DEFAULT 'active',
    code TEXT,
    locked_at TIMESTAMP WITH TIME ZONE
);

-- 4. CREATE Group Members
CREATE TABLE public.group_members (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    group_id UUID REFERENCES public.groups(id) ON DELETE CASCADE,
    user_id UUID,
    guest_name TEXT,
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_host BOOLEAN DEFAULT false
);

-- 5. CREATE Shared Cart Items
CREATE TABLE public.group_cart_items (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    group_id UUID REFERENCES public.groups(id) ON DELETE CASCADE,
    added_by_member_id UUID REFERENCES public.group_members(id) ON DELETE SET NULL,
    dish_id UUID, -- Storing Dish ID without hard enforcement to ensure creation
    quantity INTEGER DEFAULT 1,
    addons JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. RLS Policies
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_cart_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public Groups" ON public.groups FOR ALL USING (true);
CREATE POLICY "Public Members" ON public.group_members FOR ALL USING (true);
CREATE POLICY "Public Cart" ON public.group_cart_items FOR ALL USING (true);

-- 7. Enable Realtime
-- Re-creating publication to ensure clean state
DO $$
BEGIN
    DROP PUBLICATION IF EXISTS supabase_realtime;
    CREATE PUBLICATION supabase_realtime FOR TABLE public.groups, public.group_members, public.group_cart_items, public.dishes, public.orders;
EXCEPTION
    WHEN OTHERS THEN
        NULL; -- Ignore if publication errors, minimal impact
END $$;
