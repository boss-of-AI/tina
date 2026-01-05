"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign, Activity, Package } from "lucide-react";

export default function StatsCards() {
    const [stats, setStats] = useState({ activeOrders: 0, totalRevenue: 0 });

    useEffect(() => {
        const fetchStats = async () => {
            // Count active orders (pending)
            const { count: activeCount } = await supabase
                .from('orders')
                .select('*', { count: 'exact', head: true })
                .eq('status', 'pending');

            // Calculate Total Revenue
            // Supabase doesn't have a simple 'sum' without Edge Function or RPC, so we fetch all and sum client side for this demo.
            // In production, use an RPC function: CREATE FUNCTION get_revenue() RETURNS numeric ...
            const { data: revenueData } = await supabase
                .from('orders')
                .select('total_amount');

            const total = revenueData?.reduce((acc, curr) => acc + (curr.total_amount || 0), 0) || 0;

            setStats({
                activeOrders: activeCount || 0,
                totalRevenue: total
            });
        };

        fetchStats();

        // Subscribe to changes
        const channel = supabase
            .channel('public:orders')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => {
                fetchStats();
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);

    return (
        <Card className="border-white/5 bg-white/5">
            <CardHeader><CardTitle className="flex items-center gap-2"><Activity className="w-5 h-5 text-primary" /> Live Stats</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-2 gap-4">
                <div className="bg-black/30 p-4 rounded-lg border border-white/5">
                    <span className="text-xs text-muted-foreground flex items-center gap-1"><Package className="w-3 h-3" /> Active Orders</span>
                    <p className="text-2xl font-bold text-white">{stats.activeOrders}</p>
                </div>
                <div className="bg-black/30 p-4 rounded-lg border border-white/5">
                    <span className="text-xs text-muted-foreground flex items-center gap-1"><DollarSign className="w-3 h-3" /> Total Revenue</span>
                    <p className="text-2xl font-bold text-primary">₹{stats.totalRevenue.toLocaleString()}</p>
                </div>
            </CardContent>
        </Card>
    );
}
