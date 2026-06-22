import type { PaymentProvider } from "./provider";

// Demo provider used when Stripe keys aren't configured. It exercises the same
// state machine the real provider does so the checkout UX is fully demoable
// without hardware or live keys. Card-present mimics the simulated reader; cash
// is recorded locally; MobilePay "succeeds" as if the customer approved.
export const mockProvider: PaymentProvider = {
  name: "mock",
  isLive: false,

  async collect({ method }) {
    const suffix = Math.random().toString(36).slice(2, 10);
    if (method === "cash") {
      return { status: "succeeded" };
    }
    return {
      status: "succeeded",
      providerIntentId: `pi_mock_${suffix}`,
      providerChargeId: `ch_mock_${suffix}`,
    };
  },

  async refund() {
    const suffix = Math.random().toString(36).slice(2, 10);
    return { providerRefundId: `re_mock_${suffix}` };
  },
};
