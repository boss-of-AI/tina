
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
    title: "FoodieSocial | Dish-First Delivery",
    description: "Join Foodie Zones, order together, and discover the best dishes near you.",
};

import { CartProvider } from "@/lib/cart/CartContext";
import CartSheet from "@/components/cart/CartSheet";
import CartNotificationHub from "@/components/cart/CartNotificationHub";

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en">
            <body className={inter.className}>
                <CartProvider>
                    {children}
                    <CartSheet />
                    <CartNotificationHub />
                </CartProvider>
            </body>
        </html>
    );
}
