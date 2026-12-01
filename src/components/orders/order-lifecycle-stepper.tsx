"use client";

import { OrderStatus } from "@prisma/client";
import {
  Clock,
  Package,
  PackageCheck,
  Truck,
  CheckCircle2,
  RotateCcw,
  XCircle,
} from "lucide-react";

const STAGES: { status: OrderStatus; label: string; icon: React.ElementType }[] = [
  { status: "PENDING_PAYMENT", label: "Pending", icon: Clock },
  { status: "CONFIRMED", label: "Confirmed", icon: Package },
  { status: "PACKED", label: "Packed", icon: PackageCheck },
  { status: "DISPATCHED", label: "Dispatched", icon: Truck },
  { status: "DELIVERED", label: "Delivered", icon: CheckCircle2 },
];

interface OrderLifecycleStepperProps {
  orderId: string;
  currentStatus: OrderStatus;
}

export function OrderLifecycleStepper({ currentStatus }: OrderLifecycleStepperProps) {
  if (currentStatus === OrderStatus.CANCELLED) {
    return (
      <div className="bg-card rounded-xl border border-red-500/30 p-4 shadow-sm flex items-center gap-3 text-red-600 bg-red-500/5">
        <XCircle className="w-5 h-5 flex-shrink-0" />
        <div>
          <p className="text-xs font-bold">Order Cancelled</p>
          <p className="text-[11px] text-muted-foreground">This order was cancelled and inventory stock was released.</p>
        </div>
      </div>
    );
  }

  if (currentStatus === OrderStatus.RETURN_PENDING || currentStatus === OrderStatus.RETURNED) {
    return (
      <div className="bg-card rounded-xl border border-rose-500/30 p-4 shadow-sm flex items-center gap-3 text-rose-600 bg-rose-500/5">
        <RotateCcw className="w-5 h-5 flex-shrink-0" />
        <div>
          <p className="text-xs font-bold">Customer Return ({currentStatus === OrderStatus.RETURN_PENDING ? "Inspection Pending" : "Returned & Restocked"})</p>
          <p className="text-[11px] text-muted-foreground">Return parcel processing through reverse logistics inspection.</p>
        </div>
      </div>
    );
  }

  const currentIndex = STAGES.findIndex((s) => s.status === currentStatus);

  return (
    <div className="bg-card rounded-xl border border-border/60 p-4 shadow-sm">
      <div className="flex items-center justify-between">
        {STAGES.map((stage, idx) => {
          const Icon = stage.icon;
          const isCompleted = idx < currentIndex;
          const isCurrent = idx === currentIndex;

          return (
            <div key={stage.status} className="flex-1 flex flex-col items-center relative">
              {idx > 0 && (
                <div
                  className={`absolute top-3.5 right-1/2 left-[-50%] h-[2px] -z-0 ${
                    idx <= currentIndex ? "bg-primary" : "bg-border/60"
                  }`}
                />
              )}
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs z-10 transition-colors ${
                  isCurrent
                    ? "bg-primary text-primary-foreground font-bold ring-4 ring-primary/20"
                    : isCompleted
                    ? "bg-primary text-primary-foreground font-semibold"
                    : "bg-muted text-muted-foreground border border-border/60"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </div>
              <span
                className={`text-[10px] mt-1.5 font-medium whitespace-nowrap ${
                  isCurrent ? "text-foreground font-bold" : "text-muted-foreground"
                }`}
              >
                {stage.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
