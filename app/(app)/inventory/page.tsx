import { PageHeader, ComingSoon } from "../_components";

export default function Page() {
  return (
    <div>
      <PageHeader title="Inventory" subtitle="Parts, stock levels, and reorder points." />
      <ComingSoon feature="Inventory management" buildStep="feature #2" />
    </div>
  );
}
