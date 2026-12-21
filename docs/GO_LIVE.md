# Going live on sanchezproservices.com (no staging)

Owner decision (Dec 2026): the old Firebase site is not functional, so the new site goes straight to the live domain,
and afterwards every merge to `main` deploys automatically. Firebase data and Google resources are left untouched.

Never paste passwords or keys into chat, GitHub issues or email — type them only into hPanel, Stripe, GitHub secrets
or the server config file.

## Part A — prepare (the live site does not change)

1. **Database** — hPanel → Websites → *sanchezproservices.com* Dashboard → Databases → **Management** →
   create a database and user (e.g. `u964192992_sanchez` / `u964192992_sanchez`) with a strong password kept in a
   password manager.
2. **Mailbox** — hPanel → **Emails** → Email accounts → create `bookings@sanchezproservices.com` (password in the
   password manager). Enable SPF/DKIM if hPanel offers it.
3. **Stripe (live mode)** — Developers → API keys → Secret key (reveal; it goes only into the server config).
   Developers → Webhooks → Add endpoint `https://sanchezproservices.com/api/stripe/webhook` with events
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.expired`,
   `charge.refunded` → copy its signing secret (`whsec_…`).
4. **Website files** come from Hostinger Git (hPanel → Advanced → Git, branch `deploy`, path `/`), which GitHub
   rebuilds on every merge to `main`. Click **Deploy** there after a merge (or set up its auto-deployment webhook).
5. **Install the backend** (first run only creates the config template; nothing else changes):
   `curl -fsSL -o ~/sanchez-release.tar.gz https://github.com/Jessabel-Art/Sanchez-Services/releases/download/live-build/sanchez-release.tar.gz && rm -rf ~/ss-release && mkdir ~/ss-release && tar -xzf ~/sanchez-release.tar.gz -C ~/ss-release && bash ~/ss-release/install.sh --domain sanchezproservices.com --production`
   Because public_html is a Hostinger Git checkout, the installer installs only the PHP app (`~/ss-app`) and never
   touches the website files.
6. **Fill in the config** over SSH: `nano ~/ss-app/config/config.php` — database, Stripe live key + webhook secret,
   mailbox, and `app.key` (generate with `php -r "echo base64_encode(random_bytes(32)), PHP_EOL;"`).

## Part B — go live (about 10 minutes)

7. **Second installer run** (same command as step 5). It backs up the previous app to `~/ss-backups/`, installs the
   app, creates the database tables and checks `https://sanchezproservices.com/api/health`; if the check fails it
   restores the previous app by itself.
8. **Cron** — hPanel → Advanced → **Cron Jobs** → every 5 minutes:
   `/opt/alt/php82/usr/bin/php /home/u964192992/ss-app/bin/job.php due`
9. **Owner account** — sign up on the site with the owner email, then over SSH:
   `/opt/alt/php82/usr/bin/php ~/ss-app/bin/set-role.php <owner email> owner` and sign in again.
10. **Status report** — `/opt/alt/php82/usr/bin/php ~/ss-app/bin/staging-check.php --send-email=<owner email>`
    (works for production too; every line should be PASS or INFO).
11. **Live test** — book a cleaning with a real card, confirm the emails, then refund it from Admin → Payments.

Rollback at any time: `bash ~/ss-release/install.sh --rollback --domain sanchezproservices.com --production`
(newest backup) or `--rollback --to <timestamp>`; the first backup in `~/ss-backups/` is the old site and is never pruned.

## Part C — automatic deploys from `main`

12. In PowerShell create a key used only by GitHub: `ssh-keygen -t ed25519 -f $HOME\.ssh\sanchez_deploy -N '""'`
    → add the **.pub** contents in hPanel → Advanced → SSH Access → SSH keys.
13. GitHub → Settings → Secrets and variables → Actions:
    - Secret `HOSTINGER_SSH_KEY` = contents of `sanchez_deploy` (the private file)
    - Variables `HOSTINGER_HOST=212.1.209.149`, `HOSTINGER_PORT=65002`, `HOSTINGER_USER=u964192992`,
      `PHP_BACKEND_READY=true`
14. Actions → "Deploy to live site" → **Run workflow** once to confirm. From then on every merge to `main` deploys,
    with the same backup / health check / automatic rollback.

## Part D — bring over the Firebase data (any time after go-live)

15. Google Cloud Shell (read-only export of Firestore + Auth users) → copy to the server.
16. `php ~/ss-app/bin/import-firestore.php --dir=<export> --merge-into-live` (dry run, read the report), then add
    `--apply`, then `php ~/ss-app/bin/validate-import.php --dir=<export>`. People who already signed up on the new site
    with the same email get their Firebase history linked to that account. Passwords: decision D1.
