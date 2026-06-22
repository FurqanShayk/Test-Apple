import Stripe from "stripe";
import type { PaymentProvider } from "./provider";

// Real Stripe implementation. Activated only when a real test/live key is set
// (see getPaymentProvider). For card-present this targets Stripe Terminal
// (simulated reader in dev); MobilePay is a redirect/QR payment method.
//
// NOTE: a complete Terminal flow is two-phase (create PaymentIntent → confirm
// on reader → webhook marks the Sale paid). This MVP wiring creates the intent
// with idempotency; the webhook handler (app/api/stripe/webhook) is where the
// Sale is finalized in production. Until live keys + a reader are connected the
// app uses the mock provider, so this code path is the documented seam.
export function createStripeProvider(secretKey: string): PaymentProvider {
  const stripe = new Stripe(secretKey);

  return {
    name: "stripe",
    isLive: true,

    async collect({ method, amountMinor, idempotencyKey, description }) {
      if (method === "cash") {
        // Cash is recorded locally, not charged through Stripe.
        return { status: "succeeded" };
      }

      const paymentMethodTypes =
        method === "mobilepay" ? ["mobilepay"] : ["card_present"];

      const intent = await stripe.paymentIntents.create(
        {
          amount: amountMinor,
          currency: "dkk",
          payment_method_types: paymentMethodTypes,
          capture_method: method === "card_present" ? "automatic" : "automatic",
          description,
        },
        { idempotencyKey },
      );

      // The Sale is only marked paid by the webhook after confirmation.
      return {
        status: "processing",
        providerIntentId: intent.id,
        clientSecret: intent.client_secret ?? undefined,
      };
    },

    async refund({ providerIntentId, providerChargeId, amountMinor, idempotencyKey, reason }) {
      const refund = await stripe.refunds.create(
        {
          payment_intent: providerIntentId ?? undefined,
          charge: providerIntentId ? undefined : providerChargeId ?? undefined,
          amount: amountMinor,
          reason: reason === "fraudulent" ? "fraudulent" : "requested_by_customer",
        },
        { idempotencyKey },
      );
      return { providerRefundId: refund.id };
    },
  };
}
