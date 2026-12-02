import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { DeliveryExecutionFlow } from "@/components/deliveries/DeliveryExecutionFlow";
import { getAgentDeliveryDetail } from "@/lib/queries/deliveries";

export default async function AgentDeliveryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const delivery = await getAgentDeliveryDetail(id);
  if (!delivery) notFound();

  return (
    <div className="space-y-4">
      <Link href="/agent/route" className="inline-flex items-center gap-1 text-sm text-muted-foreground">
        <ChevronLeft className="size-4" />
        Back to route
      </Link>
      <DeliveryExecutionFlow delivery={delivery} />
    </div>
  );
}
