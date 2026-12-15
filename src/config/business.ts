/**
 * Business details shown on the Contact, Privacy, Terms, Refund and
 * Shipping pages. Razorpay checks these pages before turning on live
 * payments, so fill in every field with your real details.
 *
 * Any field left as "" shows a yellow "details missing" notice on the
 * policy pages so it can't go live by accident.
 */
export const BUSINESS = {
  /** Brand name shown to customers. */
  brandName: "ATS Resumer",
  /** Your full legal name (sole proprietor) or registered company name. Must match your Razorpay account. */
  legalName: "",
  /** Support email customers can write to. */
  supportEmail: "",
  /** Support phone number with country code, e.g. "+91 98765 43210". */
  supportPhone: "",
  /** Full postal address (Razorpay asks for an operating address). */
  address: "",
  /** City whose courts handle disputes, e.g. "Chennai, Tamil Nadu". */
  jurisdiction: "",
  /** Date the policies were last changed. Update it whenever you edit them. */
  lastUpdated: "15 December 2026",
  /** How fast you reply to support emails. */
  responseTime: "within 2 business days",
};

export const missingBusinessFields = (Object.keys(BUSINESS) as (keyof typeof BUSINESS)[]).filter(
  (k) => BUSINESS[k].trim() === "",
);
