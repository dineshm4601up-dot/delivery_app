"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { Camera, CameraOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

/** Camera-based QR/barcode scan, with a manual code-entry fallback for when the camera is unavailable or the code is damaged. */
export function QRScanner({ onScan, disabled }: { onScan: (code: string) => void; disabled?: boolean }) {
  const containerId = useId();
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState("");

  useEffect(() => {
    return () => {
      scannerRef.current?.stop().catch(() => {});
    };
  }, []);

  const stopScanning = () => {
    scannerRef.current
      ?.stop()
      .catch(() => {})
      .finally(() => setIsScanning(false));
  };

  const startScanning = async () => {
    setCameraError(null);
    try {
      const scanner = new Html5Qrcode(containerId);
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          onScan(decodedText);
          stopScanning();
        },
        () => {
          // per-frame decode miss - expected while aiming the camera, not an error to surface
        }
      );
      setIsScanning(true);
    } catch {
      setCameraError("Camera unavailable. Enter the parcel code manually below.");
      setIsScanning(false);
    }
  };

  return (
    <div className="space-y-3">
      <div id={containerId} className="mx-auto w-full max-w-xs overflow-hidden rounded-lg border bg-muted empty:h-0" />

      {!isScanning ? (
        <Button type="button" variant="outline" className="w-full" onClick={startScanning} disabled={disabled}>
          <Camera className="size-4" />
          Scan Parcel
        </Button>
      ) : (
        <Button type="button" variant="outline" className="w-full" onClick={stopScanning}>
          <CameraOff className="size-4" />
          Stop Scanning
        </Button>
      )}

      {cameraError ? <p className="text-xs text-destructive">{cameraError}</p> : null}

      <div className="flex gap-2">
        <Input
          placeholder="Or enter parcel code manually"
          value={manualCode}
          onChange={(e) => setManualCode(e.target.value)}
          disabled={disabled}
        />
        <Button
          type="button"
          variant="secondary"
          disabled={disabled || !manualCode.trim()}
          onClick={() => {
            onScan(manualCode.trim());
            setManualCode("");
          }}
        >
          Verify
        </Button>
      </div>
    </div>
  );
}
