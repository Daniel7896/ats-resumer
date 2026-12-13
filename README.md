# ATS Resumer

ATS Resumer checks how well a resume matches a job description and rewrites it to pass Applicant Tracking Systems.

A signed-in user uploads a PDF or DOCX resume and pastes a job description. The app returns:

- an ATS match score from 0 to 100
- the job's keywords that the resume already has, and the ones it is missing
- feedback on the summary, experience and skills sections
- a rewritten, ATS-friendly resume in Markdown that can be edited, copied, printed to PDF or downloaded

Every report is saved to the user's History, which can be searched and reopened.

## Pricing: credit packs

One analysis uses one credit. Credits are bought once and never expire. There is no subscription.

| Pack           | Credits | Price |
|----------------|---------|-------|
| Free on signup | 3       | ₹0    |
| Starter        | 10      | ₹99   |
| Pro            | 40      | ₹249  |

Prices and pack sizes live in the `credit_packs` table, and the signup bonus in the `signup_credits` row of `credit_settings`. Change them there; the Pricing page and the payment functions both read from those tables, and the browser never sends a price.

How credits move:

- `analyze-resume` takes one credit with `consume_credit()` before calling Gemini. The `UPDATE ... WHERE credits > 0` is atomic, so parallel requests can't overspend. If the analysis fails for any reason the credit is given back with `refund_credit()`.
- `verify-payment` checks the Razorpay signature (HMAC-SHA256, constant-time compare), then calls `complete_credit_purchase()`, which locks the order row, marks it paid and adds the pack's credits in one transaction. Replaying the same payment adds nothing.
- Every change is written to `credit_transactions` (signup bonus, purchase, analysis, refund, migration, adjustment) together with the balance after it. Users can read their own rows; only the edge functions can write.
- To give someone credits by hand, run `select grant_credits('<user id>', 5, 'adjustment', null, 'reason');` in the SQL editor.

Accounts that existed before the switch kept their unused scans for the current month as credits (or got the signup bonus, whichever was larger).

## Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS 4. Resumes are parsed in the browser with `pdfjs-dist` and `mammoth`.
- **Backend:** Supabase (email/password auth, Postgres with row-level security, Deno edge functions).
- **AI:** Google Gemini 2.5 Flash, called only from the `analyze-resume` edge function.
- **Hosting:** Vercel for the frontend.

```
src/
  pages/            Landing, Auth, Welcome, Dashboard, Results, History, Pricing
  context/          AuthContext (session, profile, credit balance)
  utils/            fileParser (PDF/DOCX to text), resumeMarkdown (normalise + render)
supabase/
  migrations/       schema, RLS policies, credit functions
  functions/
    analyze-resume          takes a credit, Gemini call, score correction, saves history
    create-razorpay-order   creates an order for a credit pack at its server-side price
    verify-payment          checks the Razorpay signature, adds the credits
tests/              unit tests (node:test)
```

## Local setup

1. `npm install`
2. Copy `.env.example` to `.env` and fill in your Supabase URL and **anon public** key. Never put the `service_role` key in a `VITE_` variable: those values are shipped to every visitor's browser. The app refuses to start if it detects one.
3. Apply the database migrations: `supabase db push`
4. Set the edge function secrets and deploy the functions:
   ```
   supabase secrets set GEMINI_API_KEY=... RAZORPAY_KEY_ID=... RAZORPAY_KEY_SECRET=...
   supabase functions deploy analyze-resume create-razorpay-order verify-payment
   ```
   For a local sandbox without Razorpay keys, also set `ENVIRONMENT=development` to allow mock payments.
5. `npm run dev`

## Scripts

| Command            | What it does                                                        |
|--------------------|---------------------------------------------------------------------|
| `npm run dev`      | Start the Vite dev server                                           |
| `npm run build`    | Type-check and build for production                                |
| `npm run lint`     | Run oxlint                                                          |
| `npm test`         | Run the unit tests                                                  |
| `npm run test:ats` | Score sample resumes against the deployed function (needs a login)  |

CI runs lint, tests and the build on every pull request.
