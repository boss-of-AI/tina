"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Trash2, Store, Loader2, RefreshCw } from "lucide-react";
import { Switch } from "@/components/ui/switch";

type Vendor = {
    id: string;
    name: string;
    is_open: boolean;
    image_url?: string;
};

export default function VendorManager({ onSelectVendor }: { onSelectVendor?: (id: string) => void }) {
    const [vendors, setVendors] = useState<Vendor[]>([]);
    const [loading, setLoading] = useState(true);
    const [newVendorName, setNewVendorName] = useState("");
    const [adding, setAdding] = useState(false);

    useEffect(() => {
        fetchVendors();
    }, []);

    const fetchVendors = async () => {
        setLoading(true);
        const { data, error } = await supabase
            .from('vendors')
            .select('*')
            .order('created_at', { ascending: true });

        if (data) setVendors(data);
        setLoading(false);
    };

    const addVendor = async () => {
        if (!newVendorName.trim()) return;
        setAdding(true);

        const { error } = await supabase.from('vendors').insert({
            name: newVendorName,
            is_open: true
        });

        if (error) {
            alert("Error adding vendor: " + error.message);
        } else {
            setNewVendorName("");
            fetchVendors();
        }
        setAdding(false);
    };

    const deleteVendor = async (id: string) => {
        if (!confirm("Delete this vendor? This might break dishes assigned to it.")) return;

        const { error } = await supabase.from('vendors').delete().eq('id', id);
        if (error) alert("Error deleting: " + error.message);
        else fetchVendors();
    };

    const toggleOpen = async (vendor: Vendor) => {
        // Optimistic
        setVendors(prev => prev.map(v => v.id === vendor.id ? { ...v, is_open: !v.is_open } : v));

        const { error } = await supabase.from('vendors').update({ is_open: !vendor.is_open }).eq('id', vendor.id);
        if (error) {
            alert("Failed to update status");
            fetchVendors(); // revert
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4">
                <div className="flex gap-2">
                    <Input
                        className="flex-1 bg-black/20"
                        placeholder="New Vendor Name (e.g. Pizza Station)"
                        value={newVendorName}
                        onChange={(e) => setNewVendorName(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && addVendor()}
                    />
                    <Button onClick={addVendor} disabled={adding || !newVendorName.trim()}>
                        {adding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4 mr-1" />}
                        Add
                    </Button>
                </div>

                {loading ? (
                    <div className="flex justify-center p-8"><Loader2 className="animate-spin" /></div>
                ) : (
                    <div className="space-y-3">
                        {vendors.map((vendor) => (
                            <div key={vendor.id} className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/5 hover:border-white/10 transition-colors">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-primary/10 rounded-full text-primary">
                                        <Store className="w-4 h-4" />
                                    </div>
                                    <div>
                                        <p className="font-medium">{vendor.name}</p>
                                        <div className="flex items-center gap-2">
                                            <p className={`text-xs ${vendor.is_open ? 'text-green-400' : 'text-red-400'}`}>
                                                {vendor.is_open ? 'Open' : 'Closed'}
                                            </p>

                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    {onSelectVendor && (
                                        <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => onSelectVendor(vendor.id)}>
                                            View Menu
                                        </Button>
                                    )}
                                    <Switch
                                        checked={vendor.is_open}
                                        onCheckedChange={() => toggleOpen(vendor)}
                                    />
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-red-400" onClick={() => deleteVendor(vendor.id)}>
                                        <Trash2 className="w-4 h-4" />
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
