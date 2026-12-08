# OpenHumanTwin prototype

An educational computational physiology demonstration built with React, TypeScript, Vite, Recharts, Open Anatomy 3D, React Three Fiber and Supabase Auth.

## What's included
- Interactive full-body anatomical viewer with selectable cardiovascular and respiratory structures.
- A live 3D organ inset: heart pulsation follows the model heart-rate value; lung expansion follows respiratory rate and tidal-volume settings; diaphragm motion follows the breathing cycle.
- Automatic rule-based explanations that update when heart rate, stroke volume, blood pressure, respiratory rate or tidal volume changes. These are not AI-generated responses.
- Simplified cardiac-output and minute-ventilation calculations, activity scenarios, graphs and account-specific local profile storage.
- Supabase email/password authentication when configured, with a clearly labelled local demo mode otherwise.

The live organ inset is an educational animation. It does not simulate detailed cardiac electrophysiology, blood flow, lung tissue mechanics, oxygen transfer or carbon-dioxide exchange. The full-body anatomy viewer is provided separately by Open Anatomy 3D.

## Requirements
- Node.js 20.19+ or 22.12+
- npm

## Run locally
```bash
npm install
npm run dev
```
Open the local URL printed by Vite (usually http://localhost:5173).

## Login and remembered accounts
The app uses Supabase email/password authentication when configured. Supabase Auth persists the login session in the browser and restores it on the next visit. Each signed-in account's demo physiology parameters are stored separately in that browser's local storage.

1. Create a free project at https://supabase.com.
2. In Supabase, open Project Settings → API and copy the Project URL and publishable/anon key.
3. Copy `.env.example` to `.env` and fill in the two values:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. In Supabase Authentication → URL Configuration, add your local URL (for example `http://localhost:5173`) and your deployed website URL to the allowed redirect/site URLs.
5. Restart the Vite server after editing `.env`.

If Supabase is not configured, the sign-in screen offers a clearly labelled local demo sign-in. That only remembers a demo email on the same browser; it is not secure authentication and does not create real accounts. Use Supabase for a real deployment.

## Production build
```bash
npm run build
npm run preview
```

## Deploy to Vercel
1. Push this folder to a GitHub repository.
2. Import the repository at https://vercel.com/new.
3. Build command: `npm run build`
4. Output directory: `dist`
5. Add the same `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` environment variables in Vercel Project Settings → Environment Variables.
6. Add the Vercel production URL to Supabase Authentication → URL Configuration, then deploy.

`vercel.json` includes an SPA rewrite for direct page refreshes.

## Scientific limitations
The cardiovascular and respiratory calculations are simplified educational relationships. Cardiac output is estimated as heart rate × stroke volume; minute ventilation is estimated as respiratory rate × tidal volume. Activity response multipliers are illustrative demo logic, not calibrated or validated physiological models. Reference bands in the explanation panel are general adult resting comparisons, not diagnostic thresholds. The system does not diagnose, recommend treatment or predict an individual's health outcome. Do not use it for clinical decisions.

No real patient data is required. Demo profile parameters are stored locally in the current browser, per signed-in account; they are not yet synchronized between devices.

## Anatomical model attribution
The full-body 3D anatomy viewer is provided by Open Anatomy 3D. Its code is MIT licensed and anatomical models are CC BY 4.0. See https://github.com/MervinR07/open-anatomy-3d.
