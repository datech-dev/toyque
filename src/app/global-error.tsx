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
      <body className="bg-[#F5F0E8] text-[#352A24] flex items-center justify-center min-h-screen p-6 font-sans">
        <div className="max-w-md text-center space-y-4">
          <h2 className="text-2xl font-bold font-heading text-[#713D45]">Atelier Error</h2>
          <p className="text-xs text-[#806C59]">
            An unexpected error occurred. Please refresh or contact our studio concierge.
          </p>
          <button
            onClick={() => reset()}
            className="px-6 py-2.5 bg-[#352A24] text-white text-xs font-semibold rounded uppercase tracking-wider hover:bg-[#713D45] transition-colors"
          >
            Try Again
          </button>
        </div>
      </body>
    </html>
  );
}

