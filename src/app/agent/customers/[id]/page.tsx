import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, MapPin, Phone } from "lucide-react";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getCustomerById } from "@/lib/queries/customers";
import { formatCurrency } from "@/lib/utils";

export default async function AgentCustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const customer = await getCustomerById(id);

  if (!customer) notFound();

  return (
    <div className="space-y-4">
      <Link href="/agent/route" className="inline-flex items-center gap-1 text-sm text-muted-foreground">
        <ChevronLeft className="size-4" />
        Back to route
      </Link>

      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-lg font-semibold">{customer.customer_name}</h1>
          <p className="text-sm text-muted-foreground">{customer.customer_code}</p>
        </div>
        <StatusBadge status={customer.status} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">Contact</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p className="flex items-center gap-2">
            <Phone className="size-4 text-muted-foreground" />
            {customer.phone || "No phone on file"}
          </p>
          <p className="flex items-start gap-2">
            <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <span>
              {customer.primary_address?.address_line || "No address on file"}
              {customer.primary_address?.area || customer.primary_address?.city ? (
                <>
                  <br />
                  {[customer.primary_address.area, customer.primary_address.city].filter(Boolean).join(", ")}
                </>
              ) : null}
            </span>
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">Account</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-xs text-muted-foreground">Credit Limit</p>
            <p className="font-medium">{formatCurrency(customer.credit_limit)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Opening Balance</p>
            <p className="font-medium">{formatCurrency(customer.opening_balance)}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
