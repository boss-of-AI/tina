
"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Loader2, Plus, UploadCloud, Minus } from "lucide-react";

export default function AddDishForm({ onDishAdded }: { onDishAdded?: () => void }) {
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [name, setName] = useState("");
    const [price, setPrice] = useState("");
    const [description, setDescription] = useState("");
    const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
    const [categoryId, setCategoryId] = useState("");
    const [image, setImage] = useState("");
    const [addons, setAddons] = useState<{ name: string; price: string }[]>([]);

    const [vendors, setVendors] = useState<{ id: string; name: string }[]>([]);
    const [vendorId, setVendorId] = useState("");

    useEffect(() => {
        const fetchData = async () => {
            // Fetch Categories
            const { data: cats } = await supabase.from('categories').select('id, name, sort_order').eq('is_active', true).order('sort_order', { ascending: true });
            if (cats) {
                setCategories(cats);
                if (cats.length > 0) setCategoryId(cats[0].id);
            }

            // Fetch Vendors
            const { data: vends } = await supabase.from('vendors').select('id, name').eq('is_open', true);
            if (vends) {
                setVendors(vends);
                if (vends.length > 0) setVendorId(vends[0].id);
            }
        };
        fetchData();
    }, []);

    const addAddon = () => setAddons([...addons, { name: "", price: "" }]);
    const removeAddon = (index: number) => setAddons(addons.filter((_, i) => i !== index));
    const updateAddon = (index: number, field: 'name' | 'price', value: string) => {
        const newAddons = [...addons];
        newAddons[index] = { ...newAddons[index], [field]: value };
        setAddons(newAddons);
    };

    const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        // ... (upload logic unchanged)
        try {
            setUploading(true);
            if (!event.target.files || event.target.files.length === 0) return;
            const file = event.target.files[0];
            const fileExt = file.name.split('.').pop();
            const fileName = `${Math.random().toString(36).substring(2, 15)}_${Date.now()}.${fileExt}`;
            const filePath = `${fileName}`;

            const { error: uploadError } = await supabase.storage.from('dishes').upload(filePath, file);
            if (uploadError) throw uploadError;

            const { data } = supabase.storage.from('dishes').getPublicUrl(filePath);
            setImage(data.publicUrl);
        } catch (error: any) {
            alert(`Upload failed: ${error.message}`);
        } finally {
            setUploading(false);
        }
    };

    const handleAddDish = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            if (!vendorId) throw new Error("Please select a vendor.");

            const { error } = await supabase.from('dishes').insert({
                name,
                price: parseFloat(price),
                description,
                category_id: categoryId,
                image_url: image || null,
                vendor_id: vendorId,
                is_approved: true,
                is_out_of_stock: false,
                addons: addons.filter(a => a.name).map(a => ({ name: a.name, price: parseFloat(a.price) || 0 }))
            });

            if (error) throw error;

            // Reset form
            setName("");
            setPrice("");
            setDescription("");
            setImage("");
            setAddons([]);
            if (onDishAdded) onDishAdded();
            alert("Dish added successfully!");

        } catch (err: any) {
            alert(`Error: ${err.message}`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Card className="border-border/40 bg-card/50 glass-card">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Plus className="w-5 h-5 text-primary" />
                    Add New Dish (Direct)
                </CardTitle>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleAddDish} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <Input
                            placeholder="Dish Name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                            className="bg-black/20"
                        />
                        <Input
                            placeholder="Price (₹)"
                            type="number"
                            value={price}
                            onChange={(e) => setPrice(e.target.value)}
                            required
                            className="bg-black/20"
                        />
                    </div>
                    <Input
                        placeholder="Description (Ingredients, taste profile...)"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="bg-black/20"
                    />
                    <div className="grid grid-cols-2 gap-4">
                        <select
                            value={categoryId}
                            onChange={(e) => setCategoryId(e.target.value)}
                            className="bg-black/20 border border-white/10 rounded-lg p-2 text-sm focus:ring-1 focus:ring-primary outline-none"
                            required
                        >
                            <option value="" disabled>Select Category</option>
                            {categories.map((c) => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                        </select>
                        <select
                            value={vendorId}
                            onChange={(e) => setVendorId(e.target.value)}
                            className="bg-black/20 border border-white/10 rounded-lg p-2 text-sm focus:ring-1 focus:ring-primary outline-none"
                            required
                        >
                            <option value="" disabled>Select Vendor</option>
                            {vendors.map((v) => (
                                <option key={v.id} value={v.id}>{v.name}</option>
                            ))}
                        </select>
                    </div>

                    <div className="flex gap-2">
                        <Input
                            placeholder="Image URL (Unsplash...)"
                            value={image}
                            onChange={(e) => setImage(e.target.value)}
                            className="bg-black/20 flex-1"
                        />
                        <div className="relative">
                            <input
                                type="file"
                                accept="image/*"
                                className="absolute inset-0 w-full h-full opacity-0"
                                onChange={handleUpload}
                                disabled={uploading}
                            />
                            <Button type="button" variant="outline" size="icon" disabled={uploading}>
                                {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
                            </Button>
                        </div>
                    </div>

                    {/* Add-ons Section */}
                    <div className="space-y-3 pt-2 border-t border-white/10">
                        <div className="flex justify-between items-center">
                            <label className="text-sm font-medium text-muted-foreground">Add-ons (Optional)</label>
                            <Button type="button" variant="outline" size="sm" onClick={addAddon} className="h-7 text-xs">
                                <Plus className="w-3 h-3 mr-1" /> Add Option
                            </Button>
                        </div>

                        {addons.map((addon, index) => (
                            <div key={index} className="flex gap-2 items-center">
                                <Input
                                    placeholder="Option Name (e.g. Extra Cheese)"
                                    value={addon.name}
                                    onChange={(e) => updateAddon(index, 'name', e.target.value)}
                                    className="bg-black/20 flex-[2]"
                                />
                                <Input
                                    placeholder="Price"
                                    type="number"
                                    value={addon.price}
                                    onChange={(e) => updateAddon(index, 'price', e.target.value)}
                                    className="bg-black/20 flex-1"
                                />
                                <Button type="button" variant="ghost" size="icon" onClick={() => removeAddon(index)} className="h-9 w-9 text-muted-foreground hover:text-red-400">
                                    <Minus className="w-4 h-4" />
                                </Button>
                            </div>
                        ))}
                    </div>

                    <Button type="submit" className="w-full" disabled={loading || uploading}>
                        {loading ? <Loader2 className="animate-spin mr-2" /> : <Plus className="mr-2 h-4 w-4" />}
                        Add to Menu
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
}
