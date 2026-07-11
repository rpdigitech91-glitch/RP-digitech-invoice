# RP Digitech — Invoice Generator

An invoice app for RP Digitech, with an optional free Google Sheets backend so
company data isn't lost and is available on every device.

## Deploy the app (Vercel — free)

1. Put this folder on GitHub (github.com/new → create repo → upload these files).
2. Go to vercel.com → sign in with GitHub → "Add New Project" → pick the repo → Deploy.
3. You'll get a live URL like `rp-invoice-app.vercel.app`.
4. On Windows: open that URL in Chrome/Edge → click the install icon (⊕) in the
   address bar → it installs as a normal desktop app.

## Set up Login (Firebase Authentication — free)

This app uses Google's Firebase Authentication for real email/password login
(properly encrypted, industry-standard — not a homemade password check).

1. Go to https://console.firebase.google.com → "Add project" → give it a name
   (e.g. "rp-digitech-invoice") → follow the prompts (you can disable Google
   Analytics for this, not needed) → Create project.
2. In the left sidebar: **Build → Authentication** → "Get started".
3. Under "Sign-in method" tab, click **Email/Password** → toggle it **Enable** → Save.
4. Go to **Project settings** (gear icon, top left) → scroll to "Your apps" →
   click the **</> (Web)** icon to register a new web app → give it any nickname →
   "Register app".
5. Firebase will show a `firebaseConfig` object like:
   ```js
   const firebaseConfig = {
     apiKey: "...",
     authDomain: "...",
     projectId: "...",
     storageBucket: "...",
     messagingSenderId: "...",
     appId: "...",
   };
   ```
   Copy these values into `src/firebase.js` in this project, replacing the
   placeholder values.
6. **Important**: after deploying to Vercel, go back to Firebase Console →
   Authentication → Settings → "Authorized domains" → **Add domain** → paste
   your Vercel URL (e.g. `rp-invoice-app.vercel.app`). Without this step,
   login will fail on the live site (localhost works by default during testing).
7. Push this updated code to GitHub → Vercel redeploys automatically.
8. Open the live app → "Create an account" (any email + password, min 6 chars)
   → you're in. Anyone on your team can be given the same login, or you can
   create separate accounts for each person from the same login screen.

## Set up cloud backup (Google Sheet — separate from login)

## ⚠️ Security update — re-deploy your Apps Script

If you already set up the Google Sheet backend before, you must update it
with the new `Code.gs` (it now checks that requests come from a logged-in
user before touching your data — see "Security" note in that file):

1. Open your Google Sheet → Extensions → Apps Script.
2. Select all the existing code and delete it.
3. Paste in the new `google-apps-script/Code.gs` from this project.
4. In the code, make sure `FIREBASE_API_KEY` matches the `apiKey` value in
   `src/firebase.js`.
5. Save (disk icon).
6. **Important**: Deploy → **Manage deployments** → click the pencil/edit
   icon on your existing deployment → next to "Version" choose **New version**
   → Deploy. (Editing the code alone does NOT update the live URL — you must
   create a new version, otherwise the old, unprotected code keeps running.)
7. The Web app URL stays the same, so you don't need to change anything in
   the app itself.


Without this step, invoices are saved only in the current browser on the
current device — if the browser data is cleared, or you switch devices,
that data is gone. For a company, set up the free Google Sheets backend:

1. Go to sheets.google.com → create a new blank spreadsheet.
   Name it e.g. "RP Digitech Invoice Data".
2. In the sheet: Extensions → Apps Script.
3. Delete the placeholder code, and paste in the entire contents of
   `google-apps-script/Code.gs` (included in this project).
4. Click the save (disk) icon.
5. Click "Deploy" (top right) → "New deployment".
6. Click the gear icon next to "Select type" → choose "Web app".
7. Set:
   - Execute as: **Me**
   - Who has access: **Anyone**
8. Click "Deploy". Google may show an "unverified app" warning since it's
   your own script — click "Advanced" → "Go to project (unsafe)" → Allow.
   This is normal and safe for a script you wrote yourself.
9. Copy the **Web app URL** (it ends in `/exec`).
10. Open the invoice app → "Business Profile" → paste that URL into
    **"Cloud Sync URL"** → Save Profile.

That's it. From now on, every invoice and profile change is saved into
that Google Sheet automatically — you can open the Sheet any time to see
a full raw backup, and the same data will show up if you open the app on
a different device or browser (as long as the same Cloud Sync URL is set
there too).

## Data safety notes

- The Google Sheet lives in your Google Drive — it inherits Google's own
  backups and version history (File → Version history in the Sheet).
- Keep the Sheet private (don't share the edit link publicly); only the
  Apps Script URL needs to be "Anyone can access" for the app to talk to it.
- It's still a good habit to Print/Save-as-PDF important invoices for your
  own records outside the app.
