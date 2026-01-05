"use client"

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

export default function HappyHourTimer({ endTime }: { endTime: string }) {
    const [timeLeft, setTimeLeft] = useState("");

    useEffect(() => {
        const calculateTimeLeft = () => {
            const now = new Date();
            const [hours, minutes] = endTime.split(':').map(Number);
            const target = new Date();
            target.setHours(hours, minutes, 0, 0);

            if (target < now) {
                // If end time is earlier than now (e.g. 2 AM next day), add a day?
                // For simplified "Daily Happy Hour", if we are active, we assume target is today.
                // If Active Logic says we are active, then target must be in future.
                // Unless we crossed midnight.
                // Let's rely on diff.
                if (target.getTime() - now.getTime() < 0) {
                    // Logic check failed or expired just now
                    return "Ended";
                }
            }

            const diff = target.getTime() - now.getTime();
            const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
            const m = Math.floor((diff / (1000 * 60)) % 60);
            const s = Math.floor((diff / 1000) % 60);

            return `${h}h ${m}m ${s}s`;
        };

        const timer = setInterval(() => {
            setTimeLeft(calculateTimeLeft());
        }, 1000);

        setTimeLeft(calculateTimeLeft());

        return () => clearInterval(timer);
    }, [endTime]);

    return (
        <div className="flex items-center gap-2 bg-yellow-500/20 text-yellow-400 px-3 py-1 rounded-full border border-yellow-500/50 animate-pulse font-mono text-sm font-bold shadow-[0_0_10px_rgba(234,179,8,0.3)]">
            <Clock className="w-4 h-4" />
            <span>Ending in: {timeLeft}</span>
        </div>
    );
}
