-- Create happy_hours configuration table
CREATE TABLE IF NOT EXISTS public.happy_hours (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    is_active BOOLEAN DEFAULT false,
    message TEXT DEFAULT 'Happy Hour! Free Delivery!',
    start_time TIME WITHOUT TIME ZONE,
    end_time TIME WITHOUT TIME ZONE,
    delivery_fee_override NUMERIC DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Policy to allow anyone to read (for the countdown)
ALTER TABLE public.happy_hours ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read happy_hours" ON public.happy_hours
    FOR SELECT USING (true);

CREATE POLICY "Allow admin all happy_hours" ON public.happy_hours
    FOR ALL USING (true);

-- Insert a default row if not exists (Single config pattern)
INSERT INTO public.happy_hours (is_active, start_time, end_time, message)
SELECT false, '17:00', '19:00', 'Happy Hour! Free Delivery!'
WHERE NOT EXISTS (SELECT 1 FROM public.happy_hours);
