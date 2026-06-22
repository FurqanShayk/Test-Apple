// Payment provider abstraction. Everything that moves money goes through this
// interface so Stripe (or Nets/Nexi, Vipps MobilePay, …) can be swapped without
// touching checkout logic. See ARCHITECTURE.md §"Payments architecture".

export type PaymentMethodKind = "card_present" | "mobilepay" | "cash";

export type CollectResult = {
  status: "succeeded" | "processing" | "failed";
  providerIntentId?: string;
  providerChargeId?: string;
  // For redirect/QR methods (MobilePay) a real provider returns something to
  // show the customer; kept here so the seam exists.
  clientSecret?: string;
};

export type RefundResult = {
  providerRefundId?: string;
};

export interface PaymentProvider {
  readonly name: string;
  /** Whether this provider is a live integration vs. the demo stand-in. */
  readonly isLive: boolean;

  collect(args: {
    method: PaymentMethodKind;
    amountMinor: number;
    idempotencyKey: string;
    description?: string;
  }): Promise<CollectResult>;

  refund(args: {
    providerIntentId?: string | null;
    providerChargeId?: string | null;
    amountMinor: number;
    idempotencyKey: string;
    reason?: string;
  }): Promise<RefundResult>;
}
