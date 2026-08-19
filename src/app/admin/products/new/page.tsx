import { PageHeader } from "@/components/shared/PageHeader";
import { ProductForm } from "@/components/products/ProductForm";
import { getCategories } from "@/lib/queries/products";

export default async function NewProductPage() {
  const categories = await getCategories();

  return (
    <div className="space-y-6">
      <PageHeader title="New Product" description="Add a product to the catalog." />
      <ProductForm categories={categories} />
    </div>
  );
}
