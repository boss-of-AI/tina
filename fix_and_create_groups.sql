-- 1. FIX: Ensure dishes has a Primary Key
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'dishes_pkey') THEN
        ALTER TABLE public.dishes ADD PRIMARY KEY (id);
    END IF;
END $$;

-- 2. Groups Table
CREATE TABLE IF NOT EXISTS public.groups (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    status TEXT DEFAULT 'active', -- active, locked, ordered, closed
    code TEXT,
    locked_at TIMESTAMP WITH TIME ZONE
);

-- 3. Group Members
CREATE TABLE IF NOT EXISTS public.group_members (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    group_id UUID REFERENCES public.groups(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id),
    guest_name TEXT,
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_host BOOLEAN DEFAULT false
);

-- 4. Shared Cart Items
CREATE TABLE IF NOT EXISTS public.group_cart_items (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    group_id UUID REFERENCES public.groups(id) ON DELETE CASCADE,
    added_by_member_id UUID REFERENCES public.group_members(id),
    dish_id UUID REFERENCES public.dishes(id),
    quantity INTEGER DEFAULT 1,
    addons JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. RLS Policies
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_cart_items ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    -- Drop policies to avoid 'already exists' errors if re-running
    DROP POLICY IF EXISTS "Public Groups" ON public.groups;
    DROP POLICY IF EXISTS "Public Members" ON public.group_members;
    DROP POLICY IF EXISTS "Public Cart" ON public.group_cart_items;
END $$;

CREATE POLICY "Public Groups" ON public.groups FOR ALL USING (true);
CREATE POLICY "Public Members" ON public.group_members FOR ALL USING (true);
CREATE POLICY "Public Cart" ON public.group_cart_items FOR ALL USING (true);

-- 6. Enable Realtime
BEGIN;
  DROP PUBLICATION IF EXISTS supabase_realtime;
  CREATE PUBLICATION supabase_realtime FOR TABLE public.groups, public.group_members, public.group_cart_items, public.dishes, public.orders;
COMMIT;
