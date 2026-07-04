# Master Prompt: ATS Resumer UI Refactoring & Redesign

This document serves as the project map and structural explanation. You can copy the **System Instructions & Prompt** section below and paste it into an AI coding assistant to redesign or modify the user interface of this project.

---

## 1. Project Overview & Architecture

**ATS Resumer** is a SaaS web application that parses resume documents, compares them against job descriptions (JDs), uses Gemini to analyze key terms, and rewrites the resume into an ATS-optimized Markdown structure.

### Tech Stack
*   **Frontend**: React 19, TypeScript, Vite.
*   **Styling**: Tailwind CSS v4.0 (configured with CSS `@theme` variables in `src/index.css`).
*   **Database/Backend**: Supabase (Database, Auth, and Edge Functions).
*   **Document Parsing**: Client-side text extraction from PDF and Word (`.docx`) files using `pdfjs-dist` and `mammoth` in `src/utils/fileParser.ts`.

### File Map
```
ATS resume/
├── package.json                   # Dependencies (Tailwind v4, React 19, Lucide icons)
├── index.html                     # Application mounting point
├── vite.config.ts                 # Vite setup with @tailwindcss/vite plugin
├── src/
│   ├── main.tsx                   # Renders <App />
│   ├── App.tsx                    # Main router/guard coordinating pages
│   ├── index.css                  # Tailwind v4 theme configurations & custom animations
│   ├── supabaseClient.ts          # Supabase client initialize
│   ├── context/
│   │   └── AuthContext.tsx        # Manages session, user profiles, and API usage tracking
│   ├── components/
│   │   └── Navbar.tsx             # Global header with logo, page tabs, and auth actions
│   ├── utils/
│   │   └── fileParser.ts          # Client-side PDF/DOCX text extractor
│   └── pages/
│       ├── Landing.tsx            # Landing page with hero section & original vs. rewritten preview
│       ├── Auth.tsx               # Supabase sign-in, registration, and password recovery
│       ├── Welcome.tsx            # Post-registration onboarding questionnaire
│       ├── Dashboard.tsx          # Upload zone & Job Description input
│       ├── Results.tsx            # Match score radial ring, keyword grids, & split preview/editor
│       ├── History.tsx            # Past resume analysis logs fetched from Supabase
│       └── Pricing.tsx            # SaaS subscription tiers
```

---

## 2. Tailwind CSS v4 Theme Details (`src/index.css`)

Tailwind CSS v4 uses an in-CSS theme configuration rather than a JavaScript config file. The custom theme variables configured in `src/index.css` are:

```css
@theme {
  --font-sans: 'Inter', -apple-system, BlinkMacSystemFont, ...;
  --font-display: 'Lora', 'Source Serif 4', Georgia, serif;
  --font-mono: 'IBM Plex Mono', monospace;
  
  --color-ink: #0B2E33;          /* Deep Forest Green/Teal - primary text/headings */
  --color-paper: #F7F5F0;        /* Warm Cream - page background */
  --color-accent: #1A7A6E;       /* Muted Emerald Teal - primary accent & actions */
  --color-flag: #C8590D;         /* Burnt Orange - alerts, missing items, errors */
  --color-body-text: #3D4A47;    /* Slate Gray - body text */
  
  --color-primary: #1a7a6e;
  --color-primary-dark: #0f766e;
  --color-primary-light: #ccfbf1;
  
  --color-slate-900: #0b2e33;
  --color-slate-800: #3d4a47;
  --color-slate-700: #4a5d59;
  --color-slate-100: #e2e8f0;
  --color-slate-50: #f8fafc;
  
  --color-score-green: #1a7a6e;
  --color-score-amber: #c8590d;
  --color-score-red: #c8590d;
}
```

### Existing Utility Classes:
*   `.glass-panel`: Translucent white container with heavy backdrop blur (`backdrop-filter: blur(12px)`) and thin border.
*   `.glass-card`: Slightly more opaque card with subtle shadow.
*   `.progress-shimmer`: Custom shimmering green gradient animation for active loading.
*   `.animate-spin-ring` / `.animate-spin-ring-reverse` / `.animate-orbit`: Math animations for orbital-themed AI analysis load screens.

---

## 3. UI Flow & Page Descriptions

1.  **Landing (`Landing.tsx`)**: Displays a high-contrast serif headline ("Every resume gets scored..."). Features a mockup comparing an orange-tinted "flawed" original resume against a green-themed "calibrated" rewritten version, and lists a 3-step timeline.
2.  **Auth (`Auth.tsx`)**: Form-based container handling logins and sign-ups. Uses clean inputs styled with border states.
3.  **Onboarding (`Welcome.tsx`)**: Appears for first-time logged-in users. Displays a series of steps to capture the user's role, experience level, and target companies.
4.  **Dashboard (`Dashboard.tsx`)**: The action center. Contains a dashed file dropzone supporting PDF/DOCX and a text field to paste the target job description. Triggering analysis launches an orbital overlay that counts progress up to 95% while sliding through ATS optimization tips.
5.  **Results (`Results.tsx`)**: The outputs view divided into three columns:
    *   **Left Column**: Match Score radial gauge, counts of matched/missing terms, and a percentage bar.
    *   **Center Column**: Feedback blocks for summary, experience, and skills sections.
    *   **Right Column**: An interactive Markdown display showing the generated resume. Includes a tab toggle to view the HTML output (rendered via a custom regex-based parser) or edit the raw source.
6.  **History (`History.tsx`)**: Lists previous scans with their scores, matched/missing keywords counts, and creation timestamps, allowing users to reload previous results.
7.  **Pricing (`Pricing.tsx`)**: Subscriptions panel showing tiers (Free, Pro, Unlimited).

---

# 📋 Copy-Paste Prompt to Refactor the UI

Copy the instructions below and send them in a new prompt to initiate the UI transformation.

```markdown
You are an expert Frontend Developer and UI Designer tasked with redesigning the interface of the "ATS Resumer" web application.

### Tech Stack Context:
1. Core: React 19 (TypeScript), Vite.
2. Styling: Tailwind CSS v4.3.1 (with configuration in `src/index.css`).
3. Icons: `lucide-react`.

### Goal:
Transform the visual appearance of the application from its current styled aesthetic into a premium, state-of-the-art interface. The new design must look premium, modern, and highly interactive with smooth animations and transitions.

### Redesign Theme Guidelines:
1. Choose ONE of the following design themes and apply it consistently across all components:
   *   **Theme A: Dark Glassmorphic Cyberpunk** - Sleek deep slate backgrounds, high backdrop-blur values, neon accent highlights (such as cyan/electric-teal or high-saturation emerald), and glow animations.
   *   **Theme B: Modern Clean Editorial** - Refined off-white and warm stone tones, sharp borders, elegant typography scaling (Inter + Playfair Display or serif headings), spacious padding, and high contrast minimal details.
   *   **Theme C: Professional SaaS (Ocean Mint)** - Harmonious dark blue-grays, soft rounded shapes, cool mint and sky-blue gradients, micro-shadows, and smooth hover translations.

2. Ensure all UI interactive states (hover, active, focus, disabled) are fully styled with custom transitions.
3. Replace raw colors with tailormade utility parameters in `src/index.css` under the `@theme` block.

### Key Screens to Refactor:
*   **Navbar (`src/components/Navbar.tsx`)**: Revamp the navigation header. Add glassmorphism, responsive dropdown transitions, and clean user profile badges.
*   **Landing Page (`src/pages/Landing.tsx`)**: Make the hero block look outstanding. Re-layout the comparison column layout (Before vs. After cards) to make it feel premium, using interactive hover elements.
*   **Dashboard (`src/pages/Dashboard.tsx`)**: Re-style the file uploader drop-zone and job description inputs. Provide an updated, visually impressive loading animation during analysis.
*   **Results Page (`src/pages/Results.tsx`)**: Refresh the three-column layout. Enhance the score radial gauge (make it look like a premium dashboard widget), improve the keyword tag chips, and style the resume preview/source markdown editor to feel like a high-end IDE.
*   **History Page (`src/pages/History.tsx`)**: Redesign the logs listing to use a grid of sleek cards or an interactive dashboard log list with filters.
*   **Pricing Page (`src/pages/Pricing.tsx`)**: Design highly detailed pricing cards with hover magnification, highlighted "Popular" badges, and clear feature check grids.

### Verification Steps:
1. Ensure the code compiles cleanly with React 19 and Tailwind v4.
2. Verify all page guard navigation flows in `src/App.tsx` work correctly.
3. Keep all Supabase integrations and file parsing code (`extractText`) functional and untouched.

Please provide a plan of the changes first, then apply them to the codebase file by file.
```
