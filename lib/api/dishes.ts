
import { supabase } from "@/lib/supabaseClient"

export type Dish = {
    id: string
    name: string
    description: string | null
    price: number
    image_url: string | null
    vendor_id: string
    category: string | null
    is_out_of_stock: boolean
    stock_visual_style: string // 'grayscale' | 'blur' | 'opacity'
    addons: { name: string; price: number }[] | null
    vendor?: {
        name: string
    }
}

// Hydrate dishes with Global and Shared Add-ons
export async function getDishes() {
    // 1. Fetch Dishes
    const { data: dishes, error: dishError } = await supabase
        .from('dishes')
        .select(`
      *,
      vendor:vendors (
        name
      ),
      category_data:categories (
        name
      )
    `)
        .order('created_at', { ascending: false });

    if (dishError) {
        console.error('Error fetching dishes:', dishError);
        return [];
    }

    // 2. Fetch All Library Add-ons
    const { data: libraryAddons, error: libError } = await supabase
        .from('addon_library')
        .select('*');

    // 3. Fetch Links
    const { data: links, error: linkError } = await supabase
        .from('dish_addon_links')
        .select('*');

    if (libError || linkError) {
        // If tables don't exist yet (migration pending), just return dishes with local add-ons
        console.warn('Addon library tables might be missing, returning local addons only.', libError || linkError);
        return dishes as Dish[];
    }

    // 4. Merge Logic
    const globalAddons = libraryAddons?.filter(a => a.is_global) || [];

    const hydratedDishes = dishes.map((dish: any) => {
        const localAddons = dish.addons || [];

        // Find shared add-ons for this dish
        const linkedAddonIds = links?.filter(l => l.dish_id === dish.id).map(l => l.addon_id) || [];
        const sharedAddons = libraryAddons?.filter(a => linkedAddonIds.includes(a.id)) || [];

        // Combine: Local + Global + Shared
        // Use a Map to prevent duplicates if names collide (optional, but good practice) 
        // For now preventing exact duplicates by name
        const allAddons = [...localAddons, ...globalAddons, ...sharedAddons];

        // Deduplicate by name (taking the last one, or first? prioritizing local? Let's prioritize Library > Local maybe? 
        // Actually, let's just append them. If "Cheese" is in local and global, user sees it twice? 
        // User request didn't specify. Let's filter unique names.
        const uniqueAddons = allAddons.filter((addon, index, self) =>
            index === self.findIndex((t) => (
                t.name === addon.name && t.price === addon.price
            ))
        );

        return {
            ...dish,
            // Fallback to old text column if new join is empty (migration safety)
            category: dish.category_data?.name || dish.category,
            addons: uniqueAddons.map(a => ({ name: a.name, price: a.price }))
        };
    });

    return hydratedDishes as Dish[];
}
