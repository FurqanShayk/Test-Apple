import { PageHeader, ComingSoon } from "../_components";

export default function Page() {
  return (
    <div>
      <PageHeader title="Customers" subtitle="Contacts, bikes, and service history." />
      <ComingSoon feature="Customer records" buildStep="feature #5" />
    </div>
  );
}
