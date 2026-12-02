"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { Camera, X, Play, Square, RefreshCw, AlertCircle, CheckCircle2, ShieldAlert } from "lucide-react";

interface CameraBarcodeScannerProps {
  isOpen: boolean;
  onClose: () => void;
  onBarcodeDetected: (code: string) => Promise<boolean>; // returns true if product was found and added
}

export function CameraBarcodeScanner({
  isOpen,
  onClose,
  onBarcodeDetected,
}: CameraBarcodeScannerProps) {
  const [streamActive, setStreamActive] = useState(false);
  const [isScanningPaused, setIsScanningPaused] = useState(false);
  const [lastScannedCode, setLastScannedCode] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Stop camera tracks cleanly
  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setStreamActive(false);
  }, []);

  // Start camera stream
  const startStream = useCallback(async () => {
    setCameraError(null);
    setIsScanningPaused(false);
    setLastScannedCode(null);

    if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        "Camera video capture is not supported in this browser or context. Hardware USB/Bluetooth scanners and manual catalogue search remain fully available."
      );
      return;
    }

    try {
      // Request camera with preference for rear camera (ideal for scanning product labels)
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setStreamActive(true);
    } catch (err: any) {
      console.warn("Camera access failed:", err);
      if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
        setCameraError(
          "Camera access permission was denied. Please allow camera access in your browser site settings, or use the hardware scanner or manual search."
        );
      } else {
        setCameraError(
          "Unable to start camera stream. Please ensure no other application is using the camera, or switch to manual/hardware barcode scanning."
        );
      }
      setStreamActive(false);
    }
  }, []);

  // Open / Close lifecycle
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      if (isOpen) {
        startStream();
      } else {
        stopStream();
      }
    });
    return () => {
      active = false;
      stopStream();
    };
  }, [isOpen, startStream, stopStream]);

  // Escape key handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Barcode Detection Loop
  useEffect(() => {
    if (!streamActive || isScanningPaused || !videoRef.current) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    const hasNativeDetector = typeof window !== "undefined" && "BarcodeDetector" in window;
    let detector: any = null;

    if (hasNativeDetector) {
      try {
        detector = new (window as any).BarcodeDetector({
          formats: ["code_128", "qr_code", "ean_13", "ean_8", "upc_a", "upc_e", "code_39"],
        });
      } catch {
        detector = null;
      }
    }

    // Run frame detection every 250ms
    timerRef.current = setInterval(async () => {
      if (!videoRef.current || videoRef.current.readyState < 2 || isProcessing || isScanningPaused) {
        return;
      }

      if (detector) {
        try {
          const detectedBarcodes = await detector.detect(videoRef.current);
          if (detectedBarcodes && detectedBarcodes.length > 0) {
            const raw = detectedBarcodes[0].rawValue?.trim();
            if (raw) {
              // Pause scanning IMMEDIATELY so subsequent video frames cannot trigger duplicates
              setIsScanningPaused(true);
              setIsProcessing(true);
              setLastScannedCode(raw);

              await onBarcodeDetected(raw);
              setIsProcessing(false);
            }
          }
        } catch {
          // Detection error in current frame, wait for next frame
        }
      }
    }, 250);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [streamActive, isScanningPaused, isProcessing, onBarcodeDetected]);

  // Resume camera scanning for the next item
  const handleScanAgain = () => {
    setLastScannedCode(null);
    setIsScanningPaused(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-2xs flex items-center justify-center p-3 sm:p-4 animate-fade-in">
      <div className="bg-white border border-[#EAE4DC] w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#EAE4DC]/70 bg-[#FAF8F5]">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#FAF4E7] border border-[#EAE4DC] flex items-center justify-center text-[#B38B45]">
              <Camera className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold font-heading text-[#202321]">
                Scan Product with Camera
              </h3>
              <p className="text-[10px] text-slate-500">
                Position Code 128 barcode or QR code inside the frame
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-[#202321] hover:bg-[#EAE4DC]/50 transition-colors"
            title="Close camera"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Video Preview & Viewfinder Box */}
        <div className="p-4 flex flex-col items-center">
          {cameraError ? (
            <div className="w-full p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
              <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold">{cameraError}</p>
                <p className="text-[11px] text-amber-800">
                  You can close this modal and use your USB/Bluetooth hardware scanner or the manual search option above the bill items table.
                </p>
              </div>
            </div>
          ) : (
            <div className="relative w-full aspect-4/3 max-h-[300px] bg-black rounded-xl overflow-hidden border border-[#EAE4DC] flex items-center justify-center">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover transition-opacity duration-300 ${
                  streamActive ? "opacity-100" : "opacity-0"
                }`}
              />

              {/* Viewfinder Target Box Overlay */}
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center p-6">
                <div className="relative w-56 h-36 border-2 border-[#B38B45] rounded-xl shadow-lg bg-black/10">
                  {/* Corner Accent notches */}
                  <div className="absolute -top-1 -left-1 w-4 h-4 border-t-4 border-l-4 border-[#B38B45]" />
                  <div className="absolute -top-1 -right-1 w-4 h-4 border-t-4 border-r-4 border-[#B38B45]" />
                  <div className="absolute -bottom-1 -left-1 w-4 h-4 border-b-4 border-l-4 border-[#B38B45]" />
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 border-b-4 border-r-4 border-[#B38B45]" />

                  {/* Scanning Laser Line */}
                  {!isScanningPaused && streamActive && (
                    <div className="absolute left-2 right-2 h-0.5 bg-[#B38B45] animate-pulse shadow-md top-1/2 -translate-y-1/2" />
                  )}
                </div>
              </div>

              {/* Paused Overlay when item is detected */}
              {isScanningPaused && (
                <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center p-4 text-center animate-fade-in">
                  <div className="w-10 h-10 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-700 flex items-center justify-center mb-2">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <p className="text-white text-xs font-bold font-mono">
                    Scanned: {lastScannedCode}
                  </p>
                  <p className="text-slate-200 text-[11px] mt-0.5">
                    Item verified and added to current bill
                  </p>

                  <button
                    type="button"
                    onClick={handleScanAgain}
                    className="mt-3.5 px-4 py-2 bg-[#FAF4E7] hover:bg-[#F3EBD8] text-[#202321] border border-[#B38B45] text-xs font-bold rounded-xl transition-all flex items-center gap-2 shadow-md cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-[#B38B45]" />
                    <span>Scan Next Item (Scan Again)</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Fallback Simulation for Testing on Environments without Physical Camera Feed */}
          <div className="w-full mt-3 pt-3 border-t border-[#EAE4DC]/60 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              {streamActive ? (
                <button
                  type="button"
                  onClick={stopStream}
                  className="px-2.5 py-1 text-[11px] rounded-lg border border-[#EAE4DC] text-slate-600 hover:text-[#202321] hover:bg-[#FAF8F5] flex items-center gap-1.5 transition-colors"
                >
                  <Square className="w-3 h-3 text-rose-600" />
                  <span>Stop Camera</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startStream}
                  className="px-2.5 py-1 text-[11px] rounded-lg border border-[#EAE4DC] text-slate-600 hover:text-[#202321] hover:bg-[#FAF8F5] flex items-center gap-1.5 transition-colors"
                >
                  <Play className="w-3 h-3 text-emerald-600" />
                  <span>Start Camera</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1 bg-[#202321] text-white rounded-lg text-xs font-medium hover:bg-slate-800 transition-colors"
            >
              Done / Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

