-- Make sure RLS is enabled or disabled as needed. 
-- For development speed, we'll ensure public access is fully open effectively for Admin usage.

ALTER TABLE public.dishes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public Read Dishes" ON public.dishes;
DROP POLICY IF EXISTS "Public Insert Dishes" ON public.dishes;
DROP POLICY IF EXISTS "Public Update Dishes" ON public.dishes;
DROP POLICY IF EXISTS "Public Delete Dishes" ON public.dishes;
DROP POLICY IF EXISTS "Public Manage Dishes" ON public.dishes;

CREATE POLICY "Public Manage Dishes" ON public.dishes FOR ALL USING (true) WITH CHECK (true);
