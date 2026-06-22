import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { prisma } from "@/lib/prisma";

// Stripe webhook. A Sale is only marked paid here — never from the client.
// Inert until STRIPE_SECRET_KEY + STRIPE_WEBHOOK_SECRET are configured.
export async function POST(req: NextRequest) {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!secretKey || !webhookSecret || secretKey === "sk_test_xxx") {
    return NextResponse.json({ error: "Stripe not configured." }, { status: 501 });
  }

  const stripe = new Stripe(secretKey);
  const body = await req.text();
  const signature = req.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature." }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid signature.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  switch (event.type) {
    case "payment_intent.succeeded": {
      const intent = event.data.object as Stripe.PaymentIntent;
      await finalizePaidIntent(intent.id, intent.latest_charge as string | null);
      break;
    }
    case "payment_intent.payment_failed": {
      const intent = event.data.object as Stripe.PaymentIntent;
      await prisma.payment.updateMany({
        where: { providerIntentId: intent.id },
        data: { status: "failed" },
      });
      break;
    }
    default:
      // Other events ignored for the MVP.
      break;
  }

  return NextResponse.json({ received: true });
}

async function finalizePaidIntent(intentId: string, chargeId: string | null) {
  const payment = await prisma.payment.findFirst({ where: { providerIntentId: intentId } });
  if (!payment) return;

  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: payment.id },
      data: { status: "succeeded", providerChargeId: chargeId ?? payment.providerChargeId },
    });
    await tx.sale.update({ where: { id: payment.saleId }, data: { status: "paid" } });
    const sale = await tx.sale.findUnique({ where: { id: payment.saleId } });
    if (sale?.workOrderId) {
      await tx.workOrder.update({ where: { id: sale.workOrderId }, data: { status: "closed" } });
    }
  });
}
