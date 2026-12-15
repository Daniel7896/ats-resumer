export type LegalPage = "privacy" | "terms" | "refund" | "shipping" | "contact";

export const LEGAL_PAGES: { id: LegalPage; label: string }[] = [
  { id: "privacy", label: "Privacy Policy" },
  { id: "terms", label: "Terms & Conditions" },
  { id: "refund", label: "Refund & Cancellation" },
  { id: "shipping", label: "Shipping & Delivery" },
  { id: "contact", label: "Contact Us" },
];

export const isLegalPage = (p: string): p is LegalPage => LEGAL_PAGES.some((l) => l.id === p);
