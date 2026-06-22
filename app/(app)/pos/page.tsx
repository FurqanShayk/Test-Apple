import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { isLivePayments } from "@/lib/payments";
import { PosTerminal, type PosProduct, type InitialCart } from "./pos-terminal";

export default async function PosPage({
  searchParams,
}: {
  searchParams: Promise<{ workOrderId?: string }>;
}) {
  await requireUser();
  const { workOrderId } = await searchParams;

  const [products, customers] = await Promise.all([
    prisma.product.findMany({
      where: { active: true },
      select: { id: true, sku: true, barcode: true, name: true, priceMinor: true, stockQty: true },
      orderBy: { name: "asc" },
    }),
    prisma.customer.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);

  // Optionally prefill the cart from a work order being picked up.
  let initialCart: InitialCart | undefined;
  if (workOrderId) {
    const wo = await prisma.workOrder.findUnique({
      where: { id: workOrderId },
      include: { lines: true, customer: true },
    });
    if (wo) {
      initialCart = {
        workOrderId: wo.id,
        customerId: wo.customerId,
        lines: wo.lines.map((l) => ({
          type: l.type,
          productId: l.productId ?? undefined,
          description: l.description,
          qty: l.qty,
          unitPriceMinor: l.unitPriceMinor,
          lineDiscountMinor: 0,
        })),
      };
    }
  }

  return (
    <PosTerminal
      products={products as PosProduct[]}
      customers={customers}
      livePayments={isLivePayments()}
      initialCart={initialCart}
    />
  );
}
