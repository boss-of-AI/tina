
"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Loader2, Mail, Lock, User, ArrowRight, X } from "lucide-react";
import OrderTracker from "@/components/order/OrderTracker";

export default function AuthPage() {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [fullName, setFullName] = useState("");
    const [loading, setLoading] = useState(false);
    const [isSignUp, setIsSignUp] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isReset, setIsReset] = useState(false);
    const [message, setMessage] = useState<string | null>(null);
    const [user, setUser] = useState<any>(null);

    useEffect(() => {
        const checkUser = async () => {
            const { data: { session } } = await supabase.auth.getSession();
            if (session) {
                setUser(session.user);
            }
        };
        checkUser();
    }, []);

    const handleAuth = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        setMessage(null);

        try {
            if (isReset) {
                const { error } = await supabase.auth.resetPasswordForEmail(email, {
                    redirectTo: `${window.location.origin}/auth/update-password`,
                });
                if (error) throw error;
                setMessage("Check your email for the password reset link.");
            } else if (isSignUp) {
                const { error } = await supabase.auth.signUp({
                    email,
                    password,
                    options: {
                        data: {
                            full_name: fullName,
                        },
                    },
                });
                if (error) throw error;
                alert("Check your email for the confirmation link!");
            } else {
                const { error } = await supabase.auth.signInWithPassword({
                    email,
                    password,
                });
                if (error) throw error;
                router.push("/");
                router.refresh();
            }
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleSignOut = async () => {
        await supabase.auth.signOut();
        setUser(null);
        router.push("/");
    };

    const [orders, setOrders] = useState<any[]>([]);
    const [ordersLoading, setOrdersLoading] = useState(false);

    useEffect(() => {
        const fetchOrders = async () => {
            if (!user) return;
            setOrdersLoading(true);
            const { data, error } = await supabase
                .from('orders')
                .select('*')
                .eq('user_id', user.id)
                .order('created_at', { ascending: false });

            if (data) setOrders(data);
            setOrdersLoading(false);
        };
        fetchOrders();
    }, [user]);

    const [trackingOrder, setTrackingOrder] = useState<any | null>(null);

    if (user) {
        return (
            <div className="min-h-screen py-10 px-4 relative overflow-y-auto">
                <div className="fixed inset-0 bg-background -z-10">
                    <div className="absolute top-[-20%] right-[-10%] w-[500px] h-[500px] bg-primary/10 rounded-full blur-[100px]" />
                </div>

                {/* Tracking Modal */}
                {trackingOrder && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <div className="absolute inset-0 bg-black/80 backdrop-blur-sm animate-in fade-in" onClick={() => setTrackingOrder(null)} />
                        <div className="relative bg-[#0a0a0f] border border-white/10 rounded-2xl p-6 w-full max-w-sm animate-in zoom-in-95">
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="font-bold text-lg">Order Status #{trackingOrder.id.slice(0, 6)}</h3>
                                <Button variant="ghost" size="icon" onClick={() => setTrackingOrder(null)}><X className="w-4 h-4" /></Button>
                            </div>
                            <OrderTracker orderId={trackingOrder.id} initialStatus={trackingOrder.status} />
                        </div>
                    </div>
                )}

                <div className="max-w-4xl mx-auto space-y-8 h-full">
                    {/* Profile Section */}
                    <Card className="border-white/10 glass-card">
                        <CardHeader className="flex flex-row items-center gap-4 space-y-0">
                            <div className="h-16 w-16 bg-primary/20 rounded-full flex items-center justify-center shrink-0">
                                <User className="w-8 h-8 text-primary" />
                            </div>
                            <div className="flex-1">
                                <CardTitle className="text-2xl">Welcome Back!</CardTitle>
                                <CardDescription>{user.email}</CardDescription>
                            </div>
                            <div className="flex gap-2">
                                <Button onClick={() => router.push("/")} variant="secondary">Menu</Button>
                                <Button variant="outline" onClick={handleSignOut} className="text-red-400 hover:text-red-300 hover:bg-red-900/20">Sign Out</Button>
                            </div>
                        </CardHeader>
                    </Card>

                    {/* Orders Section */}
                    <div>
                        {ordersLoading ? (
                            <div className="flex justify-center py-10"><Loader2 className="animate-spin" /></div>
                        ) : (
                            <div className="space-y-8">
                                {/* Live Orders */}
                                {orders.filter(o => !['delivered', 'rejected', 'completed'].includes(o.status)).length > 0 && (
                                    <div>
                                        <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-green-400">
                                            <Loader2 className="w-5 h-5 animate-spin" /> Live Orders
                                        </h2>
                                        <div className="grid gap-4">
                                            {orders.filter(o => !['delivered', 'rejected', 'completed'].includes(o.status)).map((order) => (
                                                <div key={order.id} className="bg-green-500/10 border border-green-500/20 rounded-xl p-4 transition-all hover:bg-green-500/20">
                                                    <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 mb-3 border-b border-white/5 pb-3">
                                                        <div>
                                                            <span className="px-2 py-1 rounded-full text-xs font-bold uppercase bg-green-500 text-black">
                                                                {order.status.replace('_', ' ')}
                                                            </span>
                                                            <span className="text-xs text-muted-foreground ml-3">
                                                                #{order.id.slice(0, 8)}
                                                            </span>
                                                        </div>
                                                        <div className="flex items-center gap-4">
                                                            <div className="text-lg font-bold text-primary">₹{order.total_amount}</div>
                                                            <Button size="sm" variant="default" onClick={() => setTrackingOrder(order)}>Track Live</Button>
                                                        </div>
                                                    </div>
                                                    <div className="space-y-1">
                                                        {order.items?.map((item: any, idx: number) => (
                                                            <div key={idx} className="flex justify-between text-sm">
                                                                <span className="text-gray-300">
                                                                    {item.quantity}x {item.name}
                                                                </span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Past Orders */}
                                <div>
                                    <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                                        <ArrowRight className="w-5 h-5 text-primary" /> Recent Orders
                                    </h2>
                                    {orders.filter(o => ['delivered', 'rejected', 'completed'].includes(o.status)).length === 0 && orders.filter(o => !['delivered', 'rejected', 'completed'].includes(o.status)).length === 0 ? (
                                        <div className="text-center py-12 bg-white/5 rounded-xl border border-white/5">
                                            <p className="text-muted-foreground">No orders yet. Hungry?</p>
                                            <Button variant="link" onClick={() => router.push("/")}>Order Now</Button>
                                        </div>
                                    ) : (
                                        <div className="grid gap-4">
                                            {orders.filter(o => ['delivered', 'rejected', 'completed'].includes(o.status)).map((order) => (
                                                <div key={order.id} className="bg-black/40 border border-white/10 rounded-xl p-4 transition-all hover:bg-black/60 opacity-80 hover:opacity-100">
                                                    <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 mb-3 border-b border-white/5 pb-3">
                                                        <div>
                                                            <span className={`px-2 py-1 rounded-full text-xs font-bold uppercase ${order.status === 'completed' || order.status === 'delivered' ? 'bg-green-500/20 text-green-400' :
                                                                    'bg-gray-500/20 text-gray-400'
                                                                }`}>
                                                                {order.status.replace('_', ' ')}
                                                            </span>
                                                            <span className="text-xs text-muted-foreground ml-3">
                                                                {new Date(order.created_at).toLocaleDateString()}
                                                            </span>
                                                        </div>
                                                        <div className="text-lg font-bold text-primary">₹{order.total_amount}</div>
                                                    </div>

                                                    <div className="space-y-1">
                                                        {order.items?.map((item: any, idx: number) => (
                                                            <div key={idx} className="flex justify-between text-sm">
                                                                <span className="text-gray-300">
                                                                    {item.quantity}x {item.name}
                                                                    {item.addons && item.addons.length > 0 && (
                                                                        <span className="text-muted-foreground text-xs ml-1">
                                                                            ({item.addons.map((a: any) => `${a.name}(x${a.quantity})`).join(', ')})
                                                                        </span>
                                                                    )}
                                                                </span>
                                                                <span className="text-gray-500">₹{item.price * item.quantity}</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen p-4 relative overflow-y-auto flex items-center justify-center">
            {/* Background Ambience */}
            <div className="absolute inset-0 bg-background">
                <div className="absolute top-[-20%] right-[-10%] w-[500px] h-[500px] bg-primary/10 rounded-full blur-[100px]" />
                <div className="absolute bottom-[-20%] left-[-10%] w-[500px] h-[500px] bg-blue-500/10 rounded-full blur-[100px]" />
            </div>

            <Card className="w-full max-w-md border-white/10 glass-card relative z-10">
                <CardHeader className="text-center space-y-2">
                    <CardTitle className="text-3xl font-bold bg-gradient-to-r from-primary to-green-400 bg-clip-text text-transparent">
                        FoodieSocial
                    </CardTitle>
                    <CardDescription className="text-base">
                        {isReset ? "Reset Your Password" : (isSignUp ? "Join the Dish-First Revolution" : "Welcome Back, Foodie")}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleAuth} className="space-y-4">
                        {isSignUp && !isReset && (
                            <div className="space-y-2">
                                <div className="relative">
                                    <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        placeholder="Full Name"
                                        className="pl-10 bg-black/20 border-white/10"
                                        value={fullName}
                                        onChange={(e) => setFullName(e.target.value)}
                                        required
                                    />
                                </div>
                            </div>
                        )}
                        <div className="space-y-2">
                            <div className="relative">
                                <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                <Input
                                    type="email"
                                    placeholder="name@example.com"
                                    className="pl-10 bg-black/20 border-white/10"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </div>
                        </div>
                        {!isReset && (
                            <div className="space-y-2">
                                <div className="relative">
                                    <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        type="password"
                                        placeholder="••••••••"
                                        className="pl-10 bg-black/20 border-white/10"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        required
                                    />
                                </div>
                                <div className="flex justify-end">
                                    <Button type="button" variant="link" size="sm" className="px-0 text-xs text-muted-foreground hover:text-primary" onClick={() => setIsReset(true)}>
                                        Forgot password?
                                    </Button>
                                </div>
                            </div>
                        )}

                        {error && (
                            <div className="p-3 rounded-md bg-red-500/10 border border-red-500/20 text-red-400 text-sm text-center">
                                {error}
                            </div>
                        )}
                        {message && (
                            <div className="p-3 rounded-md bg-green-500/10 border border-green-500/20 text-green-400 text-sm text-center">
                                {message}
                            </div>
                        )}

                        <Button type="submit" className="w-full h-11 text-base shadow-lg shadow-primary/20" disabled={loading}>
                            {loading ? <Loader2 className="animate-spin mr-2" /> : null}
                            {isReset ? "Send Reset Link" : (isSignUp ? "Create Account" : "Sign In")}
                            {!loading && <ArrowRight className="ml-2 h-4 w-4" />}
                        </Button>
                    </form>
                </CardContent>
                <CardFooter className="flex flex-col gap-2">
                    {isReset ? (
                        <Button
                            variant="link"
                            className="w-full text-muted-foreground hover:text-primary transition-colors"
                            onClick={() => setIsReset(false)}
                        >
                            Back to Sign In
                        </Button>
                    ) : (
                        <Button
                            variant="link"
                            className="w-full text-muted-foreground hover:text-primary transition-colors"
                            onClick={() => setIsSignUp(!isSignUp)}
                        >
                            {isSignUp ? "Already have an account? Sign In" : "New here? Create Account"}
                        </Button>
                    )}
                </CardFooter>
            </Card>
        </div>
    );
}
