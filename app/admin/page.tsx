"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Activity, Package, DollarSign, Settings, Store } from "lucide-react";
import AddDishForm from "@/components/admin/AddDishForm";
import DishManager from "@/components/admin/DishManager";
import DeliveryLogicHub from "@/components/admin/DeliveryLogicHub";
import StatsCards from "@/components/admin/StatsCards";
import OrderList from "@/components/admin/OrderList";
import AddonLibraryManager from "@/components/admin/AddonLibraryManager";
import CategoryManager from "@/components/admin/CategoryManager";
import VendorManager from "@/components/admin/VendorManager";

export default function AdminPage() {
    const [filterVendorId, setFilterVendorId] = useState<string | null>(null);
    const [filterCategoryId, setFilterCategoryId] = useState<string | null>(null);

    const handleSelectVendor = (id: string) => {
        console.log("AdminPage: Selected Vendor", id);
        setFilterVendorId(id);
        setFilterCategoryId(null);
    };

    const handleSelectCategory = (id: string) => {
        console.log("AdminPage: Selected Category", id);
        setFilterCategoryId(id);
        setFilterVendorId(null);
    };

    return (
        <div className="min-h-screen p-8 space-y-8 pb-32">
            <header className="mb-10 flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight mb-2">Mission Control</h1>
                    <p className="text-muted-foreground">Manage Global Delivery Logic, Inventory, and Stock Visuals.</p>
                </div>
                <Button variant="outline" onClick={() => document.getElementById('delivery-logic')?.scrollIntoView({ behavior: 'smooth' })}>
                    <Settings className="mr-2 h-4 w-4" /> Global Settings
                </Button>
            </header>

            {/* 1. The Brain: Delivery Logic */}
            <section className="mb-10" id="delivery-logic">
                <DeliveryLogicHub />
            </section>

            {/* 2. Operations: Inventory & Menu */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="space-y-6">
                    <AddDishForm />

                    <Card className="bg-[#0a0a0f] border-white/10">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Package className="w-5 h-5 text-primary" /> Categories
                            </CardTitle>
                            <CardDescription>Manage menu sections (e.g. Starters)</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <CategoryManager onSelectCategory={handleSelectCategory} />
                        </CardContent>
                    </Card>

                    <Card className="bg-[#0a0a0f] border-white/10">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Store className="w-5 h-5 text-blue-400" /> Vendors / Kitchens
                            </CardTitle>
                            <CardDescription>Manage multiple kitchens or brands.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <VendorManager onSelectVendor={handleSelectVendor} />
                        </CardContent>
                    </Card>

                    {/* Quick Stats Placeholder */}
                    <StatsCards />
                    <AddonLibraryManager />
                </div>

                <div className="space-y-6">
                    <DishManager
                        externalFilterVendorId={filterVendorId}
                        externalFilterCategoryId={filterCategoryId}
                        onClearFilters={() => { setFilterVendorId(null); setFilterCategoryId(null); }}
                    />
                </div>
            </div>

            {/* 3. Orders Management */}
            <section className="mt-10">
                <OrderList />
            </section>
        </div>
    );
}
