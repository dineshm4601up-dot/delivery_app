"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { WorkflowBadge } from "@/components/shared/WorkflowBadge";
import { PARCEL_STATUS_META } from "@/lib/constants";
import type { ParcelWithItems } from "@/lib/types/domain";

function ParcelQrImage({ code }: { code: string }) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(code, { margin: 1, width: 128 }).then((url) => {
      if (!cancelled) setSrc(url);
    });
    return () => {
      cancelled = true;
    };
  }, [code]);

  if (!src) return <div className="size-24 shrink-0 rounded bg-muted" />;
  // eslint-disable-next-line @next/next/no-img-element -- data: URL, not a remote/static image
  return <img src={src} alt={`QR code for parcel ${code}`} className="size-24 shrink-0 rounded border bg-white p-1" />;
}

export function ParcelList({ parcels }: { parcels: ParcelWithItems[] }) {
  if (parcels.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium">Parcels</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {parcels.map((parcel) => (
          <div key={parcel.id} className="flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center">
            <ParcelQrImage code={parcel.parcel_code} />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-medium">{parcel.parcel_code}</span>
                <WorkflowBadge
                  label={PARCEL_STATUS_META[parcel.status].label}
                  tone={PARCEL_STATUS_META[parcel.status].tone}
                />
              </div>
              <ul className="text-xs text-muted-foreground">
                {parcel.items.map((item) => (
                  <li key={item.id}>
                    {item.order_item.product.product_name} &times; {item.quantity} {item.order_item.product.unit}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
