-- Groups Table
CREATE TABLE IF NOT EXISTS public.groups (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    created_by UUID REFERENCES auth.users(id), -- Nullable for guest hosts? ideally auth.
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    status TEXT DEFAULT 'active', -- active, locked, ordered, closed
    code TEXT, -- 6 digit share code? or just UUID link
    locked_at TIMESTAMP WITH TIME ZONE
);

-- Group Members
CREATE TABLE IF NOT EXISTS public.group_members (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    group_id UUID REFERENCES public.groups(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id), -- Nullable for guests
    guest_name TEXT, -- If user_id is null
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_host BOOLEAN DEFAULT false
);

-- Shared Cart Items (Real-time Sync Source of Truth)
CREATE TABLE IF NOT EXISTS public.group_cart_items (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    group_id UUID REFERENCES public.groups(id) ON DELETE CASCADE,
    added_by_member_id UUID REFERENCES public.group_members(id),
    dish_id UUID REFERENCES public.dishes(id),
    quantity INTEGER DEFAULT 1,
    addons JSONB, -- Store selected addons as JSON
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS Policies
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_cart_items ENABLE ROW LEVEL SECURITY;

-- For Proof of Concept / Dev speed: Allow All Public Access (Secure later)
CREATE POLICY "Public Groups" ON public.groups FOR ALL USING (true);
CREATE POLICY "Public Members" ON public.group_members FOR ALL USING (true);
CREATE POLICY "Public Cart" ON public.group_cart_items FOR ALL USING (true);

-- Enable Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.groups;
ALTER PUBLICATION supabase_realtime ADD TABLE public.group_members;
ALTER PUBLICATION supabase_realtime ADD TABLE public.group_cart_items;
