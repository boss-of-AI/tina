"use client";

import { useCart } from "@/lib/cart/CartContext";
import { supabase } from "@/lib/supabaseClient";
import { Button } from "@/components/ui/button";
import { Minus, Plus, ShoppingBag, Trash2, X, MapPin, Loader2, Check } from "lucide-react";
import OrderTracker from "@/components/order/OrderTracker";
import { useEffect, useState } from "react";

export default function CartSheet() {
    const { items, isOpen, toggleCart, updateQuantity, removeItem, clearCart, deliveryFee, happyHour } = useCart();
    const [mounted, setMounted] = useState(false);
    const [view, setView] = useState<'cart' | 'checkout' | 'success'>('cart');
    const [loading, setLoading] = useState(false);
    const [lastOrderId, setLastOrderId] = useState("");

    // Form State
    const [name, setName] = useState("");
    const [address, setAddress] = useState("");
    const [phone, setPhone] = useState("");
    const [fetchingLocation, setFetchingLocation] = useState(false);

    useEffect(() => setMounted(true), []);

    // Reset view when cart opens/closes and fetch user info
    useEffect(() => {
        if (!isOpen) {
            const timer = setTimeout(() => setView('cart'), 300);
            return () => clearTimeout(timer);
        } else {
            // Pre-fill user data if logged in
            const fetchUser = async () => {
                const { data: { user } } = await supabase.auth.getUser();
                if (user) {
                    if (user.user_metadata?.full_name) setName(user.user_metadata.full_name);
                }
            };
            fetchUser();
        }
    }, [isOpen]);

    const handleUseLocation = () => {
        setFetchingLocation(true);
        if (!navigator.geolocation) {
            alert("Geolocation is not supported by your browser.");
            setFetchingLocation(false);
            return;
        }

        navigator.geolocation.getCurrentPosition(async (position) => {
            try {
                const { latitude, longitude } = position.coords;
                // Use OpenStreetMap Nominatim for Reverse Geocoding
                const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
                const data = await response.json();

                if (data.display_name) {
                    setAddress(data.display_name);
                } else {
                    alert("Unable to retrieve address from location.");
                }
            } catch (error) {
                console.error("Geocoding error:", error);
                alert("Failed to fetch address details.");
            } finally {
                setFetchingLocation(false);
            }
        }, (error) => {
            console.error("Geolocation error:", error);
            alert("Unable to retrieve your location. Please check permissions.");
            setFetchingLocation(false);
        });
    };

    const cartTotal = items.reduce((total, item) => {
        const addonsCost = item.selectedAddons?.reduce((sum, addon) => sum + (addon.price * addon.quantity), 0) || 0;
        return total + (item.dish.price + addonsCost) * item.quantity;
    }, 0);
    const finalTotal = cartTotal + deliveryFee;

    const handleCheckout = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            // Check Automation Settings
            let initialStatus = 'admin_review';

            const { data: configs } = await supabase
                .from('app_config')
                .select('key, value')
                .in('key', ['auto_forward_orders', 'auto_vendor_accept']);

            const autoForward = configs?.find(c => c.key === 'auto_forward_orders')?.value === 'true';
            const autoVendorAccept = configs?.find(c => c.key === 'auto_vendor_accept')?.value === 'true';

            if (autoForward) {
                // If vendor auto-accepts, jump straight to 'preparing' to show progress immediately
                // Or 'accepted' if that's the desired semantic step. User asked for "Order Accepted & Being Prepared".
                // Usually 'preparing' implies it's been accepted and is now in kitchen.
                initialStatus = autoVendorAccept ? 'preparing' : 'waiting_for_vendor';
            }

            // Get User
            const { data: { user } } = await supabase.auth.getUser();

            const { data, error } = await supabase.from('orders').insert({
                customer_name: name,
                contact_phone: phone,
                delivery_address: address,
                total_amount: finalTotal,
                status: initialStatus,
                user_id: user?.id || null,
                items: items.map(i => ({
                    id: i.dish.id,
                    name: i.dish.name,
                    price: i.dish.price,
                    quantity: i.quantity,
                    addons: i.selectedAddons || []
                }))
            })
                .select()
                .single();

            if (error) throw error;

            // Success
            if (data) {
                setLastOrderId(data.id);
                localStorage.setItem('active_order_id', data.id);
                setView('success');
                clearCart();
            }
        } catch (err: any) {
            alert("Order failed: " + err.message);
        } finally {
            setLoading(false);
        }
    };

    // Check for active order persistence on mount
    useEffect(() => {
        if (!mounted) return;
        const savedOrderId = localStorage.getItem('active_order_id');
        if (savedOrderId) {
            setLastOrderId(savedOrderId);
            // Optionally auto-open order tracker if needed, but user just said "don't clear", so keep it available.
            // setView('success'); 
        }
    }, [mounted]);

    if (!mounted) return null;

    return (
        <>
            {/* Backdrop */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[90]"
                    onClick={toggleCart}
                />
            )}

            {/* Slide Over Panel */}
            <div className={`fixed top-0 right-0 h-full w-full max-w-md bg-[#0a0a0f] border-l border-white/10 shadow-2xl z-[100] transform transition-transform duration-300 ease-out ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}>
                <div className="flex flex-col h-full bg-glass">
                    {/* Header */}
                    <div className="p-5 border-b border-white/5 flex items-center justify-between bg-black/20">
                        <h2 className="text-xl font-bold flex items-center gap-2">
                            {view === 'cart' && <><ShoppingBag className="w-5 h-5 text-primary" /> Your Order</>}
                            {view === 'checkout' && "Checkout"}
                            {view === 'success' && "Order Tracking"}
                        </h2>
                        <Button variant="ghost" size="icon" onClick={toggleCart}>
                            <X className="w-5 h-5" />
                        </Button>
                    </div>

                    {/* Content */}
                    <div className="flex-1 overflow-y-auto p-5">
                        {view === 'cart' && (
                            items.length === 0 ? (
                                <div className="flex flex-col items-center justify-center h-[50%] text-center text-muted-foreground">
                                    <ShoppingBag className="w-16 h-16 mb-4 opacity-20" />
                                    <p>Your cart is empty.</p>
                                    <Button variant="link" onClick={toggleCart} className="mt-2 text-primary">Browse Menu</Button>

                                    {/* Show Tracking if Active Order exists even if cart empty */}
                                    {lastOrderId && (
                                        <div className="mt-8 w-full border-t border-white/10 pt-8">
                                            <p className="text-sm font-semibold mb-4 text-center">Current Live Order</p>
                                            <div className="bg-white/5 p-4 rounded-xl border border-white/5">
                                                <OrderTracker orderId={lastOrderId} />
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {/* Active Order Banner */}
                                    {lastOrderId && (
                                        <div className="mb-6 bg-primary/5 border border-primary/20 p-4 rounded-xl">
                                            <div className="flex justify-between items-center mb-2">
                                                <h3 className="text-sm font-bold text-primary">Live Order Tracking</h3>
                                                <Button size="sm" variant="ghost" className="h-6 text-xs" onClick={() => setView('success')}>Expand</Button>
                                            </div>
                                            {/* Mini status indicator could go here, but for now just a link */}
                                        </div>
                                    )}

                                    {items.map(({ id, dish, quantity, selectedAddons }) => {
                                        const addonsCost = selectedAddons?.reduce((s, a) => s + (a.price * a.quantity), 0) || 0;
                                        return (
                                            <div key={id} className="flex gap-4 p-3 bg-white/5 rounded-xl border border-white/5 animate-in fade-in slide-in-from-right-4">
                                                <div className="h-20 w-20 rounded-lg overflow-hidden shrink-0">
                                                    <img src={dish.image_url || "/placeholder-dish.jpg"} alt={dish.name} className="h-full w-full object-cover" />
                                                </div>
                                                <div className="flex-1 flex flex-col justify-between">
                                                    <div className="flex justify-between items-start">
                                                        <div>
                                                            <h3 className="font-semibold line-clamp-1">{dish.name}</h3>
                                                            <div className="text-xs text-muted-foreground mt-1">
                                                                <span className="opacity-80">Base: ₹{dish.price}</span>
                                                                {selectedAddons && selectedAddons.length > 0 && (
                                                                    <>
                                                                        <span className="mx-1">+</span>
                                                                        <span>Add-ons: ₹{addonsCost}</span>
                                                                        <div className="mt-0.5 text-[10px] opacity-60">
                                                                            {selectedAddons.map(a => `${a.name} (x${a.quantity})`).join(", ")}
                                                                        </div>
                                                                    </>
                                                                )}
                                                            </div>
                                                        </div>
                                                        <button onClick={() => removeItem(id)} className="text-muted-foreground hover:text-red-400">
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </div>

                                                    <div className="flex justify-between items-end mt-2">
                                                        <p className="text-sm text-primary font-bold">
                                                            ₹{(dish.price + addonsCost) * quantity}
                                                        </p>

                                                        <div className="flex items-center gap-3 bg-black/40 px-2 py-1 rounded-lg border border-white/5">
                                                            <button onClick={() => updateQuantity(id, -1)} className="hover:text-white text-muted-foreground transition-colors">
                                                                <Minus className="w-3 h-3" />
                                                            </button>
                                                            <span className="text-sm font-medium w-4 text-center">{quantity}</span>
                                                            <button onClick={() => updateQuantity(id, 1)} className="hover:text-white text-muted-foreground transition-colors">
                                                                <Plus className="w-3 h-3" />
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            )
                        )}

                        {view === 'checkout' && (
                            <form id="checkout-form" onSubmit={handleCheckout} className="space-y-4 animate-in fade-in slide-in-from-right-8">
                                <div className="space-y-2">
                                    <label className="text-sm text-muted-foreground">Full Name</label>
                                    <input
                                        required
                                        className="w-full bg-black/20 border border-white/10 rounded-lg p-3 text-sm focus:ring-1 focus:ring-primary outline-none"
                                        placeholder="John Doe"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <div className="flex justify-between items-center">
                                        <label className="text-sm text-muted-foreground">Delivery Address</label>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            className="h-auto p-0 text-xs text-primary hover:text-primary/80 hover:bg-transparent"
                                            onClick={handleUseLocation}
                                            disabled={fetchingLocation}
                                        >
                                            {fetchingLocation ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <MapPin className="w-3 h-3 mr-1" />}
                                            {fetchingLocation ? "Locating..." : "Use Current Location"}
                                        </Button>
                                    </div>
                                    <textarea
                                        required
                                        className="w-full bg-black/20 border border-white/10 rounded-lg p-3 text-sm focus:ring-1 focus:ring-primary outline-none min-h-[100px]"
                                        placeholder="123 Foodie Street, Flavor Town..."
                                        value={address}
                                        onChange={(e) => setAddress(e.target.value)}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm text-muted-foreground">Phone Number</label>
                                    <input
                                        required
                                        type="tel"
                                        className="w-full bg-black/20 border border-white/10 rounded-lg p-3 text-sm focus:ring-1 focus:ring-primary outline-none"
                                        placeholder="+91 98765 43210"
                                        value={phone}
                                        onChange={(e) => setPhone(e.target.value)}
                                    />
                                </div>
                                <div className="p-4 bg-primary/10 border border-primary/20 rounded-xl space-y-2">
                                    <h3 className="font-semibold text-primary">Order Summary</h3>
                                    <div className="flex justify-between text-sm">
                                        <span>Items ({items.reduce((c, i) => c + i.quantity, 0)})</span>
                                        <span>₹{cartTotal}</span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span>Delivery</span>
                                        <span>₹{deliveryFee}</span>
                                    </div>
                                    <div className="border-t border-primary/20 pt-2 flex justify-between font-bold">
                                        <span>Total</span>
                                        <span>₹{finalTotal}</span>
                                    </div>
                                </div>
                            </form>
                        )}

                        {view === 'success' && (
                            <div className="flex flex-col pt-4 animate-in zoom-in-95 duration-300">
                                <div className="text-center mb-8">
                                    <div className="w-16 h-16 bg-green-500/20 text-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <Check className="w-8 h-8" />
                                    </div>
                                    <h3 className="text-xl font-bold">Order Confirmed!</h3>
                                    <p className="text-muted-foreground text-sm">Track your delicious food below.</p>
                                </div>

                                <div className="bg-white/5 border border-white/5 rounded-2xl p-6">
                                    <OrderTracker orderId={lastOrderId} />
                                </div>

                                <Button onClick={toggleCart} className="w-full mt-8" variant="outline">Close</Button>
                            </div>
                        )}
                    </div>

                    {/* Footer Actions */}
                    {view !== 'success' && items.length > 0 && (
                        <div className="p-6 border-t border-white/10 bg-black/40 space-y-3">
                            {view === 'cart' ? (
                                <>
                                    <div className="space-y-2 text-sm">
                                        <div className="flex justify-between text-muted-foreground">
                                            <span>Subtotal</span>
                                            <span>₹{cartTotal}</span>
                                        </div>
                                        <div className="flex justify-between text-muted-foreground">
                                            <span>Delivery Fee</span>
                                            <span>₹{deliveryFee}</span>
                                        </div>
                                        <div className="pt-2 border-t border-white/5 flex justify-between text-lg font-bold text-white">
                                            <span>Total (Incl. taxes)</span>
                                            <span className="text-primary">₹{finalTotal}</span>
                                        </div>
                                    </div>
                                    <Button className="w-full h-12 text-base font-bold shadow-lg shadow-primary/20 rounded-xl" onClick={() => setView('checkout')}>
                                        Proceed to Checkout
                                    </Button>
                                </>
                            ) : (
                                <div className="flex gap-3">
                                    <Button variant="outline" className="flex-1" onClick={() => setView('cart')} disabled={loading}>
                                        Back
                                    </Button>
                                    <Button type="submit" form="checkout-form" className="flex-[2] font-bold shadow-lg shadow-primary/20" disabled={loading}>
                                        {loading ? "Placing Order..." : `Pay ₹${finalTotal}`}
                                    </Button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}
