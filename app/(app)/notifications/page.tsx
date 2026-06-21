import { PageHeader, ComingSoon } from "../_components";

export default function Page() {
  return (
    <div>
      <PageHeader title="Notifications" subtitle="Low stock, POs received, work ready." />
      <ComingSoon feature="Notification center" buildStep="feature #8" />
    </div>
  );
}
