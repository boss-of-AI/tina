"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import DishCustomizeDialog from "@/components/menu/DishCustomizeDialog";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Search, ShoppingBag, Users, Flame, Plus } from "lucide-react";
import { getDishes, type Dish } from "@/lib/api/dishes";
import { supabase } from "@/lib/supabaseClient";
import { useCart } from "@/lib/cart/CartContext";

import HappyHourTimer from "@/components/ui/HappyHourTimer";

export default function Home() {
    const [dishes, setDishes] = useState<Dish[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [customizingDish, setCustomizingDish] = useState<Dish | null>(null);
    const [categories, setCategories] = useState<string[]>([]);
    const [selectedCategory, setSelectedCategory] = useState("All");
    const { addItem, toggleCart, items, happyHour } = useCart();

    const handleAddClick = (dish: Dish) => {
        setCustomizingDish(dish);
    };

    const cartCount = items.reduce((acc, item) => acc + item.quantity, 0);

    useEffect(() => {
        async function loadDishes() {
            const data = await getDishes();
            setDishes(data);
            setLoading(false);

            // Extract unique categories from dishes + fetch from DB if needed
            // For now, let's just derive from dishes to ensure we only show what exists
            // Or better, fetch from categories table to show all simplified
            const { data: cats } = await supabase.from('categories').select('name').eq('is_active', true).order('sort_order');
            if (cats) {
                setCategories(["All", ...cats.map(c => c.name)]);
            } else {
                setCategories(["All"]);
            }
        }
        loadDishes();

        const channel = supabase
            .channel('public:dishes')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'dishes' }, (payload) => {
                if (payload.eventType === 'INSERT') {
                    loadDishes();
                } else if (payload.eventType === 'UPDATE') {
                    setDishes(current => current.map(d => d.id === payload.new.id ? { ...d, ...payload.new } : d));
                }
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        }
    }, []);

    // Client-side filtering
    // Client-side filtering
    const filteredDishes = dishes.filter(dish => {
        const matchesSearch = dish.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            dish.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            dish.category?.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesCategory = selectedCategory === "All" || dish.category === selectedCategory;

        return matchesSearch && matchesCategory;
    });

    return (
        <main className="min-h-screen pb-20 relative">
            <div className="fixed inset-0 pointer-events-none -z-10">
                <div className="absolute top-[-10%] right-[-5%] w-[400px] h-[400px] bg-primary/5 rounded-full blur-[120px]" />
                <div className="absolute top-[20%] left-[-10%] w-[600px] h-[600px] bg-blue-500/5 rounded-full blur-[120px]" />
            </div>

            <header className="sticky top-0 z-50 glass border-b border-border/40 transition-all duration-300">
                {happyHour && (
                    <div className="bg-yellow-500/10 border-b border-yellow-500/10 py-1 flex items-center justify-center gap-3 backdrop-blur-md">
                        <span className="text-sm font-semibold text-yellow-500">{happyHour.message}</span>
                        <HappyHourTimer endTime={happyHour.end_time} />
                    </div>
                )}
                <div className="container mx-auto px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <span className="text-xl font-bold bg-gradient-to-r from-primary to-green-400 bg-clip-text text-transparent">
                            FoodieSocial
                        </span>
                    </div>
                    <div className="flex items-center gap-3">
                        <Button asChild variant="ghost" size="icon" className="text-muted-foreground hover:text-primary transition-colors">
                            <a href="/auth">
                                <Users className="w-5 h-5" />
                            </a>
                        </Button>
                        <Button variant="default" size="sm" className="shadow-lg shadow-primary/20 rounded-full px-6 hover:scale-105 transition-transform" onClick={toggleCart}>
                            <ShoppingBag className="w-4 h-4 mr-2" />
                            Cart ({cartCount})
                        </Button>
                        <Button asChild variant="ghost" size="sm" className="hidden md:flex ml-2">
                            <a href="/admin">Admin</a>
                        </Button>
                    </div>
                </div>
            </header>

            <section className="px-4 py-8 container mx-auto text-center md:text-left">
                <h1 className="text-4xl md:text-5xl font-bold mb-3 tracking-tight">
                    What are you <span className="text-primary">craving?</span>
                </h1>
                <p className="text-muted-foreground mb-8 max-w-lg mx-auto md:mx-0 text-lg">
                    Discover curated dishes from the best local kitchens. No restaurants, just great food.
                </p>

                <div className="relative max-w-xl mx-auto md:mx-0">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground h-5 w-5" />
                    <Input
                        placeholder="Search 'Biryani', 'Truffle Pizza'..."
                        className="pl-12 h-14 bg-secondary/50 border-transparent focus:border-primary/50 text-lg rounded-2xl shadow-sm transition-all focus:bg-background/80"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>

                {/* Category Pills */}
                <div className="flex flex-wrap gap-2 mt-6 justify-center md:justify-start">
                    {categories.map(cat => (
                        <button
                            key={cat}
                            onClick={() => setSelectedCategory(cat)}
                            className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${selectedCategory === cat
                                ? 'bg-primary text-black shadow-lg shadow-primary/25 scale-105'
                                : 'bg-secondary/50 text-muted-foreground hover:bg-secondary hover:text-white'
                                }`}
                        >
                            {cat}
                        </button>
                    ))}
                </div>
            </section>

            <section className="px-4 py-4 container mx-auto">
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-semibold flex items-center gap-2">
                        <Flame className="w-5 h-5 text-orange-500 fill-orange-500" /> Trending Now
                    </h2>
                </div>

                {loading ? (
                    <div className="flex items-center justify-center py-20">
                        <div className="animate-bounce text-muted-foreground">Loading aesthetics...</div>
                    </div>
                ) : filteredDishes.length === 0 ? (
                    <div className="text-center py-20 bg-zinc-900/30 rounded-3xl border border-white/5 mx-auto max-w-md">
                        <p className="text-muted-foreground mb-4">No dishes found matching "{searchTerm}".</p>
                        <Button variant="outline" onClick={() => { setSearchTerm(""); setSelectedCategory("All"); }}>Clear Search</Button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {filteredDishes.map((dish) => {
                            return (
                                <Card
                                    key={dish.id}
                                    className={`overflow-hidden border-border/40 bg-card/30 hover:bg-card/50 transition-all duration-500 group border hover:border-primary/20`}
                                >
                                    {/* Fixed aspect ratio for aesthetics */}
                                    <div className="relative aspect-video w-full overflow-hidden">
                                        <img
                                            src={dish.image_url || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c"}
                                            alt={dish.name}
                                            className={`object-cover h-full w-full group-hover:scale-105 transition-transform duration-700 ease-out ${dish.is_out_of_stock ? `img-${dish.stock_visual_style || 'grayscale'}` : ''
                                                }`}
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-80" />

                                        {dish.is_out_of_stock && (
                                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                                                <span className="bg-red-500/90 text-white px-4 py-2 rounded-full text-sm font-bold shadow-xl tracking-wide uppercase">
                                                    Sold Out
                                                </span>
                                            </div>
                                        )}

                                        <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-md px-3 py-1 rounded-full text-xs font-medium border border-white/10 text-white/90">
                                            {dish.category || 'Special'}
                                        </div>

                                        <div className="absolute bottom-4 left-4 right-4 text-white z-0">
                                            <div className="flex items-end justify-between">
                                                <div>
                                                    <span className="text-2xl font-bold drop-shadow-lg">₹{dish.price}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <CardContent className="p-4">
                                        <h3 className="font-bold text-lg leading-tight mb-2 group-hover:text-primary transition-colors line-clamp-1">{dish.name}</h3>
                                        <p className="text-sm text-muted-foreground line-clamp-2 h-[40px]">{dish.description || 'A delicious delight waiting for you.'}</p>
                                        <div className="mt-4 flex items-center justify-between">
                                            <span className="text-lg font-bold text-white">₹{dish.price}</span>
                                            {dish.is_out_of_stock ? (
                                                <Badge variant="destructive">Sold Out</Badge>
                                            ) : (
                                                <Button
                                                    size="sm"
                                                    className="bg-white text-black hover:bg-gray-200"
                                                    onClick={() => handleAddClick(dish)}
                                                >
                                                    <Plus className="w-4 h-4 mr-2" /> Add
                                                </Button>
                                            )}
                                        </div>
                                    </CardContent>
                                </Card>
                            )
                        })}
                    </div>
                )}
            </section>

            <DishCustomizeDialog
                dish={customizingDish}
                open={!!customizingDish}
                onClose={() => setCustomizingDish(null)}
            />
        </main>
    );
}
