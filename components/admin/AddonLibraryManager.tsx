"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Plus, Trash2, Link as LinkIcon, Globe, Check } from "lucide-react";
import { Dish, getDishes } from "@/lib/api/dishes";

type LibraryAddon = {
    id: string
    name: string
    price: number
    is_global: boolean
}

export default function AddonLibraryManager() {
    const [addons, setAddons] = useState<LibraryAddon[]>([]);
    const [dishes, setDishes] = useState<Dish[]>([]);
    const [loading, setLoading] = useState(false);

    // New Addon State
    const [newName, setNewName] = useState("");
    const [newPrice, setNewPrice] = useState("");
    const [isGlobal, setIsGlobal] = useState(false);

    // Linking State
    const [linkingAddon, setLinkingAddon] = useState<LibraryAddon | null>(null);
    const [selectedDishIds, setSelectedDishIds] = useState<string[]>([]);
    const [isSavingLinks, setIsSavingLinks] = useState(false);

    useEffect(() => {
        fetchLibrary();
        fetchDishes();
    }, []);

    const fetchLibrary = async () => {
        const { data } = await supabase.from('addon_library').select('*').order('created_at', { ascending: false });
        if (data) setAddons(data);
    };

    const fetchDishes = async () => {
        // We use the raw fetch here or the API? The API hydrates add-ons which we don't strictly need just for the list of names, 
        // but it's fine to re-use. Actually, better to just fetch raw names/ids to avoid overhead if list is huge.
        const { data } = await supabase.from('dishes').select('id, name');
        if (data) setDishes(data as Dish[]);
    };

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const { error } = await supabase.from('addon_library').insert({
                name: newName,
                price: parseFloat(newPrice),
                is_global: isGlobal
            });
            if (error) throw error;

            // Reset
            setNewName("");
            setNewPrice("");
            setIsGlobal(false);
            fetchLibrary();
        } catch (err: any) {
            alert("Error creating add-on: " + err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm("Delete this add-on?")) return;
        const { error } = await supabase.from('addon_library').delete().eq('id', id);
        if (error) alert("Error deleting: " + error.message);
        else fetchLibrary();
    };

    const openLinkModal = async (addon: LibraryAddon) => {
        setLinkingAddon(addon);
        // Fetch existing links
        const { data } = await supabase.from('dish_addon_links').select('dish_id').eq('addon_id', addon.id);
        if (data) setSelectedDishIds(data.map(d => d.dish_id));
    };

    const toggleDishSelection = (dishId: string) => {
        setSelectedDishIds(prev =>
            prev.includes(dishId) ? prev.filter(id => id !== dishId) : [...prev, dishId]
        );
    };

    const saveLinks = async () => {
        if (!linkingAddon) return;
        setIsSavingLinks(true);
        try {
            // Delete old links
            await supabase.from('dish_addon_links').delete().eq('addon_id', linkingAddon.id);

            // Insert new links
            if (selectedDishIds.length > 0) {
                const inserts = selectedDishIds.map(dishId => ({
                    addon_id: linkingAddon.id,
                    dish_id: dishId
                }));
                const { error } = await supabase.from('dish_addon_links').insert(inserts);
                if (error) throw error;
            }

            setLinkingAddon(null);
            alert("Links updated!");
        } catch (err: any) {
            alert("Error linking: " + err.message);
        } finally {
            setIsSavingLinks(false);
        }
    };

    return (
        <Card className="border-border/40 bg-card/50 glass-card">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Globe className="w-5 h-5 text-primary" />
                    Global & Shared Add-ons Library
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                {/* Create Form */}
                <form onSubmit={handleCreate} className="flex gap-4 items-end bg-black/20 p-4 rounded-xl border border-white/5">
                    <div className="flex-1 space-y-2">
                        <label className="text-xs text-muted-foreground ml-1">Name</label>
                        <Input
                            placeholder="e.g. Cutlery, Ketchup"
                            value={newName}
                            onChange={e => setNewName(e.target.value)}
                            required
                            className="bg-black/20"
                        />
                    </div>
                    <div className="w-24 space-y-2">
                        <label className="text-xs text-muted-foreground ml-1">Price</label>
                        <Input
                            placeholder="0"
                            type="number"
                            value={newPrice}
                            onChange={e => setNewPrice(e.target.value)}
                            required
                            className="bg-black/20"
                        />
                    </div>
                    <div className="flex items-center gap-2 pb-3 px-2">
                        <input
                            type="checkbox"
                            id="isGlobal"
                            checked={isGlobal}
                            onChange={e => setIsGlobal(e.target.checked)}
                            className="w-4 h-4 rounded border-gray-600 bg-gray-700 text-primary focus:ring-primary"
                        />
                        <label htmlFor="isGlobal" className="text-sm cursor-pointer select-none">Global (All Dishes)</label>
                    </div>
                    <Button type="submit" disabled={loading}>
                        <Plus className="w-4 h-4 mr-2" /> Add
                    </Button>
                </form>

                {/* List */}
                <div className="space-y-2">
                    {addons.length === 0 && <p className="text-center text-muted-foreground py-4">No library add-ons yet.</p>}

                    {addons.map(addon => (
                        <div key={addon.id} className="flex items-center justify-between p-3 bg-white/5 border border-white/5 rounded-lg hover:bg-white/10 transition-colors">
                            <div className="flex items-center gap-3">
                                <div className={`px-2 py-1 rounded text-xs font-bold ${addon.is_global ? 'bg-primary/20 text-primary' : 'bg-blue-500/20 text-blue-400'}`}>
                                    {addon.is_global ? 'GLOBAL' : 'SHARED'}
                                </div>
                                <span className="font-medium">{addon.name}</span>
                                <span className="text-muted-foreground text-sm">₹{addon.price}</span>
                            </div>
                            <div className="flex items-center gap-2">
                                {!addon.is_global && (
                                    <Button variant="ghost" size="sm" onClick={() => openLinkModal(addon)} className="text-blue-400 hover:text-blue-300">
                                        <LinkIcon className="w-4 h-4 mr-2" /> Link
                                    </Button>
                                )}
                                <Button variant="ghost" size="icon" onClick={() => handleDelete(addon.id)} className="text-red-400 hover:text-red-300">
                                    <Trash2 className="w-4 h-4" />
                                </Button>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Linking Modal (Inline Overlay for simplicity or dedicated Dialog) -- Using fixed overlay */}
                {linkingAddon && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
                        <div className="bg-[#0a0a0f] border border-white/10 max-w-lg w-full max-h-[80vh] flex flex-col rounded-2xl shadow-2xl">
                            <div className="p-4 border-b border-white/10 flex justify-between items-center">
                                <h3 className="font-bold">Link "{linkingAddon.name}" to Dishes</h3>
                                <Button variant="ghost" size="icon" onClick={() => setLinkingAddon(null)}><Plus className="rotate-45" /></Button>
                            </div>
                            <div className="p-4 overflow-y-auto flex-1 space-y-2">
                                {dishes.map(dish => (
                                    <div
                                        key={dish.id}
                                        onClick={() => toggleDishSelection(dish.id)}
                                        className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors ${selectedDishIds.includes(dish.id)
                                                ? 'bg-primary/20 border-primary/50'
                                                : 'bg-white/5 border-white/5 hover:bg-white/10'
                                            }`}
                                    >
                                        <span>{dish.name}</span>
                                        {selectedDishIds.includes(dish.id) && <Check className="w-4 h-4 text-primary" />}
                                    </div>
                                ))}
                            </div>
                            <div className="p-4 border-t border-white/10 flex justify-end gap-2">
                                <Button variant="outline" onClick={() => setLinkingAddon(null)}>Cancel</Button>
                                <Button onClick={saveLinks} disabled={isSavingLinks}>
                                    {isSavingLinks ? "Saving..." : `Save (${selectedDishIds.length} Dishes)`}
                                </Button>
                            </div>
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
