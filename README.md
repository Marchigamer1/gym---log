# Gym log

Your MyFit workout tracker as its own app. The phone logs workouts, the laptop shows progress and history, and your phone gets a reminder at 7:00 and at midnight (Monday to Friday).

It runs on two free services you own:

- **GitHub Pages** hosts the app (the files in this folder).
- **Supabase** holds your account and workouts, syncs phone and laptop, and sends the reminders.

Setup takes about 20 minutes and only needs a web browser. Keep the file **`gym-log-PRIVATE-keys.txt`** (sent separately) next to you: it has the secret values for steps 5 and 6. **Never upload that file to GitHub.**

---

## 1. Create the Supabase project

1. Sign up at [supabase.com](https://supabase.com) (free plan) and click **New project**.
2. Name it `gym-log`, set a database password (save it somewhere), pick a region in Europe, and create it. Wait a minute until it's ready.

## 2. Create the database

1. In the left menu open **SQL Editor** → **New query**.
2. Open `supabase/setup.sql` from this folder, copy everything, paste it in and click **Run**. It should say "Success".

## 3. Put your project keys into the app

1. Go to **Project Settings** → **API Keys** and copy the **Publishable key** (`sb_publishable_…`). If your project only shows legacy keys, use the **anon public** key instead.
2. Copy your **Project URL** (Project Settings → **Data API**, or the **Connect** button at the top). It looks like `https://abcdefgh.supabase.co`.
3. Open `config.js` in a text editor and replace `https://YOUR-PROJECT-REF.supabase.co` with the Project URL and `YOUR-ANON-PUBLIC-KEY` with the publishable key. Save.

You never need the **secret key** (`sb_secret_…`): the reminder function gets it from Supabase automatically. Don't paste it anywhere or share it.

These two values are meant to be public: your data is protected by your login, and nobody can read another account's workouts.

## 4. Sign-in settings

1. Go to **Authentication** → **Sign In / Providers** → **Email**.
2. Turn **off** "Confirm email", then save. (That way you can sign in straight away without a confirmation email.)

## 5. Add the reminder function

1. Go to **Edge Functions** → **Deploy a new function** → **Via Editor**.
2. Name it exactly `notify`.
3. Delete the example code, paste everything from `supabase/functions/notify/index.ts`, and click **Deploy**.
4. Open the function's settings and turn **off** "Verify JWT" / "Enforce JWT verification", then save. (The function checks its own secret and your login instead.)
5. Go to **Edge Functions** → **Secrets** and add these four, copying the values from `gym-log-PRIVATE-keys.txt`:
   - `VAPID_PUBLIC_KEY`
   - `VAPID_PRIVATE_KEY`
   - `VAPID_SUBJECT` (`mailto:` followed by your email)
   - `CRON_SECRET`

## 6. Schedule the hourly check

1. **SQL Editor** → **New query**.
2. Paste `supabase/schedule.sql`, then replace `YOUR-PROJECT-REF` with the part of your Project URL between `https://` and `.supabase.co`, and `YOUR-CRON-SECRET` with the `CRON_SECRET` from the private keys file.
3. Click **Run**.

It runs every hour; the function itself decides when it's 7:00 or midnight in your time zone, so summer time is handled.

## 7. Put the app online with GitHub Pages

1. Sign in at [github.com](https://github.com) and create a **new repository** called `gym-log` (Public, no README).
2. Click **uploading an existing file** and drag in everything from this folder: `index.html`, `config.js` (with your values from step 3), `manifest.webmanifest`, `sw.js`, the `icons` folder and this README. The `supabase` folder is optional. **Not** the private keys file.
3. Click **Commit changes**.
4. Go to the repository's **Settings** → **Pages**, set **Source** to "Deploy from a branch", branch `main`, folder `/ (root)`, and **Save**.
5. After a minute the page shows your app's address, like `https://your-name.github.io/gym-log/`.

## 8. Install it

**Phone**

- **iPhone** (iOS 16.4 or newer): open the address in **Safari** → **Share** → **Add to Home Screen**. Open Gym log from the home screen. Reminders only work from the home-screen app.
- **Android**: open the address in **Chrome** → menu (⋮) → **Install app** / **Add to Home screen**.

Then in the app: **Create account** with your email and a password → **Settings** → **Turn on reminders** → allow notifications → **Send a test**. A "Gym log test" notification should arrive within a few seconds.

**Laptop**

Open the same address in **Chrome** or **Edge**, click the install icon at the right end of the address bar (or menu → **Install Gym log**), and sign in with the same account. The laptop opens on Progress; the phone only logs.

## 9. Lock it down (optional, recommended)

Once both devices are signed in: **Authentication** → **Sign In / Providers** → turn **off** "Allow new users to sign up". Nobody else can then create an account on your project.

---

## Changing things later

- **Edit the app**: change a file on GitHub (open it → pencil icon → commit). Devices pick up the new version the next time the app is opened twice (once to download, once to use it).
- **If the app doesn't update**: increase the number in `const CACHE = 'gymlog-v1'` in `sw.js` (to `gymlog-v2`, and so on).
- **Reminder times or days**: in `supabase/functions/notify/index.ts`, `t.hour === 7` is the morning reminder, `t.hour === 0` is midnight, and `SESSIONS` lists the days that get reminders. Redeploy the function after changing it.

## If something doesn't work

| Problem | Fix |
|---|---|
| "Add your Supabase URL and key to config.js first" | Step 3 values missing or `config.js` not uploaded. |
| Can't create an account / "Email not confirmed" | Turn off "Confirm email" (step 4). |
| "Send a test" says *not signed in* or *unauthorized* | "Verify JWT" is still on for the function (step 5.4). |
| Test says *the push service refused it* | A VAPID secret is wrong or missing (step 5.5). |
| No "Turn on reminders" button on iPhone | Open the app from the home screen, not from Safari. |
| Test works but no 7:00 reminder | Check step 6. In Supabase, **Integrations → Cron** (or **Database → Cron Jobs**) shows whether `gym-log-reminders` ran. Under **Edge Functions → notify → Logs** you can see each run. |
| Status says "Offline — will sync later" | Normal without signal; it syncs by itself when you're back online. |

## What's in this folder

| File | What it is |
|---|---|
| `index.html` | The app |
| `config.js` | Your Supabase project address and public keys |
| `manifest.webmanifest`, `icons/` | Name and icons for installing |
| `sw.js` | Lets the app open offline and show notifications |
| `supabase/setup.sql` | Database tables and security rules |
| `supabase/schedule.sql` | Hourly reminder check |
| `supabase/functions/notify/index.ts` | Sends the 7:00 and midnight reminders |
