
-- BASIC SEED DATA

-- 1. Create a Vendor
-- Note: You can't insert into auth.users via SQL easily in local, 
-- so we'll just insert into public tables assuming IDs exist or letting them generate.
-- For a real strict seed, we need profile IDs. We'll skip User/Profile seeding via SQL 
-- and rely on the UI SignUp to create users.

-- 2. Insert Vendors manually (Admins would do this in UI)
insert into public.vendors (id, name, description, image_url) values
  ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Spice Symphony', 'Authentic Hyderabadi Biryani', 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8'),
  ('b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', 'Pizza Paradise', 'Wood fired italian pizzas', 'https://images.unsplash.com/photo-1594007654729-407eedc4be65');

-- 3. Insert Dishes
insert into public.dishes (name, description, price, vendor_id, category, is_approved, is_out_of_stock) values
  ('Hyderabadi Chicken Dum Biryani', 'Rich aromatic rice with tender chicken', 350, 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Main', true, false),
  ('Butter Chicken', 'Creamy tomato gravy', 320, 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Main', true, false),
  ('Margherita Pizza', 'Classic cheese and basil', 250, 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', 'Main', true, false),
  ('Pepperoni Feast', 'Loaded with pepperoni slices', 400, 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', 'Main', true, true); -- OOS Example
