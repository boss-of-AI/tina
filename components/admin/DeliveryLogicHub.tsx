
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Save, Clock, Truck, CreditCard, Calendar, Settings } from "lucide-react";

type ConfigItem = {
    key: string
    value: string
    description: string
}

export default function DeliveryLogicHub() {
    const [config, setConfig] = useState<ConfigItem[]>([]);
    const [loading, setLoading] = useState(false);

    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        fetchOrderConfig();
        fetchHappyHour();
    }, []);



    const [happyHourConfig, setHappyHourConfig] = useState({
        id: '',
        is_active: false,
        start_time: '17:00',
        end_time: '19:00',
        message: 'Happy Hour! Free Delivery!',
        delivery_fee_override: 0
    });

    const fetchOrderConfig = async () => {
        try {
            const { data, error } = await supabase.from('app_config').select('*').order('key');
            if (error) throw error;
            if (data) setConfig(data);
        } catch (err: any) {
            console.error("Fetch Config Error:", err);
            setError(err.message || "Failed to connect to Delivery Logic Database.");
        }
    };

    const fetchHappyHour = async () => {
        const { data } = await supabase.from('happy_hours').select('*').limit(1).single();
        if (data) {
            setHappyHourConfig({
                id: data.id,
                is_active: data.is_active,
                start_time: data.start_time,
                end_time: data.end_time,
                message: data.message || '',
                delivery_fee_override: data.delivery_fee_override
            });
        }
    };

    const saveHappyHour = async () => {
        setLoading(true);
        try {
            // Either update existing or insert new if strictly empty (though SQL ensures 1 row)
            const payload = {
                is_active: happyHourConfig.is_active,
                start_time: happyHourConfig.start_time,
                end_time: happyHourConfig.end_time,
                message: happyHourConfig.message
            };

            let query;
            if (happyHourConfig.id) {
                query = supabase.from('happy_hours').update(payload).eq('id', happyHourConfig.id);
            } else {
                query = supabase.from('happy_hours').insert(payload);
            }

            const { error } = await query;
            if (error) throw error;
            alert("Happy Hour Updated!");
        } catch (e: any) {
            alert("Happy Hour Save Failed: " + e.message);
        } finally {
            setLoading(false);
        }
    };

    const handleUpdate = (key: string, newValue: string) => {
        setConfig(current => {
            const exists = current.find(item => item.key === key);
            if (exists) {
                return current.map(item => item.key === key ? { ...item, value: newValue } : item);
            }
            // Add new key if not exists
            return [...current, { key, value: newValue, description: 'Added via UI' }];
        });
    };

    const saveAll = async () => {
        setLoading(true);
        try {
            const updates = config.map(item => supabase.from('app_config').upsert({ key: item.key, value: item.value }));
            const results = await Promise.all(updates);

            const errors = results.filter(r => r.error);
            if (errors.length > 0) {
                console.error(errors);
                throw new Error("Database rejected update. Are you logged in?");
            }

            alert("Delivery Logic Updated Successfully!");
        } catch (e: any) {
            alert(`Failed to save: ${e.message}`);
        } finally {
            setLoading(false);
        }
    };

    // Helper to get value
    const getVal = (key: string) => config.find(c => c.key === key)?.value || "";

    return (
        <Card className="border-primary/20 bg-primary/5 glass-card shadow-lg shadow-primary/5">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-primary">
                    <Truck className="w-5 h-5" />
                    Delivery Logic Hub (The Brain)
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-8">
                {error && (
                    <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-500 rounded-lg">
                        <p className="font-bold">Connection Error</p>
                        <p className="text-sm">{error}</p>
                        <p className="text-xs mt-2 text-muted-foreground">Check your internet connection or Supabase credentials.</p>
                    </div>
                )}

                {/* 1. FEE THRESHOLDS */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                            <DollarSignIcon /> Fee Thresholds
                        </h3>
                        <div className="space-y-3">
                            <ConfigInput
                                label="Individual Free Delivery (> ₹)"
                                value={getVal('free_delivery_threshold_individual')}
                                onChange={(v) => handleUpdate('free_delivery_threshold_individual', v)}
                            />
                            <ConfigInput
                                label="Group Order Free Delivery (> ₹)"
                                value={getVal('free_delivery_threshold_group')}
                                onChange={(v) => handleUpdate('free_delivery_threshold_group', v)}
                            />
                            <ConfigInput
                                label="Min Order Amount (Individual)"
                                value={getVal('min_order_individual')}
                                onChange={(v) => handleUpdate('min_order_individual', v)}
                            />
                        </div>
                    </div>

                    {/* 2. HAPPY HOUR */}
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                                <Clock className="w-4 h-4" /> Happy Hour
                            </h3>
                            <Switch
                                checked={happyHourConfig.is_active}
                                onCheckedChange={(checked) => setHappyHourConfig({ ...happyHourConfig, is_active: checked })}
                            />
                        </div>

                        <div className={`p-4 rounded-xl border border-white/5 space-y-4 transition-all ${happyHourConfig.is_active ? 'bg-black/20 opacity-100 pointer-events-auto' : 'bg-black/10 opacity-50 pointer-events-none'}`}>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs text-gray-400 mb-1 block">Start Time</label>
                                    <input
                                        type="time"
                                        className="w-full bg-background/50 border border-white/10 rounded-md p-2 text-sm text-white focus:border-primary outline-none"
                                        value={happyHourConfig.start_time}
                                        onChange={(e) => setHappyHourConfig({ ...happyHourConfig, start_time: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="text-xs text-gray-400 mb-1 block">End Time</label>
                                    <input
                                        type="time"
                                        className="w-full bg-background/50 border border-white/10 rounded-md p-2 text-sm text-white focus:border-primary outline-none"
                                        value={happyHourConfig.end_time}
                                        onChange={(e) => setHappyHourConfig({ ...happyHourConfig, end_time: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="text-xs text-gray-400 mb-1 block">Promotion Message</label>
                                <Input
                                    value={happyHourConfig.message}
                                    onChange={(e) => setHappyHourConfig({ ...happyHourConfig, message: e.target.value })}
                                    className="bg-background/50 border-white/10"
                                />
                            </div>
                            <div className="flex justify-end">
                                <Button size="sm" onClick={saveHappyHour} disabled={loading}>
                                    {loading ? "Saving..." : "Update Happy Hour"}
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 3. SCHEDULED ORDERS & PAYMENT */}
                <div className="border-t border-dashed border-white/10 pt-6">
                    <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2 mb-4">
                        <Calendar className="w-4 h-4" /> Scheduling & Payments
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="flex items-center justify-between bg-black/20 p-4 rounded-xl border border-white/5">
                            <div>
                                <label className="font-medium text-sm block">Enable Scheduled Orders</label>
                                <p className="text-xs text-muted-foreground">Allow customers to book ahead</p>
                            </div>
                            <Switch
                                checked={getVal('enable_scheduled_orders') === 'true'}
                                onCheckedChange={(checked) => handleUpdate('enable_scheduled_orders', String(checked))}
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="font-medium text-sm block">Payment Rule for Scheduled Orders</label>
                            <div className="flex gap-2">
                                <Button
                                    type="button"
                                    variant={getVal('prepay_only_for_scheduled') === 'true' ? 'default' : 'outline'}
                                    onClick={() => handleUpdate('prepay_only_for_scheduled', 'true')}
                                    className="flex-1 text-xs"
                                >
                                    Overfront Only
                                </Button>
                                <Button
                                    type="button"
                                    variant={getVal('prepay_only_for_scheduled') === 'false' ? 'default' : 'outline'}
                                    onClick={() => handleUpdate('prepay_only_for_scheduled', 'false')}
                                    className="flex-1 text-xs"
                                >
                                    Pay Later Allowed
                                </Button>
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                                {getVal('prepay_only_for_scheduled') === 'true'
                                    ? "Customer must pay now to secure the slot."
                                    : "Customer can choose to pay at time of delivery."}
                            </p>
                        </div>
                    </div>
                </div>

                {/* 4. AUTOMATION & WORKFLOW */}
                <div className="border-t border-dashed border-white/10 pt-6">
                    <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2 mb-4">
                        <Truck className="w-4 h-4" /> Workflow Automation
                    </h3>
                    <div className="space-y-4">
                        <div className="flex items-center justify-between bg-black/20 p-4 rounded-xl border border-white/5">
                            <div>
                                <label className="font-medium text-sm block">Automate Vendor Forwarding</label>
                                <p className="text-xs text-muted-foreground">Skip Admin Review and send orders directly to Vendor</p>
                            </div>
                            <Switch
                                checked={getVal('auto_forward_orders') === 'true'}
                                onCheckedChange={(checked) => handleUpdate('auto_forward_orders', String(checked))}
                            />
                        </div>
                        <div className="flex items-center justify-between bg-black/20 p-4 rounded-xl border border-white/5">
                            <div>
                                <label className="font-medium text-sm block">Vendor Auto-Accept</label>
                                <p className="text-xs text-muted-foreground">Automatically mark properly routed orders as Accepted (bypassing Vendor click)</p>
                            </div>
                            <Switch
                                checked={getVal('auto_vendor_accept') === 'true'}
                                onCheckedChange={(checked) => handleUpdate('auto_vendor_accept', String(checked))}
                            />
                        </div>
                    </div>
                </div>

                {/* 5. UI & POLICIES */}
                <div className="border-t border-dashed border-white/10 pt-6">
                    <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2 mb-4">
                        <Settings className="w-4 h-4" /> UI & Policies
                    </h3>
                    <div className="flex items-center justify-between bg-black/20 p-4 rounded-xl border border-white/5">
                        <div>
                            <label className="font-medium text-sm block">Hide Add-on Prices in Dialog</label>
                            <p className="text-xs text-muted-foreground">Don't show +₹XX in the customization popup (Price will only show in Cart)</p>
                        </div>
                        <Switch
                            checked={getVal('hide_addon_prices_in_dialog') === 'true'}
                            onCheckedChange={(checked) => handleUpdate('hide_addon_prices_in_dialog', String(checked))}
                        />
                    </div>
                </div>

                <div className="pt-4">
                    <Button onClick={saveAll} className="w-full h-12 text-base font-semibold" disabled={loading}>
                        {loading ? "Saving..." : <><Save className="w-4 h-4 mr-2" /> Commit Logic Changes</>}
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}

function ConfigInput({ label, value, onChange }: { label: string, value: string, onChange: (v: string) => void }) {
    return (
        <div className="flex items-center justify-between bg-black/10 p-2 rounded-lg border border-white/5">
            <label className="text-sm text-gray-300 pl-2">{label}</label>
            <Input
                className="w-24 text-right bg-transparent border-none focus:ring-0 font-mono text-primary"
                value={value}
                onChange={(e) => onChange(e.target.value)}
            />
        </div>
    )
}

function DollarSignIcon() {
    return <CreditCard className="w-4 h-4" />
}
