# SETUP.md — putting Sri Ganesh Electricals on Vercel (plain language)

You do **not** need to write any code. Follow the steps in order. Each step says exactly what to click.
Keep a notepad open: you will copy a few secret values from one website into another.

---

## What you need before you start (all free)

| Service | What it is for | Where |
|---|---|---|
| GitHub | holds the website files | github.com |
| Vercel (Hobby plan) | runs the website | vercel.com |
| MongoDB Atlas (free M0) | remembers synced products, private prices, who is approved | mongodb.com/atlas |
| Clerk (free) | customer sign-in | clerk.com |
| Google Cloud (free) | lets the website read your product Google Sheet | console.cloud.google.com |

---

## Step 1 — Put the files on GitHub

In the Emergent chat box use **Save to GitHub**. This creates a GitHub repository with the whole website.

## Step 2 — Database (MongoDB Atlas)

1. Create a free account → **Create** a free **M0** cluster (pick Mumbai region).
2. **Database Access** → *Add New Database User* → choose a username and password → save them in your notepad.
3. **Network Access** → *Add IP Address* → **Allow access from anywhere** (`0.0.0.0/0`). Vercel has no fixed address, so this is required.
4. **Database** → *Connect* → *Drivers* → copy the long link that starts with `mongodb+srv://`. Replace `<password>` in it with your password.
   - This long link is your **MONGO_URL**.
   - Your **DB_NAME** can simply be `sri_ganesh_catalog`.

## Step 3 — Google Sheet reader (Service Account)

1. Go to console.cloud.google.com → create a project (any name).
2. **APIs & Services → Library** → search **Google Sheets API** → **Enable**.
3. **IAM & Admin → Service Accounts → Create service account** → name it `catalog-reader` → Done.
4. Open the new service account → **Keys** → *Add key* → *Create new key* → **JSON**. A file downloads.
5. Open that file in Notepad. You need two values from it:
   - `client_email` → this is **GOOGLE_SERVICE_ACCOUNT_EMAIL**
   - `private_key` → the very long text from `-----BEGIN PRIVATE KEY-----` to `-----END PRIVATE KEY-----`. This is **GOOGLE_PRIVATE_KEY**.
   - Do **not** use `private_key_id` — it is a short code and will not work.
6. Open your product Google Sheet → **Share** → paste the `client_email` → role **Viewer** → Send.
7. The Sheet link looks like `docs.google.com/spreadsheets/d/XXXXXXXX/edit`. The `XXXXXXXX` part is **GOOGLE_CATALOG_SHEET_ID**.
8. Check the tabs and columns match `SHEET-GUIDE.md` (10 tabs, row 1 = column names).

## Step 4 — Sign-in (Clerk)

1. clerk.com → create an application (turn on **Email** and **Google**).
2. **API Keys** page → copy the *Publishable key* (**CLERK_PUBLISHABLE_KEY**) and *Secret key* (**CLERK_SECRET_KEY**).
3. Later (Step 7) add your website address in Clerk under **Domains** if it asks.

## Step 5 — Create the Vercel project

1. vercel.com → **Add New → Project** → pick your GitHub repository → **Import**.
2. Framework shows **Next.js** — leave everything else as it is.
3. Open **Environment Variables** and add these (copy the names exactly; values come from the steps above):

| Name | Value |
|---|---|
| `NEXT_PUBLIC_BASE_URL` | your site address, e.g. `https://sriganeshelectricals.in` (use the `.vercel.app` address first if you have no domain yet) |
| `NEXT_PUBLIC_SITE_URL` | same as above |
| `MONGO_URL` | from Step 2 |
| `DB_NAME` | `sri_ganesh_catalog` |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | from Step 3 |
| `GOOGLE_PRIVATE_KEY` | from Step 3 (paste the whole key exactly as it is in the file) |
| `GOOGLE_CATALOG_SHEET_ID` | from Step 3 |
| `CRON_SECRET` | any random password of 16+ letters/numbers (make one up; this protects the daily sync) |
| `CLERK_PUBLISHABLE_KEY` | from Step 4 |
| `CLERK_SECRET_KEY` | from Step 4 |
| `CLERK_DISABLE_PROXY` | `1` |
| `ADMIN_EMAIL` | `ganeshelectricals9@gmail.com,ganeshelectricals576213@gmail.com,thilakaraja9@gmail.com` |

   Optional (only if you want them): `GOOGLE_SHEETS_ID` and `GOOGLE_SHEETS_RANGE` (enquiry log sheet), `NEXT_PUBLIC_BUSINESS_PHONE`, `NEXT_PUBLIC_WHATSAPP_NUMBER`.

4. Click **Deploy**. Wait for the green “Congratulations” screen.

## Step 6 — The daily automatic sync (nothing to switch on)

The file `vercel.json` already contains **one** daily job that runs at about 6:00 AM India time.

- In Vercel open your project → **Settings → Cron Jobs**. You should see `/api/cron/sync-catalog`. If it says “disabled”, enable it.
- Vercel's free plan runs a daily job at some point within that hour — that is normal.
- It only works if `CRON_SECRET` was added **before** the deploy. If you add it later, press **Redeploy**.

## Step 7 — Your own web address (optional)

Vercel → **Settings → Domains** → add your domain and follow the two DNS lines it shows at your domain seller.
Then change `NEXT_PUBLIC_BASE_URL` and `NEXT_PUBLIC_SITE_URL` to the real address and press **Redeploy**.
If Clerk asks for the domain, add it in Clerk → **Domains**.

## Step 8 — First start (2 minutes)

1. Open your website → **Sign in** → **Sign up** using one of the three admin emails (confirm the email code).
2. Open `your-site/admin` → press **Sync now**. You should see the number of products loaded.
3. Open the shop — products from your Sheet are now live.

## Everyday use

- **Change a product or price:** edit the Google Sheet. It appears on the site after the next sync (press **Sync now** in Admin for instant update, otherwise within a day) and within about a minute after that.
- **Delete a product:** delete its row in the Sheet and sync. It disappears from the website.
- **Approve a customer:** Admin → *Customers & access* → set the person to **Approved**. Only approved customers (and admins) can see prices and use the quotation cart.
- **Pumps:** fill the *Domestic Pumps* tab columns `phase, type, hp, head_meters, delivery_pipe_size, suction_pipe_size`; they power the **Pump Selector** page.

## If something looks wrong

| What you see | What to do |
|---|---|
| Admin says “Service-account key is invalid” | `GOOGLE_PRIVATE_KEY` is wrong. Paste the full `private_key` (not `private_key_id`) and redeploy. |
| Admin says Sheet “not found” / “permission” | Share the Sheet with the service-account email as Viewer; check `GOOGLE_CATALOG_SHEET_ID`. |
| Site shows sample products | The Sheet has not been synced yet — press **Sync now**. |
| Nobody can sign in | Check both Clerk keys; set `CLERK_DISABLE_PROXY` = `1`; redeploy. |
| Prices show “Sign in to see price” for everyone | Normal for guests. Sign in with an approved account or an admin account. |
| Daily sync never runs | `CRON_SECRET` missing or shorter than 16 characters — add it, then Redeploy. |

## Checklist of manual steps (summary)

1. Save to GitHub · 2. Atlas cluster + user + allow all IPs · 3. Google Sheets API + service account + share Sheet · 4. Clerk app · 5. Vercel import + 12 environment variables + Deploy · 6. Check *Settings → Cron Jobs* shows 1 job · 7. (Optional) domain + update the two site-address variables · 8. Sign up as admin, open `/admin`, press **Sync now**.
