import { PageHeader, ComingSoon } from "../_components";

export default function Page() {
  return (
    <div>
      <PageHeader title="POS Checkout" subtitle="Ring up parts and labor, take payment." />
      <ComingSoon feature="Point-of-sale checkout with Stripe test-mode payments" buildStep="feature #3" />
    </div>
  );
}
