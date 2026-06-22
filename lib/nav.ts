// Central nav config so the sidebar and any breadcrumbs stay in sync.
export type NavItem = {
  href: string;
  label: string;
  // Single-glyph icon kept dependency-free for the MVP shell.
  icon: string;
};

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: "▦" },
  { href: "/pos", label: "POS Checkout", icon: "🛒" },
  { href: "/sales", label: "Sales", icon: "🧾" },
  { href: "/inventory", label: "Inventory", icon: "📦" },
  { href: "/work-orders", label: "Work Orders", icon: "🔧" },
  { href: "/customers", label: "Customers", icon: "👤" },
  { href: "/suppliers", label: "Suppliers", icon: "🏭" },
  { href: "/purchasing", label: "Purchasing", icon: "📥" },
  { href: "/reports", label: "Reports", icon: "📊" },
  { href: "/notifications", label: "Notifications", icon: "🔔" },
];
