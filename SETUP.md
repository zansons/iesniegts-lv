# Iesniegts klienta portāls: setup (v1)

Built on branch `portal-v1` to the same level as the Piešķirts portal (pieskirts-lv, live since 16.12.2026).
**No Supabase project exists for Iesniegts yet.** The earlier `iesniegts-portal` project was deleted on 16.12.2026
to save 10 USD per month. Nothing here has been done on a server. Secrets never go into this repo: they go into
Supabase (function secrets, Vault, Auth SMTP) or /home/box/secrets on the box.

Cost note: the Supabase organisation "Pieskirts" is on Pro. A second project in a Pro organisation costs about
10 USD per month (compute for one Micro instance is included in Pro; each extra project adds its own compute).
Creating it is a payment and needs Žanis's yes. The Pro plan itself is already paid.

## Hosting: GitHub Pages today

iesniegts.lv is served by **GitHub Pages** (legacy build from `main`, CNAME file, HTTPS enforced). Consequences:

| Topic | GitHub Pages | Netlify (as pieskirts.lv) |
|---|---|---|
| `/portals/` pages, JS, CSS | works, static files | works |
| Edge Function CORS | works: CORS is answered by Supabase, `ALLOWED_ORIGINS=https://iesniegts.lv` (independent of the host) | same |
| `_headers` (CSP, HSTS, X-Frame-Options, noindex) | **ignored**, served as a plain file | applied |
| Build step (tools/netlify-build.sh writes config.js from env vars) | **none**: committed `portals/config.js` is served as is | applied |
| CSP | `<meta http-equiv="Content-Security-Policy">` in index/en/ru and portals/index.html (already present before this branch, extended with the Supabase host placeholder) | header + meta |
| Clickjacking (frame-ancestors, X-Frame-Options) | not possible in a meta tag; `/portals/` loads `portals/frame-buster.js` instead | header |
| Repo internals (`supabase/`, `bot/`, `tests/`, docs) | publicly downloadable (no secrets in them) | redirected to 404 by netlify.toml |
| Deploy previews for a branch | none (Pages builds `main` only) | yes |

So the portal **can go live on GitHub Pages without any DNS change**, with the limits above (no frame-ancestors header,
no HSTS header, repo internals readable, no preview). Moving iesniegts.lv to Netlify gives full header parity but needs a
DNS change at NIC.lv (apex A 75.2.60.5, www CNAME to the new Netlify site) and Žanis's approval. `_headers`,
`netlify.toml` and `tools/netlify-build.sh` are included for that case. Do not merge to main before the decision:
GitHub Pages publishes `main` immediately, which adds the "Klienta portāls" link (portal shows "not available"
until configured, the form keeps using Web3Forms).

## 0. What you need

- Supabase access to the organisation "Pieskirts" (Levi's management token on the box) and the Supabase CLI.
- Zoho app specific password for info@iesniegts.lv (on the box in /home/box/secrets; never pasted into the repo or a chat).
- On the box: python3 (stdlib only), optional clamav (`clamscan`).

## 1. Create the project (Frankfurt), only after Žanis agrees to the cost

1. New project `iesniegts-portal`, region **Central EU (Frankfurt), eu-central-1**, in the Pro organisation.
2. Note the project ref (`<ref>`), URL `https://<ref>.supabase.co`.
3. API keys: copy the `sb_publishable_...` key (public, goes into portals/config.js) and an `sb_secret_...` key (server only).
4. Data API: exposed schemas **public only**, extra search path `public, extensions`.

## 2. Migrations

```sh
npx supabase link --project-ref <ref>
npx supabase db push     # 20261216000100 schema, 20261216000200 RLS/RPC, 20261216000300 brand_iesniegts
```
Checks: all public tables have RLS on; bucket `case-files` exists and is private; `select count(*) from public.stages;` = 10;
`select distinct template_code from public.requirement_templates;` = tender_espd, tender_full, monitoring.

## 3. Auth

1. Email provider on, "Allow new users to sign up" **off**, OTP length 6, OTP expiry 900 s.
2. Site URL `https://iesniegts.lv/portals/`, redirect URLs `https://iesniegts.lv/portals/`.
3. Custom SMTP: host `smtp.zoho.com`, port 465 (SSL), user `info@iesniegts.lv`, Zoho app specific password,
   sender `Iesniegts`. (iesniegts.lv is a free Zoho organisation; pieskirts uses smtppro.zoho.com because it is paid.)
4. Templates Magic Link, Confirm signup, Invite, Change email: subject "Jūsu ieejas kods Iesniegts klienta portālā",
   body from supabase/templates/login_code.html. **No link and no `{{ .TokenHash }}`**: with a link Supabase sent the
   default English template on Piešķirts.

## 4. Edge Functions

| Name | Value |
|---|---|
| ALLOWED_ORIGINS | `https://iesniegts.lv` (add `https://www.iesniegts.lv` only if www is served without redirect) |
| CRON_SECRET | random 48 chars (same value in Vault) |
| IP_HASH_SALT | random 48 chars |
| SMTP_HOST / SMTP_PORT | `smtp.zoho.com` / `465` |
| SMTP_USER / MAIL_FROM / INTERNAL_NOTIFY_EMAIL | `info@iesniegts.lv` |
| SMTP_PASS | Zoho app specific password for info@iesniegts.lv |

```sh
npx supabase functions deploy submit-intake request-login bot-api send-mail retention
```

## 5. Scheduled jobs

Enable pg_cron and pg_net, run supabase/sql/schedule_jobs.sql with the project URL and CRON_SECRET filled in the editor only.

## 6. Site config (GitHub Pages: committed files)

```sh
python3 tools/inject-csp.py <ref> sb_publishable_...   # writes portals/config.js and the host into the meta CSP tags
```
On Netlify instead: set `PORTAL_SUPABASE_URL` and `PORTAL_SUPABASE_PUBLISHABLE_KEY`, and still run inject-csp.py for the meta tags
(a meta CSP and a header CSP are both enforced).

## 7. Bot key and the box

1. Create the bot key, store it in `/home/box/secrets/portal_iesniegts.json` (`{"url": ..., "key": ...}`, chmod 600),
   insert its SHA-256 into `bot_keys` as `iesniegts`. Check `python3 bot/portal_cli.py --brand iesniegts health`.
2. The scripts in /workspace/portal/box already support `--brand iesniegts` (clients root /workspace/iepirkumi/clients,
   mailbox iesniegts).
3. Add to /workspace/mail/poller/run_loop.sh next to the pieskirts line:
   `python3 /workspace/portal/box/portal_sync.py --brand iesniegts --notify outbox`. Check that the iesniegts mailbox
   router treats `[PORTĀLS]` subjects as portal_intake / portal_upload and that auto_ack ignores them.

## 8. Smoke test (test data only)

Only `[TESTS-LEVI]` company names and zanis.peiners@gmail.com. Submit the landing form, check submit-intake, the Latvian
login code and verifyOtp, the privacy pages, then delete every test row.

## 9. Local testing

```sh
tests/run_db_tests.sh                          # migrations 1 to 3 (Iesniegts brand) + RLS/RPC checks
tests/run_e2e.sh                               # API end to end, browser test, persona test
deno test --allow-all tests/eligibility_iesniegts_test.ts
python3 tools/check_dashes.py
```
The browser tests serve the site **without** response headers (like GitHub Pages) and rely on the meta CSP.

## 10. Rollback

- `python3 tools/inject-csp.py --off` and commit: the form returns to Web3Forms only, /portals/ shows "not available".
- Or revert the merge commit on main.
