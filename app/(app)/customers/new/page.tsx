import { requireUser } from "@/lib/auth";
import { PageHeader } from "../../_components";
import { CustomerForm } from "../customer-form";
import { createCustomer } from "../actions";

export default async function NewCustomerPage() {
  await requireUser();
  return (
    <div>
      <PageHeader title="Add customer" subtitle="Create a new customer record." />
      <CustomerForm action={createCustomer} />
    </div>
  );
}
