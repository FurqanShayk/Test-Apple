import { PageHeader, ComingSoon } from "../_components";

export default function Page() {
  return (
    <div>
      <PageHeader title="Purchasing" subtitle="Purchase orders and receiving." />
      <ComingSoon feature="Purchasing & receiving" buildStep="feature #6" />
    </div>
  );
}
