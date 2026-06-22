import { requireUser } from "@/lib/auth";
import { PageHeader } from "../../_components";
import { SupplierForm } from "../supplier-form";
import { createSupplier } from "../actions";

export default async function NewSupplierPage() {
  await requireUser();
  return (
    <div>
      <PageHeader title="Add supplier" subtitle="Create a new supplier." />
      <SupplierForm action={createSupplier} />
    </div>
  );
}
