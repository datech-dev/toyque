"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="bg-[#FDFBF7] text-[#1F2421] flex items-center justify-center min-h-screen p-6 font-sans">
        <div className="max-w-md text-center space-y-4">
          <h2 className="text-2xl font-bold font-heading text-[#9A6B00]">Atelier Error</h2>
          <p className="text-xs text-[#6B7280]">
            An unexpected error occurred. Please refresh or contact our studio concierge.
          </p>
          <button
            onClick={() => reset()}
            className="px-6 py-2.5 bg-[#1F2421] text-white text-xs font-semibold rounded uppercase tracking-wider hover:bg-[#1F2421]/90 transition-colors"
          >
            Try Again
          </button>
        </div>
      </body>
    </html>
  );
}

