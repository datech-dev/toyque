"use client";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="bg-[#FDFBF7] text-[#1F2421] flex items-center justify-center min-h-[60vh] p-6 font-sans">
      <div className="max-w-md text-center space-y-4">
        <h2 className="text-2xl font-bold font-heading text-[#9A6B00]">Something Went Wrong</h2>
        <p className="text-xs text-[#6B7280]">
          We encountered a temporary issue loading this page.
        </p>
        <button
          onClick={() => reset()}
          className="px-6 py-2.5 bg-[#1F2421] text-white text-xs font-semibold rounded uppercase tracking-wider hover:bg-[#1F2421]/90 transition-colors"
        >
          Try Again
        </button>
      </div>
    </div>
  );
}

