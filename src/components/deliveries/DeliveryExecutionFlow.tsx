"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { MapPin, Phone, Navigation, PackageCheck, CircleAlert } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { WorkflowBadge } from "@/components/shared/WorkflowBadge";
import { QRScanner } from "@/components/deliveries/QRScanner";
import { SignaturePad } from "@/components/deliveries/SignaturePad";
import {
  startDeliveryAttempt,
  verifyParcelScan,
  submitQuantities,
  uploadProofOfDelivery,
  completeDelivery,
  failDelivery,
  checkOutDelivery,
} from "@/lib/actions/delivery-execution";
import { getCurrentPosition } from "@/lib/gps";
import {
  DELIVERY_STATUS_META,
  PARCEL_STATUS_META,
  QUANTITY_VARIANCE_REASON_META,
  DELIVERY_FAILURE_REASON_META,
} from "@/lib/constants";
import type { AgentDeliveryDetail } from "@/lib/types/domain";
import type { DeliveryFailureReason, QuantityVarianceReason } from "@/lib/types/database.types";

const PARCEL_SCANNED_STATUSES = new Set(["OUT_FOR_DELIVERY", "DELIVERED"]);

export function DeliveryExecutionFlow({ delivery }: { delivery: AgentDeliveryDetail }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const attempt = delivery.latest_attempt;
  const notStarted = !attempt;
  const isCompleted = Boolean(attempt?.result);
  const allParcelsScanned =
    delivery.parcels.length > 0 && delivery.parcels.every((p) => PARCEL_SCANNED_STATUSES.has(p.status));
  const podReady = Boolean(attempt?.proof?.signature_path && attempt?.proof?.photo_path);

  const [quantities, setQuantities] = useState<Record<string, { delivered: number; reason: QuantityVarianceReason | "" }>>(
    {}
  );
  const [notes, setNotes] = useState("");
  const [signatureBlob, setSignatureBlob] = useState<Blob | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [failReason, setFailReason] = useState<DeliveryFailureReason | "">("");
  const [failNote, setFailNote] = useState("");

  // Reset the editable quantities whenever the current attempt changes (a fresh attempt, or navigating
  // between deliveries) - this is React's documented "adjust state when a prop changes" pattern: a
  // conditional setState call during render, not inside an effect.
  const [syncedAttemptId, setSyncedAttemptId] = useState(attempt?.id);
  if (attempt?.id !== syncedAttemptId) {
    setSyncedAttemptId(attempt?.id);
    const next: Record<string, { delivered: number; reason: QuantityVarianceReason | "" }> = {};
    if (attempt) {
      for (const item of attempt.items) {
        next[item.order_item_id] = { delivered: item.delivered_quantity, reason: item.variance_reason ?? "" };
      }
    }
    setQuantities(next);
  }

  const handleStart = () => {
    startTransition(async () => {
      const position = await getCurrentPosition();
      const result = await startDeliveryAttempt(
        delivery.id,
        position ? { latitude: position.coords.latitude, longitude: position.coords.longitude } : undefined
      );
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Checked in. Delivery started.");
      router.refresh();
    });
  };

  const handleScan = (code: string) => {
    if (!code) return;
    startTransition(async () => {
      const result = await verifyParcelScan(delivery.id, code);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(`Parcel ${result.data.parcel.parcel_code} verified`);
      router.refresh();
    });
  };

  const handleSaveQuantities = () => {
    if (!attempt) return;
    startTransition(async () => {
      const items = delivery.order.items.map((item) => ({
        order_item_id: item.id,
        expected_quantity: item.quantity,
        delivered_quantity: quantities[item.id]?.delivered ?? item.quantity,
        variance_reason: quantities[item.id]?.reason || undefined,
      }));
      const result = await submitQuantities(delivery.id, { delivery_attempt_id: attempt.id, items });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Quantities saved");
      router.refresh();
    });
  };

  const handleSavePod = () => {
    if (!attempt) return;
    if (!signatureBlob) {
      toast.error("Capture the customer's signature first");
      return;
    }
    if (!photoFile) {
      toast.error("Capture a delivery photo first");
      return;
    }
    startTransition(async () => {
      const formData = new FormData();
      formData.set("delivery_attempt_id", attempt.id);
      formData.set("notes", notes);
      formData.set("signature", signatureBlob, "signature.png");
      formData.set("photo", photoFile, photoFile.name || "photo.jpg");

      const result = await uploadProofOfDelivery(delivery.id, formData);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Proof of delivery saved");
      router.refresh();
    });
  };

  const handleComplete = () => {
    if (!attempt) return;
    startTransition(async () => {
      const result = await completeDelivery(delivery.id, attempt.id);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Delivery completed");
      router.refresh();
    });
  };

  const handleFail = () => {
    if (!attempt) return;
    if (!failReason) {
      toast.error("Select a reason");
      return;
    }
    startTransition(async () => {
      const result = await failDelivery(delivery.id, attempt.id, { failure_reason: failReason, failure_note: failNote });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Delivery marked as failed");
      router.refresh();
    });
  };

  const handleCheckOut = () => {
    if (!attempt) return;
    startTransition(async () => {
      const position = await getCurrentPosition();
      if (!position) {
        toast.error("Could not get your location. Try again.");
        return;
      }
      const result = await checkOutDelivery(delivery.id, attempt.id, {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Checked out");
      router.refresh();
    });
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle className="text-sm font-medium">{delivery.customer.customer_name}</CardTitle>
          <WorkflowBadge
            label={DELIVERY_STATUS_META[delivery.status].label}
            tone={DELIVERY_STATUS_META[delivery.status].tone}
          />
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p className="flex items-center gap-2 text-muted-foreground">
            <Phone className="size-4" />
            {delivery.customer.phone || "No phone on file"}
          </p>
          <p className="flex items-start gap-2 text-muted-foreground">
            <MapPin className="mt-0.5 size-4 shrink-0" />
            <span>
              {delivery.customer.primary_address?.address_line || "No address on file"}
              {delivery.customer.primary_address?.area || delivery.customer.primary_address?.city
                ? `, ${[delivery.customer.primary_address.area, delivery.customer.primary_address.city].filter(Boolean).join(", ")}`
                : ""}
            </span>
          </p>
          {delivery.instructions ? <p className="text-muted-foreground">Instructions: {delivery.instructions}</p> : null}
          <div className="flex gap-2 pt-1">
            {delivery.customer.phone ? (
              <Button asChild size="sm" variant="outline">
                <a href={`tel:${delivery.customer.phone}`}>
                  <Phone className="size-4" />
                  Call
                </a>
              </Button>
            ) : null}
            {delivery.customer.primary_address?.latitude && delivery.customer.primary_address?.longitude ? (
              <Button asChild size="sm" variant="outline">
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${delivery.customer.primary_address.latitude},${delivery.customer.primary_address.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Navigation className="size-4" />
                  Navigate
                </a>
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {isCompleted && attempt ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <PackageCheck className="size-4" />
              Delivery {attempt.result === "FAILED" ? "Failed" : "Recorded"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {attempt.failure_reason ? (
              <p className="text-muted-foreground">
                Reason: {DELIVERY_FAILURE_REASON_META[attempt.failure_reason]}
                {attempt.failure_note ? ` — ${attempt.failure_note}` : ""}
              </p>
            ) : null}
            {!attempt.check_out_at ? (
              <Button size="sm" onClick={handleCheckOut} disabled={isPending}>
                Check Out
              </Button>
            ) : (
              <p className="text-muted-foreground">Checked out.</p>
            )}
          </CardContent>
        </Card>
      ) : notStarted ? (
        <Button className="w-full" size="lg" onClick={handleStart} disabled={isPending}>
          Start Delivery
        </Button>
      ) : attempt ? (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">1. Scan Parcels</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <ul className="space-y-1 text-sm">
                {delivery.parcels.map((parcel) => (
                  <li key={parcel.id} className="flex items-center justify-between rounded border px-3 py-2">
                    <span className="font-mono text-xs">{parcel.parcel_code}</span>
                    <WorkflowBadge
                      label={PARCEL_STATUS_META[parcel.status].label}
                      tone={PARCEL_STATUS_META[parcel.status].tone}
                    />
                  </li>
                ))}
              </ul>
              <QRScanner onScan={handleScan} disabled={isPending} />
            </CardContent>
          </Card>

          <Card className={!allParcelsScanned ? "opacity-60" : undefined}>
            <CardHeader>
              <CardTitle className="text-sm font-medium">2. Verify Quantities</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {!allParcelsScanned ? (
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <CircleAlert className="size-3.5" />
                  Scan all parcels first.
                </p>
              ) : null}
              {delivery.order.items.map((item) => {
                const q = quantities[item.id] ?? { delivered: item.quantity, reason: "" as const };
                const hasVariance = Number(q.delivered) !== Number(item.quantity);
                return (
                  <div key={item.id} className="grid grid-cols-1 gap-2 rounded border p-3 sm:grid-cols-[1fr_100px_1fr]">
                    <div className="text-sm">
                      <p className="font-medium">{item.product.product_name}</p>
                      <p className="text-xs text-muted-foreground">
                        Expected: {item.quantity} {item.product.unit}
                      </p>
                    </div>
                    <Input
                      type="number"
                      step="0.01"
                      value={q.delivered}
                      disabled={!allParcelsScanned || isPending}
                      onChange={(e) =>
                        setQuantities((prev) => ({
                          ...prev,
                          [item.id]: {
                            ...prev[item.id],
                            delivered: Number(e.target.value),
                            reason: prev[item.id]?.reason ?? "",
                          },
                        }))
                      }
                    />
                    {hasVariance ? (
                      <Select
                        value={q.reason}
                        onValueChange={(v) =>
                          setQuantities((prev) => ({
                            ...prev,
                            [item.id]: { ...prev[item.id], reason: v as QuantityVarianceReason },
                          }))
                        }
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Reason for variance" />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(QUANTITY_VARIANCE_REASON_META).map(([value, label]) => (
                            <SelectItem key={value} value={value}>
                              {label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : null}
                  </div>
                );
              })}
              <Button size="sm" disabled={!allParcelsScanned || isPending} onClick={handleSaveQuantities}>
                Save Quantities
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">3. Signature &amp; Photo</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <SignaturePad onChange={setSignatureBlob} />
              <div className="space-y-1.5">
                <label className="text-sm font-medium" htmlFor="delivery-photo">
                  Delivery Photo
                </label>
                <Input
                  id="delivery-photo"
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
                />
              </div>
              <Textarea placeholder="Delivery notes (optional)" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
              <Button size="sm" disabled={isPending} onClick={handleSavePod}>
                Save Proof of Delivery
              </Button>
              {podReady ? <p className="text-xs text-emerald-600">Proof of delivery saved.</p> : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">4. Complete or Report Failure</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button className="w-full" disabled={!podReady || isPending} onClick={handleComplete}>
                Complete Delivery
              </Button>

              <div className="space-y-2 border-t pt-4">
                <p className="text-sm font-medium">Delivery failed instead?</p>
                <Select value={failReason} onValueChange={(v) => setFailReason(v as DeliveryFailureReason)}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select a reason" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(DELIVERY_FAILURE_REASON_META).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Textarea placeholder="Note (optional)" rows={2} value={failNote} onChange={(e) => setFailNote(e.target.value)} />
                <Button variant="outline" className="w-full" disabled={isPending} onClick={handleFail}>
                  Mark as Failed
                </Button>
              </div>
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}
