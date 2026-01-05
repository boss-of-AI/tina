"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";
import { Button } from "@/components/ui/button";
import { Plus, Trash2, GripVertical, Loader2, Save } from "lucide-react";

type Category = {
    id: string;
    name: string;
    sort_order: number;
    is_active: boolean;
};

export default function CategoryManager({ onSelectCategory }: { onSelectCategory?: (id: string) => void }) {
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [newItemName, setNewItemName] = useState("");
    const [adding, setAdding] = useState(false);

    useEffect(() => {
        fetchCategories();
    }, []);

    const fetchCategories = async () => {
        setLoading(true);
        const { data, error } = await supabase
            .from('categories')
            .select('*')
            .order('sort_order', { ascending: true });

        if (data) setCategories(data);
        setLoading(false);
    };

    const addCategory = async () => {
        if (!newItemName.trim()) return;
        setAdding(true);

        const nextOrder = categories.length > 0 ? Math.max(...categories.map(c => c.sort_order)) + 1 : 1;

        const { error } = await supabase.from('categories').insert({
            name: newItemName,
            sort_order: nextOrder
        });

        if (error) {
            alert("Error adding category: " + error.message);
        } else {
            setNewItemName("");
            fetchCategories();
        }
        setAdding(false);
    };

    const deleteCategory = async (id: string) => {
        if (!confirm("Are you sure? Dishes in this category may lose their classification.")) return;

        const { error } = await supabase.from('categories').delete().eq('id', id);
        if (error) alert("Error deleting: " + error.message);
        else fetchCategories();
    };

    const toggleActive = async (category: Category) => {
        const { error } = await supabase.from('categories').update({ is_active: !category.is_active }).eq('id', category.id);
        if (!error) {
            setCategories(categories.map(c => c.id === category.id ? { ...c, is_active: !c.is_active } : c));
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4">
                <div className="flex gap-2">
                    <input
                        className="flex-1 bg-black/20 border border-white/10 rounded-lg p-2 text-sm focus:ring-1 focus:ring-primary outline-none"
                        placeholder="New Category Name (e.g. Starters)"
                        value={newItemName}
                        onChange={(e) => setNewItemName(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && addCategory()}
                    />
                    <Button onClick={addCategory} disabled={adding || !newItemName.trim()}>
                        {adding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4 mr-1" />}
                        Add
                    </Button>
                </div>

                {loading ? (
                    <div className="flex justify-center p-8"><Loader2 className="animate-spin" /></div>
                ) : (
                    <div className="space-y-2">
                        {categories.map((cat) => (
                            <div key={cat.id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/5 group hover:border-white/10 transition-colors">
                                <div className="flex items-center gap-3">
                                    <div className="cursor-move text-muted-foreground hover:text-white">
                                        <GripVertical className="w-4 h-4" />
                                    </div>
                                    <div>
                                        <p className={`font-medium ${!cat.is_active && 'text-muted-foreground line-through'}`}>{cat.name}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    {onSelectCategory && (
                                        <Button variant="ghost" size="sm" className="h-7 text-xs hover:text-primary hover:bg-primary/10" onClick={() => onSelectCategory(cat.id)}>
                                            View Dishes
                                        </Button>
                                    )}
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className={`h-7 text-xs ${cat.is_active ? 'text-green-400 bg-green-500/10' : 'text-gray-400 bg-gray-500/10'}`}
                                        onClick={() => toggleActive(cat)}
                                    >
                                        {cat.is_active ? 'Active' : 'Hidden'}
                                    </Button>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-red-400" onClick={() => deleteCategory(cat.id)}>
                                        <Trash2 className="w-4 h-4" />
                                    </Button>
                                </div>
                            </div>
                        ))}
                        {categories.length === 0 && (
                            <p className="text-center text-muted-foreground text-sm py-4">No categories yet.</p>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
