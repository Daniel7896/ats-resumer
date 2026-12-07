# ATS Resumer

ATS Resumer checks how well a resume matches a job description and rewrites it to pass Applicant Tracking Systems.

A signed-in user uploads a PDF or DOCX resume and pastes a job description. The app returns:

- an ATS match score from 0 to 100
- the job's keywords that the resume already has, and the ones it is missing
- feedback on the summary, experience and skills sections
- a rewritten, ATS-friendly resume in Markdown that can be edited, copied, printed to PDF or downloaded

Every report is saved to the user's History, which can be searched and reopened.

## Plans

| Plan     | Analyses per month | Price             |
|----------|--------------------|-------------------|
| Free     | 5                  | ₹0                |
| Standard | 25                 | ₹299 for 30 days  |
| Premium  | 50                 | ₹599 for 30 days  |

Payments go through Razorpay. Each payment activates the plan for 30 days. Paying again for the same plan before it ends adds 30 days to the end date. When a plan lapses the account returns to Free.

## Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS 4. Resumes are parsed in the browser with `pdfjs-dist` and `mammoth`.
- **Backend:** Supabase (email/password auth, Postgres with row-level security, Deno edge functions).
- **AI:** Google Gemini 2.5 Flash, called only from the `analyze-resume` edge function.
- **Hosting:** Vercel for the frontend.

```
src/
  pages/            Landing, Auth, Welcome, Dashboard, Results, History, Pricing
  context/          AuthContext (session, profile, monthly usage)
  utils/            fileParser (PDF/DOCX to text), resumeMarkdown (normalise + render)
supabase/
  migrations/       schema, RLS policies, quota functions
  functions/
    analyze-resume          quota check, Gemini call, score correction, saves history
    create-razorpay-order   creates an order from the server-side price
    verify-payment          checks the Razorpay signature, activates the plan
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
