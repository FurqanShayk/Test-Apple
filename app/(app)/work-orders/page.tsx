import { PageHeader, ComingSoon } from "../_components";

export default function Page() {
  return (
    <div>
      <PageHeader title="Work Orders" subtitle="Repair tickets from intake to pickup." />
      <ComingSoon feature="Work orders / repair tickets" buildStep="feature #4" />
    </div>
  );
}
