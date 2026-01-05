"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, Package, Truck, CheckCircle, XCircle, MapPin, Phone, User, Clock, ChefHat, Store } from "lucide-react";

type OrderItem = {
    id: string;
    name: string;
    price: number;
    quantity: number;
};

type Order = {
    id: string;
    created_at: string;
    customer_name: string;
    contact_phone: string;
    delivery_address: string;
    total_amount: number;
    status: string;
    items: OrderItem[];
};

export default function OrderList() {
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState<string | null>(null);

    const fetchOrders = async () => {
        const { data, error } = await supabase
            .from('orders')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Error fetching orders:', error);
        } else {
            setOrders(data || []);
        }
        setLoading(false);
    };

    const [autoVendorAccept, setAutoVendorAccept] = useState(false);

    useEffect(() => {
        fetchOrders();

        const fetchConfig = async () => {
            const { data } = await supabase.from('app_config').select('value').eq('key', 'auto_vendor_accept').single();
            if (data?.value === 'true') setAutoVendorAccept(true);
        };
        fetchConfig();

        // Realtime subscription
        const channel = supabase
            .channel('public:orders_list')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => {
                fetchOrders();
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);

    const updateStatus = async (orderId: string, newStatus: string) => {
        setUpdating(orderId);
        const { error } = await supabase
            .from('orders')
            .update({ status: newStatus })
            .eq('id', orderId);

        if (error) {
            alert("Failed to update status");
        }
        setUpdating(null);
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'pending': return "bg-gray-500/20 text-gray-500 hover:bg-gray-500/30";
            case 'admin_review': return "bg-yellow-500/20 text-yellow-500 hover:bg-yellow-500/30";
            case 'waiting_for_vendor': return "bg-blue-500/20 text-blue-500 hover:bg-blue-500/30";
            case 'accepted': return "bg-teal-500/20 text-teal-500 hover:bg-teal-500/30";
            case 'rejected': return "bg-red-500/20 text-red-500 hover:bg-red-500/30";
            case 'preparing': return "bg-orange-500/20 text-orange-500 hover:bg-orange-500/30";
            case 'out_for_delivery': return "bg-purple-500/20 text-purple-500 hover:bg-purple-500/30";
            case 'reached': return "bg-indigo-500/20 text-indigo-500 hover:bg-indigo-500/30";
            case 'delivered': return "bg-green-500/20 text-green-500 hover:bg-green-500/30";
            default: return "bg-gray-500/20 text-gray-500";
        }
    };

    const formatStatus = (status: string) => {
        return status.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
    };

    if (loading) return <div className="text-center py-10"><Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" /></div>;

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold flex items-center gap-2"><Package className="w-6 h-6 text-primary" /> Recent Orders</h2>

            <div className="grid grid-cols-1 gap-6">
                {orders.length === 0 ? (
                    <div className="text-center text-muted-foreground py-10 bg-white/5 rounded-xl border border-white/5">No orders yet.</div>
                ) : (
                    orders.map((order) => (
                        <Card key={order.id} className="border-white/5 bg-white/5 overflow-hidden">
                            <CardHeader className="bg-black/20 border-b border-white/5 pb-4">
                                <div className="flex justify-between items-start md:items-center flex-col md:flex-row gap-4">
                                    <div className="space-y-1">
                                        <CardTitle className="text-lg flex items-center gap-2">
                                            <span className="text-primary">#{order.id.slice(0, 8)}</span>
                                            <span className="text-muted-foreground text-sm font-normal">
                                                • {new Date(order.created_at).toLocaleString()}
                                            </span>
                                        </CardTitle>
                                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                            <div className="flex items-center gap-1"><User className="w-4 h-4" /> {order.customer_name}</div>
                                            <div className="flex items-center gap-1"><Phone className="w-4 h-4" /> {order.contact_phone}</div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <div className="text-right">
                                            <p className="text-xs text-muted-foreground">Total Amount</p>
                                            <p className="text-xl font-bold text-primary">₹{order.total_amount}</p>
                                        </div>
                                        <Badge variant="outline" className={`${getStatusColor(order.status)} border-0 px-3 py-1 text-sm capitalize`}>
                                            {formatStatus(order.status)}
                                        </Badge>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent className="p-6">
                                <div className="space-y-4">
                                    {/* Items */}
                                    <div className="space-y-2">
                                        <p className="text-sm font-medium text-muted-foreground mb-2">Order Items</p>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                            {order.items.map((item, idx) => (
                                                <div key={idx} className="flex justify-between items-center bg-black/20 p-3 rounded-lg border border-white/5">
                                                    <span className="font-medium">{item.name}</span>
                                                    <div className="flex items-center gap-3">
                                                        <Badge variant="secondary" className="bg-white/10">x{item.quantity}</Badge>
                                                        <span className="text-sm font-mono">₹{item.price * item.quantity}</span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Address */}
                                    <div className="flex items-start gap-2 bg-primary/5 p-3 rounded-lg border border-primary/10 text-sm">
                                        <MapPin className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                                        <p className="text-muted-foreground">{order.delivery_address}</p>
                                    </div>
                                </div>
                            </CardContent>
                            <CardFooter className="bg-black/40 border-t border-white/5 p-4 flex flex-wrap gap-2 justify-end">
                                {updating === order.id ? (
                                    <Button disabled variant="ghost"><Loader2 className="w-4 h-4 animate-spin mr-2" /> Updating...</Button>
                                ) : (
                                    <>
                                        <>
                                            {/* 1. Admin Review */}
                                            {(order.status === 'pending' || order.status === 'admin_review') && (
                                                <>
                                                    <Button variant="destructive" size="sm" onClick={() => updateStatus(order.id, 'rejected')}>
                                                        <XCircle className="w-4 h-4 mr-2" /> Reject
                                                    </Button>
                                                    <Button className="bg-blue-600 hover:bg-blue-700 text-white" size="sm" onClick={() => updateStatus(order.id, autoVendorAccept ? 'accepted' : 'waiting_for_vendor')}>
                                                        <Truck className="w-4 h-4 mr-2" /> Forward to Vendor
                                                    </Button>
                                                </>
                                            )}

                                            {/* 2. Vendor Acceptance */}
                                            {order.status === 'waiting_for_vendor' && (
                                                <Button className="bg-green-600 hover:bg-green-700 text-white" size="sm" onClick={() => updateStatus(order.id, 'accepted')}>
                                                    <Store className="w-4 h-4 mr-2" /> Vendor Accept
                                                </Button>
                                            )}

                                            {/* 3. Preparation */}
                                            {order.status === 'accepted' && (
                                                <Button className="bg-orange-500 hover:bg-orange-600 text-white" size="sm" onClick={() => updateStatus(order.id, 'preparing')}>
                                                    <ChefHat className="w-4 h-4 mr-2" /> Start Preparing
                                                </Button>
                                            )}
                                            {order.status === 'preparing' && (
                                                <Button className="bg-purple-600 hover:bg-purple-700 text-white" size="sm" onClick={() => updateStatus(order.id, 'out_for_delivery')}>
                                                    <Truck className="w-4 h-4 mr-2" /> Out for Delivery
                                                </Button>
                                            )}
                                            {order.status === 'out_for_delivery' && (
                                                <Button className="bg-indigo-600 hover:bg-indigo-700 text-white" size="sm" onClick={() => updateStatus(order.id, 'reached')}>
                                                    <MapPin className="w-4 h-4 mr-2" /> Reached Location
                                                </Button>
                                            )}
                                            {order.status === 'reached' && (
                                                <Button className="bg-green-600 hover:bg-green-700 text-white" size="sm" onClick={() => updateStatus(order.id, 'delivered')}>
                                                    <CheckCircle className="w-4 h-4 mr-2" /> Mark Delivered
                                                </Button>
                                            )}

                                            {/* Final States */}
                                            {order.status === 'delivered' && (
                                                <span className="flex items-center text-green-500 font-medium text-sm"><CheckCircle className="w-4 h-4 mr-1" /> Completed</span>
                                            )}
                                            {order.status === 'rejected' && (
                                                <span className="flex items-center text-red-500 font-medium text-sm"><XCircle className="w-4 h-4 mr-1" /> Rejected</span>
                                            )}
                                        </>
                                    </>
                                )}
                            </CardFooter>
                        </Card>
                    ))
                )}
            </div>
        </div>
    );
}
