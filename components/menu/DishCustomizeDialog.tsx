import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Plus, Minus, ShoppingCart, X } from "lucide-react";
import { Dish } from "@/lib/api/dishes";
import { useCart } from "@/lib/cart/CartContext";
import { supabase } from "@/lib/supabaseClient";

interface DishCustomizeDialogProps {
    dish: Dish | null;
    open: boolean;
    onClose: () => void;
}

export default function DishCustomizeDialog({ dish, open, onClose }: DishCustomizeDialogProps) {
    const { addItem } = useCart();
    const [quantity, setQuantity] = useState(1);
    const [selectedAddons, setSelectedAddons] = useState<{ name: string; price: number; quantity: number }[]>([]);
    const [hidePrices, setHidePrices] = useState(false);

    useEffect(() => {
        if (open) {
            const fetchConfig = async () => {
                const { data } = await supabase.from('app_config').select('value').eq('key', 'hide_addon_prices_in_dialog').single();
                if (data?.value === 'true') setHidePrices(true);
            };
            fetchConfig();
        }
    }, [open]);

    if (!dish || !open) return null;

    const handleQuantityChange = (delta: number) => {
        setQuantity(prev => Math.max(1, prev + delta));
    };

    const updateAddonQuantity = (addon: { name: string; price: number }, delta: number) => {
        setSelectedAddons(prev => {
            const existing = prev.find(a => a.name === addon.name);
            if (!existing) {
                if (delta > 0) return [...prev, { ...addon, quantity: 1 }];
                return prev;
            }

            const newQty = existing.quantity + delta;
            if (newQty <= 0) return prev.filter(a => a.name !== addon.name);

            return prev.map(a => a.name === addon.name ? { ...a, quantity: newQty } : a);
        });
    };

    const getAddonQty = (name: string) => selectedAddons.find(a => a.name === name)?.quantity || 0;

    const handleAddToCart = () => {
        addItem(dish, quantity, selectedAddons);
        onClose();
        setQuantity(1);
        setSelectedAddons([]);
    };

    const addonsTotal = selectedAddons.reduce((sum, a) => sum + (a.price * a.quantity), 0);
    const totalPrice = (dish.price + addonsTotal) * quantity;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/80 backdrop-blur-sm animate-in fade-in"
                onClick={onClose}
            />

            {/* Modal Content */}
            <div className="relative bg-[#0a0a0f] border border-white/10 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
                {/* Header */}
                <div className="p-6 pb-4 border-b border-white/5 flex justify-between items-start">
                    <div>
                        <h2 className="text-xl font-bold text-white">{dish.name}</h2>
                        <p className="text-gray-400 text-sm mt-1">Customize your order</p>
                    </div>
                    <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-6 space-y-6">
                    {/* Quantity Selector */}
                    <div className="flex items-center justify-between bg-white/5 p-4 rounded-xl border border-white/5">
                        <label className="text-base font-medium text-gray-200">Dish Quantity</label>
                        <div className="flex items-center gap-4">
                            <Button
                                variant="outline"
                                size="icon"
                                onClick={() => handleQuantityChange(-1)}
                                className="h-9 w-9 bg-black/40 border-white/20 hover:bg-white/10"
                                disabled={quantity <= 1}
                            >
                                <Minus className="h-4 w-4" />
                            </Button>
                            <span className="text-lg font-bold w-6 text-center">{quantity}</span>
                            <Button
                                variant="outline"
                                size="icon"
                                onClick={() => handleQuantityChange(1)}
                                className="h-9 w-9 bg-black/40 border-white/20 hover:bg-white/10"
                            >
                                <Plus className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>

                    {/* Add-ons List */}
                    {dish.addons && dish.addons.length > 0 && (
                        <div className="space-y-3">
                            <label className="text-base font-medium text-gray-200 block">Add-ons</label>
                            <div className="space-y-2">
                                {dish.addons.map((addon, idx) => {
                                    const qty = getAddonQty(addon.name);
                                    const isSelected = qty > 0;

                                    return (
                                        <div
                                            key={idx}
                                            className={`flex items-center justify-between p-3 rounded-xl border transition-all ${isSelected
                                                ? 'bg-primary/10 border-primary/30'
                                                : 'bg-white/5 border-white/5'
                                                }`}
                                        >
                                            <div className="flex flex-col">
                                                <span className="text-sm font-medium text-gray-200">
                                                    {addon.name}
                                                </span>
                                                {!hidePrices && (
                                                    <span className="text-xs text-gray-400 font-mono">₹{addon.price} e.a.</span>
                                                )}
                                            </div>

                                            {/* Addon Qty Counter */}
                                            <div className="flex items-center gap-3">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => updateAddonQuantity(addon, -1)}
                                                    className={`h-7 w-7 ${isSelected ? 'text-white' : 'text-muted-foreground'}`}
                                                    disabled={qty === 0}
                                                >
                                                    <Minus className="h-3 w-3" />
                                                </Button>
                                                <span className={`text-sm font-bold w-4 text-center ${isSelected ? 'text-primary' : 'text-gray-500'}`}>
                                                    {qty}
                                                </span>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => updateAddonQuantity(addon, 1)}
                                                    className="h-7 w-7 hover:bg-white/10"
                                                >
                                                    <Plus className="h-3 w-3" />
                                                </Button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-6 pt-2">
                    <Button
                        onClick={handleAddToCart}
                        className="w-full bg-primary hover:bg-primary/90 text-white h-14 text-lg font-bold shadow-lg shadow-primary/20 rounded-xl"
                    >
                        <ShoppingCart className="mr-2 h-5 w-5" />
                        Add for ₹{totalPrice}
                    </Button>
                </div>
            </div>
        </div>
    );
}
