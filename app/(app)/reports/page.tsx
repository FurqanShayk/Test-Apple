import { PageHeader, ComingSoon } from "../_components";

export default function Page() {
  return (
    <div>
      <PageHeader title="Reports" subtitle="Sales, margin, VAT, and reconciliation." />
      <ComingSoon feature="Financial reporting" buildStep="feature #7" />
    </div>
  );
}
