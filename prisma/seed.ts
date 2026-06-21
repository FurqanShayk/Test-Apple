import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../lib/generated/prisma/client";
import { vatFromGross } from "../lib/money";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

// kr -> øre
const kr = (n: number) => Math.round(n * 100);

async function main() {
  // On hosted deploys the build runs the seed on every deploy. Skip if data
  // already exists so user-entered data survives redeploys. Set FORCE_SEED=true
  // to wipe and reseed the demo data anyway.
  const force = process.env.FORCE_SEED === "true";
  const existingUsers = await prisma.user.count();
  if (existingUsers > 0 && !force) {
    console.log("↩️  Existing data found — skipping seed (set FORCE_SEED=true to override).");
    return;
  }

  console.log("🌱 Seeding WrenchOS demo data…");

  // Wipe (idempotent reseed). Order respects FK constraints.
  await prisma.refund.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.saleLine.deleteMany();
  await prisma.sale.deleteMany();
  await prisma.workOrderLine.deleteMany();
  await prisma.workOrder.deleteMany();
  await prisma.purchaseOrderLine.deleteMany();
  await prisma.purchaseOrder.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.bike.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.product.deleteMany();
  await prisma.supplier.deleteMany();
  await prisma.user.deleteMany();

  // --- Users ---
  const passwordHash = await bcrypt.hash("password123", 10);
  const owner = await prisma.user.create({
    data: { name: "Mette Owner", email: "owner@wrenchos.dk", passwordHash, role: "owner" },
  });
  const mechanic = await prisma.user.create({
    data: { name: "Lars Mechanic", email: "mechanic@wrenchos.dk", passwordHash, role: "mechanic" },
  });

  // --- Suppliers ---
  const shimano = await prisma.supplier.create({
    data: { name: "Shimano Nordic", email: "orders@shimano-nordic.example", phone: "+45 70 11 11 11", leadTimeDays: 5 },
  });
  const continental = await prisma.supplier.create({
    data: { name: "Continental DK", email: "sales@continental.example", phone: "+45 70 22 22 22", leadTimeDays: 7 },
  });
  const generic = await prisma.supplier.create({
    data: { name: "BikeParts Wholesale", email: "hello@bikeparts.example", phone: "+45 70 33 33 33", leadTimeDays: 10 },
  });

  // --- Products (~30; some below reorder point) ---
  type P = {
    sku: string; barcode?: string; name: string; category: string;
    supplierId: string; cost: number; price: number; stock: number; reorder: number;
  };
  const products: P[] = [
    { sku: "TIRE-700-25", barcode: "5701234000011", name: 'Continental GP5000 700x25c', category: "Tires", supplierId: continental.id, cost: 220, price: 499, stock: 18, reorder: 6 },
    { sku: "TIRE-700-28", barcode: "5701234000028", name: 'Continental GP5000 700x28c', category: "Tires", supplierId: continental.id, cost: 230, price: 519, stock: 4, reorder: 6 },
    { sku: "TUBE-700", barcode: "5701234000035", name: "Inner Tube 700c Presta", category: "Tires", supplierId: continental.id, cost: 35, price: 89, stock: 60, reorder: 20 },
    { sku: "TUBE-26", barcode: "5701234000042", name: "Inner Tube 26\" Schrader", category: "Tires", supplierId: continental.id, cost: 30, price: 79, stock: 12, reorder: 15 },
    { sku: "CHAIN-11", barcode: "5701234000059", name: "Shimano 11-speed Chain", category: "Drivetrain", supplierId: shimano.id, cost: 120, price: 279, stock: 9, reorder: 5 },
    { sku: "CHAIN-12", barcode: "5701234000066", name: "Shimano 12-speed Chain", category: "Drivetrain", supplierId: shimano.id, cost: 160, price: 349, stock: 3, reorder: 5 },
    { sku: "CASS-11-28", barcode: "5701234000073", name: "Shimano 105 Cassette 11-28T", category: "Drivetrain", supplierId: shimano.id, cost: 280, price: 599, stock: 6, reorder: 3 },
    { sku: "BRKPAD-DISC", barcode: "5701234000080", name: "Shimano Disc Brake Pads (pair)", category: "Brakes", supplierId: shimano.id, cost: 60, price: 149, stock: 25, reorder: 10 },
    { sku: "BRKPAD-RIM", barcode: "5701234000097", name: "Rim Brake Pads (pair)", category: "Brakes", supplierId: shimano.id, cost: 30, price: 89, stock: 2, reorder: 8 },
    { sku: "CABLE-BRK", barcode: "5701234000103", name: "Brake Cable Set", category: "Brakes", supplierId: generic.id, cost: 25, price: 79, stock: 30, reorder: 10 },
    { sku: "CABLE-SHIFT", barcode: "5701234000110", name: "Shift Cable Set", category: "Drivetrain", supplierId: generic.id, cost: 28, price: 85, stock: 22, reorder: 10 },
    { sku: "BARTAPE", barcode: "5701234000127", name: "Handlebar Tape", category: "Components", supplierId: generic.id, cost: 45, price: 129, stock: 14, reorder: 6 },
    { sku: "GRIPS", barcode: "5701234000134", name: "Lock-on Grips (pair)", category: "Components", supplierId: generic.id, cost: 40, price: 119, stock: 5, reorder: 6 },
    { sku: "SADDLE-SPORT", barcode: "5701234000141", name: "Sport Saddle", category: "Components", supplierId: generic.id, cost: 110, price: 299, stock: 7, reorder: 3 },
    { sku: "SEATPOST-272", barcode: "5701234000158", name: "Seatpost 27.2mm", category: "Components", supplierId: generic.id, cost: 90, price: 219, stock: 4, reorder: 3 },
    { sku: "BB-HT2", barcode: "5701234000165", name: "Shimano Hollowtech II Bottom Bracket", category: "Drivetrain", supplierId: shimano.id, cost: 95, price: 229, stock: 8, reorder: 4 },
    { sku: "PEDAL-FLAT", barcode: "5701234000172", name: "Flat Pedals (pair)", category: "Components", supplierId: generic.id, cost: 55, price: 149, stock: 11, reorder: 5 },
    { sku: "PEDAL-SPD", barcode: "5701234000189", name: "Shimano SPD Pedals", category: "Drivetrain", supplierId: shimano.id, cost: 210, price: 449, stock: 3, reorder: 4 },
    { sku: "LIGHT-FRONT", barcode: "5701234000196", name: "USB Front Light 600lm", category: "Accessories", supplierId: generic.id, cost: 95, price: 249, stock: 16, reorder: 6 },
    { sku: "LIGHT-REAR", barcode: "5701234000202", name: "USB Rear Light", category: "Accessories", supplierId: generic.id, cost: 45, price: 119, stock: 19, reorder: 6 },
    { sku: "LOCK-FOLD", barcode: "5701234000219", name: "Folding Lock", category: "Accessories", supplierId: generic.id, cost: 180, price: 399, stock: 6, reorder: 3 },
    { sku: "BELL", barcode: "5701234000226", name: "Brass Bell", category: "Accessories", supplierId: generic.id, cost: 18, price: 59, stock: 40, reorder: 10 },
    { sku: "BOTTLE-CAGE", barcode: "5701234000233", name: "Bottle Cage", category: "Accessories", supplierId: generic.id, cost: 22, price: 69, stock: 28, reorder: 10 },
    { sku: "BOTTLE-750", barcode: "5701234000240", name: "Water Bottle 750ml", category: "Accessories", supplierId: generic.id, cost: 20, price: 59, stock: 33, reorder: 12 },
    { sku: "MUDGUARD-SET", barcode: "5701234000257", name: "Full Mudguard Set", category: "Accessories", supplierId: generic.id, cost: 130, price: 299, stock: 2, reorder: 4 },
    { sku: "DERAIL-RD-105", barcode: "5701234000264", name: "Shimano 105 Rear Derailleur", category: "Drivetrain", supplierId: shimano.id, cost: 360, price: 749, stock: 4, reorder: 2 },
    { sku: "ROTOR-160", barcode: "5701234000271", name: "Disc Rotor 160mm", category: "Brakes", supplierId: shimano.id, cost: 85, price: 199, stock: 13, reorder: 6 },
    { sku: "SEALANT-250", barcode: "5701234000288", name: "Tubeless Sealant 250ml", category: "Tires", supplierId: continental.id, cost: 55, price: 139, stock: 1, reorder: 6 },
    { sku: "DEGREASER", barcode: "5701234000295", name: "Chain Degreaser 1L", category: "Workshop", supplierId: generic.id, cost: 60, price: 149, stock: 9, reorder: 4 },
    { sku: "CHAINLUBE", barcode: "5701234000301", name: "Dry Chain Lube 100ml", category: "Workshop", supplierId: generic.id, cost: 40, price: 109, stock: 5, reorder: 8 },
  ];

  await prisma.product.createMany({
    data: products.map((p) => ({
      sku: p.sku, barcode: p.barcode, name: p.name, category: p.category,
      supplierId: p.supplierId, costMinor: kr(p.cost), priceMinor: kr(p.price),
      stockQty: p.stock, reorderPoint: p.reorder, vatRate: 25,
    })),
  });
  const dbProducts = await prisma.product.findMany();
  const bySku = (sku: string) => dbProducts.find((p) => p.sku === sku)!;

  // --- Customers + bikes ---
  const anna = await prisma.customer.create({
    data: {
      name: "Anna Sørensen", email: "anna@example.dk", phone: "+45 20 10 10 10",
      notes: "Prefers tubeless setups.",
      bikes: { create: [{ make: "Trek", model: "Domane SL6", year: 2022, notes: "Di2 groupset" }] },
    },
    include: { bikes: true },
  });
  const bo = await prisma.customer.create({
    data: {
      name: "Bo Nielsen", email: "bo@example.dk", phone: "+45 20 20 20 20",
      bikes: { create: [{ make: "Specialized", model: "Rockhopper", year: 2020 }] },
    },
    include: { bikes: true },
  });
  const clara = await prisma.customer.create({
    data: {
      name: "Clara Jensen", phone: "+45 20 30 30 30",
      bikes: { create: [{ make: "Cube", model: "Kathmandu", year: 2019, notes: "Commuter, panniers" }] },
    },
    include: { bikes: true },
  });
  await prisma.customer.create({ data: { name: "David Holm", email: "david@example.dk" } });
  await prisma.customer.create({ data: { name: "Eva Larsen", phone: "+45 20 50 50 50" } });

  // --- Work orders (a couple open) ---
  await prisma.workOrder.create({
    data: {
      customerId: anna.id, bikeId: anna.bikes[0].id, status: "in_progress",
      problemDescription: "Rear shifting skips under load; wants new chain + cassette.",
      assignedUserId: mechanic.id,
      lines: {
        create: [
          { type: "part", productId: bySku("CHAIN-11").id, description: bySku("CHAIN-11").name, qty: 1, unitPriceMinor: bySku("CHAIN-11").priceMinor },
          { type: "part", productId: bySku("CASS-11-28").id, description: bySku("CASS-11-28").name, qty: 1, unitPriceMinor: bySku("CASS-11-28").priceMinor },
          { type: "labor", description: "Drivetrain service", qty: 1, unitPriceMinor: kr(350) },
        ],
      },
    },
  });
  await prisma.workOrder.create({
    data: {
      customerId: bo.id, bikeId: bo.bikes[0].id, status: "waiting_for_parts",
      problemDescription: "Front disc brake rubbing; replace pads and rotor.",
      assignedUserId: mechanic.id,
      lines: {
        create: [
          { type: "part", productId: bySku("BRKPAD-DISC").id, description: bySku("BRKPAD-DISC").name, qty: 1, unitPriceMinor: bySku("BRKPAD-DISC").priceMinor },
          { type: "part", productId: bySku("ROTOR-160").id, description: bySku("ROTOR-160").name, qty: 1, unitPriceMinor: bySku("ROTOR-160").priceMinor },
          { type: "labor", description: "Brake service", qty: 1, unitPriceMinor: kr(250) },
        ],
      },
    },
  });

  // --- One paid sale (a walk-in buying lights + a tube) ---
  const lightF = bySku("LIGHT-FRONT");
  const lightR = bySku("LIGHT-REAR");
  const tube = bySku("TUBE-700");
  const saleLines = [
    { type: "part" as const, productId: lightF.id, description: lightF.name, qty: 1, unitPriceMinor: lightF.priceMinor, lineDiscountMinor: 0 },
    { type: "part" as const, productId: lightR.id, description: lightR.name, qty: 1, unitPriceMinor: lightR.priceMinor, lineDiscountMinor: 0 },
    { type: "part" as const, productId: tube.id, description: tube.name, qty: 2, unitPriceMinor: tube.priceMinor, lineDiscountMinor: 0 },
  ];
  const gross = saleLines.reduce((s, l) => s + l.unitPriceMinor * l.qty - l.lineDiscountMinor, 0);
  const vat = vatFromGross(gross, 25);
  await prisma.sale.create({
    data: {
      customerId: clara.id, userId: owner.id, status: "paid",
      subtotalMinor: gross - vat, discountMinor: 0, vatMinor: vat, totalMinor: gross,
      lines: { create: saleLines },
      payments: {
        create: {
          method: "card_present", provider: "stripe", status: "succeeded",
          amountMinor: gross, providerIntentId: "pi_demo_seed_0001", providerChargeId: "ch_demo_seed_0001",
          idempotencyKey: "seed-sale-0001",
        },
      },
    },
  });
  // Reflect the sale's stock movement.
  await prisma.product.update({ where: { id: lightF.id }, data: { stockQty: { decrement: 1 } } });
  await prisma.product.update({ where: { id: lightR.id }, data: { stockQty: { decrement: 1 } } });
  await prisma.product.update({ where: { id: tube.id }, data: { stockQty: { decrement: 2 } } });

  // --- A draft purchase order to restock low items ---
  await prisma.purchaseOrder.create({
    data: {
      supplierId: continental.id, status: "draft",
      lines: {
        create: [
          { productId: bySku("TIRE-700-28").id, qty: 12, unitCostMinor: bySku("TIRE-700-28").costMinor },
          { productId: bySku("SEALANT-250").id, qty: 12, unitCostMinor: bySku("SEALANT-250").costMinor },
        ],
      },
    },
  });

  // --- Notifications for items at/below reorder point ---
  const low = await prisma.product.findMany({ where: { stockQty: { lte: prisma.product.fields.reorderPoint } } });
  for (const p of low) {
    await prisma.notification.create({
      data: { type: "low_stock", message: `${p.name} is low on stock (${p.stockQty} left)`, relatedEntityId: p.id },
    });
  }

  console.log(`✅ Seed complete.`);
  console.log(`   Users: owner@wrenchos.dk / mechanic@wrenchos.dk  (password: password123)`);
  console.log(`   Products: ${dbProducts.length}, low-stock notifications: ${low.length}`);
  console.log(`   1 paid sale (${(gross / 100).toFixed(2)} DKK), 2 open work orders, 1 draft PO.`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
