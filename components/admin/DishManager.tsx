import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Loader2, Edit2, Check, X, Trash } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type Dish = {
    id: string
    name: string
    price: number
    category_id: string
    vendor_id: string
    is_out_of_stock: boolean
    stock_visual_style: string
}

type Category = {
    id: string
    name: string
}

type Vendor = {
    id: string
    name: string
}

export default function DishManager({ externalFilterVendorId, externalFilterCategoryId, onClearFilters }: { externalFilterVendorId?: string | null, externalFilterCategoryId?: string | null, onClearFilters?: () => void }) {
    const [dishes, setDishes] = useState<Dish[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [vendors, setVendors] = useState<Vendor[]>([]);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Edit State
    const [editingDish, setEditingDish] = useState<Dish | null>(null);
    const [saving, setSaving] = useState(false);

    // View State
    const [viewMode, setViewMode] = useState<'vendor' | 'category'>('vendor');
    const [filterVendorId, setFilterVendorId] = useState<string | null>(null);
    const [filterCategoryId, setFilterCategoryId] = useState<string | null>(null);

    // Sync with external props
    useEffect(() => {
        console.log("DishManager: Props changed", { externalFilterVendorId, externalFilterCategoryId });

        if (externalFilterVendorId) {
            console.log("DishManager: Switching to Vendor Mode", externalFilterVendorId);
            setViewMode('vendor');
            setFilterVendorId(externalFilterVendorId);
            setFilterCategoryId(null);
        } else if (externalFilterCategoryId) {
            console.log("DishManager: Switching to Category Mode", externalFilterCategoryId);
            setViewMode('category');
            setFilterCategoryId(externalFilterCategoryId);
            setFilterVendorId(null);
        } else {
            // If both are null, we don't necessarily reset viewMode, but we might want to clear filters? 
            // Currently we let the user clear them manually via the banner, OR if the parent explicitly passes nulls we could clear?
            // But usually external props control "activation".
            // Let's ensure local state matches if parent clears.
            if (filterVendorId && !externalFilterVendorId && !externalFilterCategoryId) {
                // Parent cleared?
            }
        }
    }, [externalFilterVendorId, externalFilterCategoryId]);

    const fetchData = async () => {
        try {
            setLoading(true);
            const { data: d, error: e1 } = await supabase.from('dishes').select('id, name, price, category_id, vendor_id, is_out_of_stock, stock_visual_style').order('created_at', { ascending: false });
            if (e1) throw e1;
            if (d) setDishes(d);

            const { data: c } = await supabase.from('categories').select('id, name').order('sort_order');
            if (c) setCategories(c);

            const { data: v } = await supabase.from('vendors').select('id, name');
            if (v) setVendors(v);

        } catch (err: any) {
            console.error("Fetch Data Error:", err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
        const channel = supabase.channel('admin_dishes').on('postgres_changes', { event: '*', schema: 'public', table: 'dishes' }, fetchData).subscribe();
        return () => { supabase.removeChannel(channel) }
    }, []);

    const toggleStock = async (id: string, currentStatus: boolean) => {
        // Optimistic UI
        setDishes(prev => prev.map(d => d.id === id ? { ...d, is_out_of_stock: !currentStatus } : d));
        await supabase.from('dishes').update({ is_out_of_stock: !currentStatus }).eq('id', id);
    };

    const setVisualStyle = async (id: string, style: string) => {
        setDishes(prev => prev.map(d => d.id === id ? { ...d, stock_visual_style: style } : d));
        await supabase.from('dishes').update({ stock_visual_style: style }).eq('id', id);
    };

    const handleSaveEdit = async () => {
        if (!editingDish) return;
        setSaving(true);
        try {
            const { error } = await supabase.from('dishes').update({
                name: editingDish.name,
                price: editingDish.price,
                category_id: editingDish.category_id,
                vendor_id: editingDish.vendor_id
            }).eq('id', editingDish.id);

            if (error) throw error;
            setEditingDish(null);
            fetchData(); // Refresh to be sure
        } catch (err: any) {
            alert("Update Failed: " + err.message);
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm("Are you sure you want to delete this dish?")) return;
        const { error } = await supabase.from('dishes').delete().eq('id', id);
        if (error) alert("Delete Failed: " + error.message);
        else fetchData();
    }

    const renderDishList = (dishList: Dish[]) => (
        <div className="space-y-3">
            {dishList.map(dish => {
                const catParams = categories.find(c => c.id === dish.category_id);
                const vendorParams = vendors.find(v => v.id === dish.vendor_id);

                return (
                    <div key={dish.id} className="flex flex-col gap-3 p-4 bg-black/20 rounded-lg border border-white/5 hover:border-white/10 transition-colors">
                        <div className="flex items-start justify-between">
                            <div className="flex-1">
                                <div className="flex items-center gap-2">
                                    <p className="font-bold text-base">{dish.name}</p>
                                    <span className="text-xs bg-white/10 px-2 py-0.5 rounded text-muted-foreground">
                                        {catParams?.name || 'Uncategorized'}
                                    </span>
                                    {viewMode === 'category' && (
                                        <span className="text-xs bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded">
                                            {vendorParams?.name || 'No Vendor'}
                                        </span>
                                    )}
                                </div>
                                <p className="text-sm font-medium text-primary mt-1">₹{dish.price}</p>
                            </div>
                            <div className="flex gap-2">
                                <Button variant="ghost" size="icon" onClick={() => setEditingDish(dish)}>
                                    <Edit2 className="w-4 h-4 text-muted-foreground hover:text-white" />
                                </Button>
                                <Button variant="ghost" size="icon" onClick={() => handleDelete(dish.id)}>
                                    <Trash className="w-4 h-4 text-red-400/50 hover:text-red-500" />
                                </Button>
                            </div>
                        </div>

                        <div className="flex items-center justify-between border-t border-white/5 pt-3">
                            <div className="flex gap-1">
                                {['grayscale', 'blur', 'opacity'].map(style => (
                                    <button
                                        key={style}
                                        onClick={() => setVisualStyle(dish.id, style)}
                                        className={`text-[10px] px-2 py-1 rounded transition-all ${dish.stock_visual_style === style
                                            ? 'bg-primary text-black font-bold'
                                            : 'bg-white/5 text-muted-foreground'
                                            }`}
                                    >
                                        {style}
                                    </button>
                                ))}
                            </div>
                            <div className="flex items-center gap-2">
                                <span className={`text-xs font-bold uppercase ${dish.is_out_of_stock ? 'text-red-500' : 'text-green-500'}`}>
                                    {dish.is_out_of_stock ? 'Sold Out' : 'Active'}
                                </span>
                                <Switch
                                    checked={!dish.is_out_of_stock}
                                    onCheckedChange={() => toggleStock(dish.id, dish.is_out_of_stock)}
                                />
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
    );

    return (
        <Card className="border-border/40 bg-card/50 glass-card">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div>
                    <CardTitle>Inventory & Menu Editor</CardTitle>
                    <div className="flex items-center justify-between mt-4">
                        <Tabs value={viewMode} onValueChange={(v) => {
                            setViewMode(v as 'vendor' | 'category');
                            // Clear specialized filters when switching main tabs manually
                            if (!externalFilterVendorId && !externalFilterCategoryId) {
                                setFilterVendorId(null);
                                setFilterCategoryId(null);
                            }
                        }}>
                            <TabsList className="bg-white/5">
                                <TabsTrigger value="vendor" className="data-[state=active]:bg-primary data-[state=active]:text-black">By Vendor</TabsTrigger>
                                <TabsTrigger value="category" className="data-[state=active]:bg-primary data-[state=active]:text-black">By Category</TabsTrigger>
                            </TabsList>
                        </Tabs>

                        {(filterVendorId || filterCategoryId) && (
                            <span className="text-xs bg-primary/20 text-primary px-2 py-1 rounded-full flex items-center gap-1 font-mono border border-primary/20">
                                Filtering: {filterVendorId ? "Specific Vendor" : "Specific Category"}
                                <button className="hover:text-white ml-2 bg-black/20 rounded-full p-0.5" onClick={() => {
                                    setFilterVendorId(null);
                                    setFilterCategoryId(null);
                                    if (onClearFilters) onClearFilters();
                                }}>
                                    <X className="w-3 h-3" />
                                </button>
                            </span>
                        )}
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                {error && <div className="text-red-400 text-sm mb-4">{error}</div>}

                <div className="space-y-6 max-h-[600px] overflow-y-auto pr-2">
                    <div className="space-y-6 max-h-[600px] overflow-y-auto pr-2">
                        {viewMode === 'vendor' ? (
                            /* Vendor View */
                            vendors.concat({ id: 'unassigned', name: 'Unassigned' })
                                .filter(v => !filterVendorId || v.id === filterVendorId)
                                .map(vendor => {
                                    const vendorDishes = dishes.filter(d =>
                                        vendor.id === 'unassigned' ? !d.vendor_id : d.vendor_id === vendor.id
                                    );

                                    if (vendorDishes.length === 0) return null;

                                    return (
                                        <div key={vendor.id} className="space-y-3">
                                            <h3 className="text-lg font-semibold flex items-center gap-2 text-primary/80 sticky top-0 bg-[#0a0a0f] py-2 z-10 border-b border-white/5">
                                                <span className="text-white">{vendor.name}</span>
                                                <span className="text-xs bg-white/10 px-2 py-0.5 rounded-full text-muted-foreground">{vendorDishes.length} items</span>
                                            </h3>
                                            {renderDishList(vendorDishes)}
                                        </div>
                                    )
                                })
                        ) : (
                            /* Category View */
                            categories.concat({ id: 'uncategorized', name: 'Uncategorized' })
                                .filter(c => !filterCategoryId || c.id === filterCategoryId)
                                .map(category => {
                                    const categoryDishes = dishes.filter(d =>
                                        category.id === 'uncategorized' ? !d.category_id : d.category_id === category.id
                                    );

                                    if (categoryDishes.length === 0) return null;

                                    return (
                                        <div key={category.id} className="space-y-3">
                                            <h3 className="text-lg font-semibold flex items-center gap-2 text-primary/80 sticky top-0 bg-[#0a0a0f] py-2 z-10 border-b border-white/5">
                                                <span className="text-white">{category.name}</span>
                                                <span className="text-xs bg-white/10 px-2 py-0.5 rounded-full text-muted-foreground">{categoryDishes.length} items</span>
                                            </h3>
                                            {renderDishList(categoryDishes)}
                                        </div>
                                    )
                                })
                        )}
                    </div>
                </div>

                {/* Edit Dialog */}
                <Dialog open={!!editingDish} onOpenChange={(open) => !open && setEditingDish(null)}>
                    <DialogContent className="bg-[#0a0a0f] border-white/10 text-white">
                        <DialogHeader>
                            <DialogTitle>Edit Dish</DialogTitle>
                        </DialogHeader>
                        {editingDish && (
                            <div className="space-y-4 py-4">
                                <div className="grid grid-cols-4 items-center gap-4">
                                    <label className="text-right text-sm text-muted-foreground">Name</label>
                                    <Input
                                        value={editingDish.name}
                                        onChange={(e) => setEditingDish({ ...editingDish, name: e.target.value })}
                                        className="col-span-3 bg-white/5 border-white/10"
                                    />
                                </div>
                                <div className="grid grid-cols-4 items-center gap-4">
                                    <label className="text-right text-sm text-muted-foreground">Price</label>
                                    <Input
                                        type="number"
                                        value={editingDish.price}
                                        onChange={(e) => setEditingDish({ ...editingDish, price: parseFloat(e.target.value) })}
                                        className="col-span-3 bg-white/5 border-white/10"
                                    />
                                </div>
                                <div className="grid grid-cols-4 items-center gap-4">
                                    <label className="text-right text-sm text-muted-foreground">Category</label>
                                    <select
                                        className="col-span-3 bg-black/40 border border-white/10 rounded-md h-10 px-3 text-sm"
                                        value={editingDish.category_id || ""}
                                        onChange={(e) => setEditingDish({ ...editingDish, category_id: e.target.value })}
                                    >
                                        <option value="" disabled>Select Category</option>
                                        {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                    </select>
                                </div>
                                <div className="grid grid-cols-4 items-center gap-4">
                                    <label className="text-right text-sm text-muted-foreground">Vendor</label>
                                    <select
                                        className="col-span-3 bg-black/40 border border-white/10 rounded-md h-10 px-3 text-sm"
                                        value={editingDish.vendor_id || ""}
                                        onChange={(e) => setEditingDish({ ...editingDish, vendor_id: e.target.value })}
                                    >
                                        <option value="" disabled>Select Vendor</option>
                                        {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                                    </select>
                                </div>
                            </div>
                        )}
                        <DialogFooter>
                            <Button variant="ghost" onClick={() => setEditingDish(null)}>Cancel</Button>
                            <Button onClick={handleSaveEdit} disabled={saving}>
                                {saving ? <Loader2 className="animate-spin w-4 h-4" /> : "Save Changes"}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

            </CardContent>
        </Card>
    );
}
