"use client";

import { useCart } from "@/lib/cart/CartContext";
import { useEffect, useState, useRef } from "react";
import { ShoppingBag, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function CartNotificationHub() {
    const { items, toggleCart } = useCart();
    const [showToast, setShowToast] = useState(false);
    const prevCountRef = useRef(items.length);

    useEffect(() => {
        if (items.length > prevCountRef.current) {
            // Item added
            setShowToast(true);
            const timer = setTimeout(() => setShowToast(false), 3000);
            return () => clearTimeout(timer);
        }
        prevCountRef.current = items.length;
    }, [items.length]);

    if (items.length === 0) return null;

    const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
    const totalPrice = items.reduce((sum, item) => {
        const addonsCost = item.selectedAddons?.reduce((s, a) => s + a.price, 0) || 0;
        return sum + (item.dish.price + addonsCost) * item.quantity;
    }, 0);

    return (
        <>
            {/* Toast Notification */}
            {showToast && (
                <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] animate-in slide-in-from-top-4 fade-in duration-300">
                    <div className="bg-green-500/90 backdrop-blur-md text-white px-6 py-3 rounded-full shadow-2xl shadow-green-500/20 flex items-center gap-2 border border-white/20">
                        <Check className="w-5 h-5 bg-white rounded-full text-green-600 p-0.5" />
                        <span className="font-semibold text-sm">Added to cart</span>
                    </div>
                </div>
            )}

            {/* Floating Action Bar (Mobile/Desktop) */}
            <div className="fixed bottom-0 left-0 w-full p-4 z-[90] pointer-events-none">
                <div className="max-w-md mx-auto pointer-events-auto">
                    <Button
                        onClick={toggleCart}
                        className="w-full h-16 bg-primary hover:bg-primary/90 text-white rounded-2xl shadow-2xl shadow-primary/30 border border-white/10 flex items-center justify-between px-6 animate-in slide-in-from-bottom-10 fade-in duration-500"
                    >
                        <div className="flex flex-col items-start">
                            <span className="text-xs uppercase opacity-80 tracking-wider font-medium">{totalItems} ITEMS</span>
                            <span className="text-xl font-bold">₹{totalPrice}</span>
                        </div>
                        <div className="flex items-center gap-2 font-bold text-lg">
                            Place Order <ShoppingBag className="w-5 h-5" />
                        </div>
                    </Button>
                </div>
            </div>
        </>
    );
}
