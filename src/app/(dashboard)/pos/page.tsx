import React from "react";
import { PosTerminal } from "@/components/pos/pos-terminal";

export const dynamic = "force-dynamic";

export default function PosPage() {
  return (
    <div className="w-full max-w-[1600px] mx-auto p-3 sm:p-4 lg:p-5 flex-1 flex flex-col min-h-0">
      <PosTerminal />
    </div>
  );
}
