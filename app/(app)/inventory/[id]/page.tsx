import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import { PageHeader, Card, Badge } from "../../_components";
import { ProductForm } from "../product-form";
import { StockAdjust } from "../stock-adjust";
import { updateProduct, adjustStock } from "../actions";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireUser();
  const { id } = await params;

  const [product, suppliers] = await Promise.all([
    prisma.product.findUnique({ where: { id } }),
    prisma.supplier.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  if (!product) notFound();

  const low = product.stockQty <= product.reorderPoint;
  const marginMinor = product.priceMinor - product.costMinor;

  return (
    <div>
      <PageHeader
        title={product.name}
        subtitle={product.sku}
        action={low ? <Badge tone="amber">Low stock</Badge> : <Badge tone="green">In stock</Badge>}
      />

      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs text-slate-500">On hand</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{product.stockQty}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Sale price</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{formatMoney(product.priceMinor)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Cost</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{formatMoney(product.costMinor)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Unit margin (incl. VAT)</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-green-700">{formatMoney(marginMinor)}</p>
        </Card>
      </div>

      <Card className="mb-6 p-5">
        <h2 className="mb-3 font-semibold">Quick stock adjustment</h2>
        <StockAdjust action={adjustStock.bind(null, id)} />
      </Card>

      <Card className="p-5">
        <h2 className="mb-4 font-semibold">Edit details</h2>
        <ProductForm action={updateProduct.bind(null, id)} suppliers={suppliers} product={product} />
      </Card>
    </div>
  );
}
