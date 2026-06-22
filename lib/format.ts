// Display formatting helpers.

const dateFmt = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const dateTimeFmt = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatDate(d: Date | string): string {
  return dateFmt.format(new Date(d));
}

export function formatDateTime(d: Date | string): string {
  return dateTimeFmt.format(new Date(d));
}

// Human labels for enum values (UI copy isolated for later localization).
export const WORK_ORDER_STATUS_LABELS: Record<string, string> = {
  received: "Received",
  in_progress: "In Progress",
  waiting_for_parts: "Waiting for Parts",
  ready_for_pickup: "Ready for Pickup",
  closed: "Closed",
};

export const SALE_STATUS_LABELS: Record<string, string> = {
  open: "Open",
  paid: "Paid",
  refunded: "Refunded",
  partially_refunded: "Partially Refunded",
  voided: "Voided",
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  card_present: "Card",
  mobilepay: "MobilePay",
  cash: "Cash",
};

export const PO_STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  sent: "Sent",
  received: "Received",
};

export const NOTIFICATION_LABELS: Record<string, string> = {
  low_stock: "Low stock",
  po_received: "PO received",
  work_order_ready: "Work order ready",
};
