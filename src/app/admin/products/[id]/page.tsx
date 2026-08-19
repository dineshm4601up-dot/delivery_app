import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ProductForm } from "@/components/products/ProductForm";
import { ProductStatusToggle } from "@/components/products/ProductStatusToggle";
import { getProductById, getCategories } from "@/lib/queries/products";

export default async function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [product, categories] = await Promise.all([getProductById(id), getCategories()]);

  if (!product) notFound();

  return (
    <div className="space-y-6">
      <PageHeader
        title={product.product_name}
        description={`Product code ${product.product_code}`}
        actions={
          <div className="flex items-center gap-2">
            <StatusBadge status={product.status} />
            <ProductStatusToggle id={product.id} status={product.status} />
          </div>
        }
      />
      <ProductForm product={product} categories={categories} />
    </div>
  );
}
