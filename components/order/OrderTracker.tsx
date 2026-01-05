"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { Check, Clock, ChefHat, Truck, MapPin, Package } from "lucide-react";
import { cn } from "@/lib/utils";

type Step = {
    key: string;
    label: string;
    icon: React.ElementType;
    description: string;
};

const STEPS: Step[] = [
    { key: 'placed', label: 'Order Placed', icon: Package, description: 'We have received your order.' },
    { key: 'accepted', label: 'Accepted', icon: Check, description: 'Vendor has accepted your order.' },
    { key: 'preparing', label: 'Preparing', icon: ChefHat, description: 'Your food is being prepared.' },
    { key: 'out_for_delivery', label: 'Out for Delivery', icon: Truck, description: 'Executive is on the way.' },
    { key: 'reached', label: 'Reached', icon: MapPin, description: 'Executive has reached your location.' },
    { key: 'delivered', label: 'Delivered', icon: Check, description: 'Order delivered. Enjoy!' },
];

export default function OrderTracker({ orderId, initialStatus }: { orderId: string, initialStatus?: string }) {
    const [status, setStatus] = useState(initialStatus || 'pending');

    useEffect(() => {
        if (!orderId) return;

        // Fetch initial status
        const fetchStatus = async () => {
            const { data } = await supabase.from('orders').select('status').eq('id', orderId).single();
            if (data) setStatus(data.status);
        };
        fetchStatus();

        // Subscribe to changes
        const channel = supabase
            .channel(`order_tracker_${orderId}`)
            .on('postgres_changes', {
                event: 'UPDATE',
                schema: 'public',
                table: 'orders',
                filter: `id=eq.${orderId}`
            }, (payload) => {
                setStatus(payload.new.status);
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [orderId]);

    // Map DB status to Step Index
    const getStepIndex = (s: string) => {
        if (s === 'pending' || s === 'admin_review' || s === 'waiting_for_vendor') return 0; // Group early stages as "Placed"
        const map: Record<string, number> = {
            'accepted': 1,
            'preparing': 2,
            'out_for_delivery': 3,
            'reached': 4,
            'delivered': 5
        };
        return map[s] ?? 0;
    };

    const currentStepIndex = getStepIndex(status);

    if (status === 'rejected') {
        return (
            <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-center">
                <p className="text-red-500 font-bold">Order Rejected</p>
                <p className="text-sm text-muted-foreground">Please contact support or try again.</p>
            </div>
        );
    }

    return (
        <div className="space-y-6 max-w-sm mx-auto w-full">
            {STEPS.map((step, idx) => {
                const isCompleted = idx <= currentStepIndex;
                const isCurrent = idx === currentStepIndex;

                return (
                    <div key={step.key} className="relative pl-8 last:pb-0">
                        {/* Connecting Line */}
                        {idx !== STEPS.length - 1 && (
                            <div className={cn(
                                "absolute left-[11px] top-8 w-0.5 h-full -mb-2 transition-colors duration-500",
                                isCompleted ? "bg-primary" : "bg-white/10"
                            )} />
                        )}

                        {/* Icon/Dot */}
                        <div className={cn(
                            "absolute left-0 top-1 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all duration-500 z-10",
                            isCompleted ? "bg-primary border-primary text-white" : "border-white/20 bg-[#0a0a0f] text-gray-500",
                            isCurrent && "ring-4 ring-primary/20",
                        )}>
                            <step.icon className="w-3 h-3" />
                        </div>

                        {/* Content */}
                        <div className={cn(
                            "transition-all duration-500",
                            isCompleted ? "text-white" : "text-gray-500"
                        )}>
                            <h4 className="font-semibold text-sm leading-none mb-1">{step.label}</h4>
                            {isCurrent && (
                                <p className="text-xs text-muted-foreground animate-in fade-in slide-in-from-left-2">
                                    {step.description}
                                </p>
                            )}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
