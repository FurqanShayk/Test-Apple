import { PageHeader, ComingSoon } from "../_components";

export default function Page() {
  return (
    <div>
      <PageHeader title="Suppliers" subtitle="Who you buy parts from." />
      <ComingSoon feature="Suppliers" buildStep="feature #6" />
    </div>
  );
}
