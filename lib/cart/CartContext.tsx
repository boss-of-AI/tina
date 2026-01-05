"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { Dish } from "@/lib/api/dishes";
import { supabase } from "@/lib/supabaseClient";

type CartItem = {
    id: string
    dish: Dish
    quantity: number
    selectedAddons?: { name: string; price: number; quantity: number }[]
}

type CartContextType = {
    items: CartItem[]
    isOpen: boolean
    addItem: (dish: Dish, quantity?: number, addons?: { name: string; price: number; quantity: number }[]) => void
    removeItem: (id: string) => void
    updateQuantity: (id: string, delta: number) => void
    clearCart: () => void
    toggleCart: () => void
    deliveryFee: number
    happyHour: { is_active: boolean, message: string, end_time: string } | null
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
    const [items, setItems] = useState<CartItem[]>([]);
    const [isOpen, setIsOpen] = useState(false);

    // Load from LocalStorage
    useEffect(() => {
        const saved = localStorage.getItem("cart");
        if (saved) {
            try {
                setItems(JSON.parse(saved));
            } catch (e) {
                console.error("Failed to parse cart", e);
            }
        }
    }, []);

    // Save to LocalStorage
    useEffect(() => {
        localStorage.setItem("cart", JSON.stringify(items));
    }, [items]);

    const addItem = (dish: Dish, quantity: number = 1, addons: { name: string; price: number; quantity: number }[] = []) => {
        setItems(current => {
            // Find if this exact combo exists (Same Dish ID + Same Add-ons)
            const existingIndex = current.findIndex(item => {
                if (item.dish.id !== dish.id) return false;

                // Compare addons
                const currentAddons = item.selectedAddons || [];
                if (currentAddons.length !== addons.length) return false;

                // Sort and compare strings to ensure content equality (Name + Quantity)
                const s1 = currentAddons.map(a => `${a.name}:${a.quantity}`).sort().join("|");
                const s2 = addons.map(a => `${a.name}:${a.quantity}`).sort().join("|");
                return s1 === s2;
            });

            if (existingIndex > -1) {
                const newItems = [...current];
                newItems[existingIndex].quantity += quantity;
                return newItems;
            }

            return [...current, { id: Math.random().toString(36).substr(2, 9), dish, quantity, selectedAddons: addons }];
        });
        // setIsOpen(true); // Disable auto-open for better UX
    };

    const removeItem = (id: string) => {
        setItems(current => current.filter(item => item.id !== id));
    };

    const updateQuantity = (id: string, delta: number) => {
        setItems(current => {
            return current.map(item => {
                if (item.id === id) {
                    const newQuantity = Math.max(0, item.quantity + delta);
                    return { ...item, quantity: newQuantity };
                }
                return item;
            }).filter(item => item.quantity > 0);
        });
    };

    const clearCart = () => setItems([]);
    const toggleCart = () => setIsOpen(prev => !prev);

    // HAPPY HOUR LOGIC
    const [deliveryFee, setDeliveryFee] = useState(40);
    const [happyHour, setHappyHour] = useState<{ is_active: boolean, message: string, end_time: string } | null>(null);

    useEffect(() => {
        const checkHappyHour = async () => {
            const { data } = await supabase.from('happy_hours').select('*').limit(1).single();
            if (data && data.is_active) {
                const now = new Date();
                const currentMinutes = now.getHours() * 60 + now.getMinutes();

                const [startH, startM] = data.start_time.split(':').map(Number);
                const [endH, endM] = data.end_time.split(':').map(Number);

                const startMinutes = startH * 60 + startM;
                const endMinutes = endH * 60 + endM;

                // Handle midnight crossover if needed (simple version)
                if (currentMinutes >= startMinutes && currentMinutes < endMinutes) {
                    setDeliveryFee(Number(data.delivery_fee_override));
                    setHappyHour(data);
                } else {
                    setDeliveryFee(40);
                    setHappyHour(null);
                }
            } else {
                setDeliveryFee(40);
                setHappyHour(null);
            }
        };

        checkHappyHour();
        const interval = setInterval(checkHappyHour, 60000); // Check every minute
        return () => clearInterval(interval);
    }, []);

    return (
        <CartContext.Provider value={{ items, isOpen, addItem, removeItem, updateQuantity, clearCart, toggleCart, deliveryFee, happyHour }}>
            {children}
        </CartContext.Provider>
    );
}

export const useCart = () => {
    const context = useContext(CartContext);
    if (!context) throw new Error("useCart must be used within a CartProvider");
    return context;
};
