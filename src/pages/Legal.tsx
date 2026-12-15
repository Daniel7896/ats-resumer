import React from "react";
import { ArrowLeft, AlertTriangle, Mail, Phone, MapPin, Clock } from "lucide-react";
import { BUSINESS, missingBusinessFields } from "../config/business";
import { LEGAL_PAGES, type LegalPage } from "../config/legalPages";

interface LegalProps {
  page: LegalPage;
  setCurrentPage: (page: any) => void;
}

/** Shows the value, or a visible placeholder if the owner hasn't filled it in yet. */
const V: React.FC<{ field: keyof typeof BUSINESS; label: string }> = ({ field, label }) =>
  BUSINESS[field] ? <>{BUSINESS[field]}</> : <span className="rounded bg-amber-100 px-1 text-amber-800">[{label}]</span>;

const Email: React.FC = () =>
  BUSINESS.supportEmail ? (
    <a href={`mailto:${BUSINESS.supportEmail}`} className="font-medium text-teal-700 underline underline-offset-2">{BUSINESS.supportEmail}</a>
  ) : (
    <V field="supportEmail" label="support email" />
  );

const H: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h2 className="mt-10 font-display text-2xl text-ink">{children}</h2>
);
const P: React.FC<{ children: React.ReactNode }> = ({ children }) => <p className="mt-3 leading-relaxed text-slate-600">{children}</p>;
const UL: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ul className="mt-3 list-disc space-y-1.5 pl-5 leading-relaxed text-slate-600 marker:text-teal-500">{children}</ul>
);

/* ─── Pages ────────────────────────────────────────────────────────────────── */

const Privacy: React.FC = () => (
  <>
    <P>
      This policy explains what <V field="legalName" label="your legal name" /> ("we", "us"), the operator of {BUSINESS.brandName},
      collects when you use the site, why, and the choices you have. By using {BUSINESS.brandName} you agree to this policy.
    </P>

    <H>What we collect</H>
    <UL>
      <li><strong>Account details:</strong> your name, email address and a password (stored only as a secure hash by our login provider).</li>
      <li><strong>Resume text:</strong> your resume file is opened in your own browser. Only the extracted text is sent to us for analysis. The original file is never uploaded or stored.</li>
      <li><strong>Job descriptions</strong> you paste in.</li>
      <li><strong>Analysis results:</strong> your ATS score, keyword lists, feedback and the rewritten resume, saved to your History so you can reopen them.</li>
      <li><strong>Payment records:</strong> the pack you bought, amount, date and Razorpay order and payment IDs. Card, UPI and bank details are entered on Razorpay's secure checkout and never reach our servers.</li>
      <li><strong>Basic technical data:</strong> standard server logs (such as IP address and browser type) kept by our hosting providers for security and to fix errors.</li>
    </UL>

    <H>How we use it</H>
    <UL>
      <li>To run the service: score your resume, show results, keep your History and credit balance.</li>
      <li>To process payments and prevent fraud or abuse (for example, repeated free sign-ups).</li>
      <li>To reply when you contact us, and to send important account or payment emails.</li>
    </UL>
    <P>We do not sell your personal data, and we do not use your resume to train our own AI models.</P>

    <H>Who we share it with</H>
    <P>We use a small number of trusted providers to run the service. Each only receives what it needs:</P>
    <UL>
      <li><strong>Supabase</strong> for login, the database and the server code that runs your analysis.</li>
      <li><strong>Google (Gemini API)</strong> to analyse your resume text against the job description.</li>
      <li><strong>Razorpay</strong> to process payments.</li>
      <li><strong>Vercel</strong> to host the website.</li>
    </UL>
    <P>We may also disclose information if required by law or to protect our rights and users.</P>

    <H>Cookies and local storage</H>
    <P>
      We use your browser's local storage to keep you signed in and to remember small preferences, such as whether you have seen
      the welcome screen. We don't use advertising cookies.
    </P>

    <H>How long we keep it</H>
    <P>
      We keep your account and History until you delete them. You can delete any analysis from your History page at any time.
      Payment records are kept for as long as Indian tax and accounting law requires.
    </P>

    <H>Your rights</H>
    <P>
      You can ask us to access, correct or delete your personal data, or to close your account, by emailing <Email />. We will
      respond {BUSINESS.responseTime}. These rights apply under India's Digital Personal Data Protection Act, 2023 and the
      Information Technology Act, 2000.
    </P>

    <H>Security</H>
    <P>
      Data is encrypted in transit (HTTPS), and database rules ensure each account can only read its own records. No system is
      perfectly secure, so please use a strong, unique password.
    </P>

    <H>Children</H>
    <P>{BUSINESS.brandName} is meant for job seekers aged 18 and over. We don't knowingly collect data from children.</P>

    <H>Changes and contact</H>
    <P>
      If we change this policy we'll update the date at the top of this page. Questions or grievances can be sent to our
      grievance contact, <V field="legalName" label="your legal name" />, at <Email />.
    </P>
  </>
);

const Terms: React.FC = () => (
  <>
    <P>
      These terms are an agreement between you and <V field="legalName" label="your legal name" /> ("we", "us"), the operator
      of {BUSINESS.brandName}. By creating an account or using the site you accept them. If you don't agree, please don't use the service.
    </P>

    <H>The service</H>
    <P>
      {BUSINESS.brandName} compares your resume with a job description using AI, gives you an ATS compatibility score, keyword
      feedback and a suggested rewrite that you can edit and download.
    </P>

    <H>Your account</H>
    <UL>
      <li>You must be at least 18 and give accurate details when you sign up.</li>
      <li>Keep your password private. You are responsible for activity on your account.</li>
      <li>One person, one account. Creating extra accounts to collect free credits is not allowed and may lead to suspension.</li>
    </UL>

    <H>Credits and payments</H>
    <UL>
      <li>One scan uses one credit. New accounts get a small number of free credits.</li>
      <li>Credit packs are one-time purchases, not subscriptions. You are never charged automatically.</li>
      <li>Purchased credits don't expire while your account is open, and they can't be transferred or exchanged for cash.</li>
      <li>Prices are shown in Indian Rupees on the Pricing page and include any applicable taxes unless stated otherwise.</li>
      <li>Payments are processed by Razorpay. Refunds are covered by our Refund & Cancellation Policy.</li>
    </UL>

    <H>Acceptable use</H>
    <P>You agree not to:</P>
    <UL>
      <li>upload content you don't have the right to use, or content that is unlawful or harmful;</li>
      <li>try to break, overload, scrape or reverse engineer the service, or get around credit limits;</li>
      <li>use the service to create false or misleading claims about qualifications or experience.</li>
    </UL>

    <H>Your content</H>
    <P>
      You keep all rights to your resume and the text you submit. You give us permission to process it only to provide the
      service to you, as described in our Privacy Policy. You are responsible for checking that the rewritten resume is
      accurate and truthful before you use it.
    </P>

    <H>AI results and no guarantee</H>
    <P>
      Scores and suggestions are generated by AI and are estimates. Different employers use different ATS software, so we
      can't promise any particular score, interview or job offer. The service is provided "as is".
    </P>

    <H>Limitation of liability</H>
    <P>
      To the extent allowed by law, we are not liable for indirect or consequential losses, such as lost job opportunities. Our
      total liability for any claim is limited to the amount you paid us in the 3 months before the claim.
    </P>

    <H>Suspension and closing your account</H>
    <P>
      You can stop using the service and ask us to delete your account at any time. We may suspend accounts that break these
      terms. Unused paid credits on accounts closed for misuse are not refunded.
    </P>

    <H>Changes</H>
    <P>We may update these terms. The date at the top shows the latest version. Continuing to use the service means you accept the changes.</P>

    <H>Governing law</H>
    <P>
      These terms are governed by the laws of India. Disputes will be handled by the courts of <V field="jurisdiction" label="your city, state" />.
      Contact us first at <Email /> and we'll try to sort it out.
    </P>
  </>
);

const Refund: React.FC = () => (
  <>
    <P>
      {BUSINESS.brandName} sells one-time credit packs that are delivered instantly as digital credits. Because of this, refunds
      work as follows.
    </P>

    <H>When you can get a refund</H>
    <UL>
      <li><strong>Unused packs:</strong> if you haven't used any credits from a pack, you can ask for a full refund within 7 days of purchase.</li>
      <li><strong>Charged but no credits:</strong> if money left your account but credits weren't added, contact us and we'll either add the credits or refund you in full.</li>
      <li><strong>Double payments:</strong> if you were charged twice for the same order, the extra payment is refunded in full.</li>
      <li><strong>Failed scans:</strong> if a scan fails because of an error on our side, the credit is returned to your balance automatically.</li>
    </UL>

    <H>When refunds aren't available</H>
    <UL>
      <li>Packs where some or all credits have already been used.</li>
      <li>Requests made more than 7 days after purchase.</li>
      <li>Free credits given at sign-up.</li>
      <li>Accounts suspended for breaking our Terms.</li>
    </UL>

    <H>Cancellation</H>
    <P>
      There are no subscriptions, so there is nothing to cancel and you'll never be charged again automatically. If you start a
      payment and close the checkout before paying, no money is taken.
    </P>

    <H>How to ask for a refund</H>
    <P>
      Email <Email /> from the email address on your account with your Razorpay payment ID (shown in the payment confirmation
      from Razorpay) and the reason. We reply {BUSINESS.responseTime}.
    </P>
    <P>
      Approved refunds are sent back to your original payment method through Razorpay within 5 to 7 business days. Your bank may
      take a few extra days to show it.
    </P>
  </>
);

const Shipping: React.FC = () => (
  <>
    <P>{BUSINESS.brandName} is a fully online service. We don't ship any physical products.</P>

    <H>How you receive what you buy</H>
    <UL>
      <li>Credits are added to your account automatically as soon as Razorpay confirms your payment, usually within a few seconds.</li>
      <li>You'll see your new balance in the top bar and on the Pricing page.</li>
      <li>Your analysis results and rewritten resume appear on screen right after each scan, and you can download them as Word or PDF.</li>
    </UL>

    <H>If credits don't arrive</H>
    <P>
      If your payment succeeded but your balance hasn't updated within 30 minutes, sign out and back in. If it still hasn't
      changed, email <Email /> with your Razorpay payment ID and we'll fix it {BUSINESS.responseTime}.
    </P>
  </>
);

const Contact: React.FC = () => {
  const rows = [
    { icon: Mail, label: "Email", value: <Email /> },
    { icon: Phone, label: "Phone", value: <V field="supportPhone" label="support phone" /> },
    { icon: MapPin, label: "Address", value: <V field="address" label="operating address" /> },
    { icon: Clock, label: "Response time", value: <>We reply {BUSINESS.responseTime}.</> },
  ];
  return (
    <>
      <P>
        Questions about your account, a payment, a refund or anything else? Get in touch and we'll help. For payment issues,
        please include your Razorpay payment ID.
      </P>
      <div className="mt-8 card divide-y divide-ink/10 p-0">
        {rows.map(({ icon: Icon, label, value }) => (
          <div key={label} className="flex items-start gap-4 px-6 py-5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700">
              <Icon className="h-4 w-4" />
            </span>
            <div>
              <p className="eyebrow">{label}</p>
              <p className="mt-1 text-ink">{value}</p>
            </div>
          </div>
        ))}
      </div>
      <P>
        {BUSINESS.brandName} is operated by <V field="legalName" label="your legal name" />.
      </P>
    </>
  );
};

const CONTENT: Record<LegalPage, React.FC> = {
  privacy: Privacy,
  terms: Terms,
  refund: Refund,
  shipping: Shipping,
  contact: Contact,
};

/* ─── Layout ───────────────────────────────────────────────────────────────── */

export const Legal: React.FC<LegalProps> = ({ page, setCurrentPage }) => {
  const Body = CONTENT[page];
  const title = LEGAL_PAGES.find((l) => l.id === page)!.label;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:py-16">
      <button onClick={() => setCurrentPage("landing")} className="mb-8 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      {missingBusinessFields.length > 0 && (
        <div role="alert" className="mb-8 flex gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Site owner: some business details are missing ({missingBusinessFields.join(", ")}). Fill them in
            <code className="mx-1">src/config/business.ts</code> before applying for Razorpay live mode.
          </p>
        </div>
      )}

      <p className="eyebrow">{BUSINESS.brandName}</p>
      <h1 className="mt-3 text-5xl leading-[1.05]">{title}</h1>
      <p className="mt-3 text-sm text-slate-500">Last updated {BUSINESS.lastUpdated}</p>

      <div className="mt-6">
        <Body />
      </div>

      <nav aria-label="Policies" className="mt-14 flex flex-wrap gap-x-5 gap-y-2 border-t border-ink/10 pt-6 text-sm text-slate-500">
        {LEGAL_PAGES.filter((l) => l.id !== page).map((l) => (
          <button key={l.id} onClick={() => setCurrentPage(l.id)} className="hover:text-ink">{l.label}</button>
        ))}
      </nav>
    </div>
  );
};

/** Small footer with policy links, shown on every page except the landing page (which has its own). */
export const SiteFooter: React.FC<{ setCurrentPage: (page: any) => void }> = ({ setCurrentPage }) => (
  <footer className="border-t border-ink/10">
    <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
      <span>© {new Date().getFullYear()} {BUSINESS.brandName}</span>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        {LEGAL_PAGES.map((l) => (
          <button key={l.id} onClick={() => setCurrentPage(l.id)} className="hover:text-ink">{l.label}</button>
        ))}
      </div>
    </div>
  </footer>
);
