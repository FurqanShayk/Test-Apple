import type { PaymentProvider } from "./provider";
import { mockProvider } from "./mock";
import { createStripeProvider } from "./stripe";

export type { PaymentProvider, PaymentMethodKind, CollectResult } from "./provider";

function stripeConfigured(): boolean {
  const key = process.env.STRIPE_SECRET_KEY;
  return Boolean(key && key.startsWith("sk_") && key !== "sk_test_xxx");
}

let cached: PaymentProvider | null = null;

/**
 * Returns the active payment provider. Stripe when real keys are present,
 * otherwise the demo provider so the MVP stays fully demoable.
 */
export function getPaymentProvider(): PaymentProvider {
  if (cached) return cached;
  if (stripeConfigured()) {
    cached = createStripeProvider(process.env.STRIPE_SECRET_KEY!);
  } else {
    cached = mockProvider;
  }
  return cached;
}

export function isLivePayments(): boolean {
  return getPaymentProvider().isLive;
}
