# WiiZ website: deployment guide

Use **docker-compose.prod.yml** (Dockerfile.prod, `npm run build:production`, nginx on 80/443, MySQL 8).
`docker-compose.yml` is the testing setup only (port 3000, `build:testing`). Do not use it in production.

Below, `DC` means `docker compose -f docker-compose.prod.yml`. Run every command in the project folder.

## 0. TODAY, before the release: protect the current live site

The code running now lets anyone read server files through `/api/assets/...` and upload files without signing in.
Add these two lines inside the `server { ... }` block that serves wiiz.it (the 443 one) in `nginx/conf.d/default.conf`:

```
if ($request_uri ~* "^[^?]*(\.\.|%2e|%5c|%252)") { return 404; }
if ($uri ~* "^/+api/+media/+upload") { return 403; }
```

Then `docker exec wiiz_nginx nginx -t && docker exec wiiz_nginx nginx -s reload`.
Check: `curl -sI --path-as-is "https://wiiz.it/api/assets/%2e%2e%2fpackage.json"` must return 404.
The second line also stops photo uploads in the CMS. Remove that line once the new release is live.

Assume secrets may already have been read. After the release, change: `JWT_SECRET`, the database passwords,
OAuth client secrets, `DEVELOPER_ACCESS_KEY`, and any other key in `.env`. Check the web server logs for
`/api/assets/` requests containing `%2e` or `..`, and the uploads folders for files you do not recognise.

## Path A: upgrade the existing production server (normal case)

The live database and uploads stay. **Do not import anything from database/devops/.**

1. Find the Compose project name: `docker compose ls` and `docker volume ls`. Volumes are named after the project
   folder. Deploy into the same folder as today, or add `-p <existing name>` to every command. A different name starts
   with an EMPTY database and empty uploads.
2. Back up the database, files and current code:
   ```
   docker exec wiiz_mysql sh -c 'exec mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" --single-transaction --no-tablespaces wizz_db' > backup_$(date +%F).sql
   docker cp wiiz_nextjs:/app/assets ./backup_assets
   docker cp wiiz_nextjs:/app/public/uploads ./backup_uploads
   cp -a . ../wiiz_code_backup_$(date +%F)
   ```
3. Copy the new code over. Keep the server's own `.env` and `certbot/`. Compare `nginx/conf.d` before replacing it
   (the new default.conf only adds `server_tokens off;`).
4. Check `.env`:
   - `JWT_SECRET` must be set (long random value). Without it the code falls back to a public default.
   - `ADMIN_SESSION_SECRET` (new, required, 32+ characters: `openssl rand -hex 32`). Without it CMS sign-in is refused.
   - `DEVELOPER_ACCESS_KEY` (new, 24+ characters) to open Admin > Enquiries and Tables and APIs.
   - `NEXT_PUBLIC_GA_MEASUREMENT_ID` and all other `NEXT_PUBLIC_*` values are read at BUILD time.
5. Run the new database scripts (safe on the live database):
   ```
   for f in database/migrations/2026122[89]*.sql; do
     echo $f
     docker exec -i wiiz_mysql sh -c 'exec mysql -uroot -p"$MYSQL_ROOT_PASSWORD" --default-character-set=utf8mb4 wizz_db' < $f || break
   done
   ```
6. Build first, then switch over (the old site keeps running while it builds):
   ```
   DC config -q
   DC build nextjs
   DC up -d nextjs
   docker exec wiiz_nginx nginx -t && docker exec wiiz_nginx nginx -s reload
   ```
   Do not restart nginx or `estrel_web` unnecessarily: the same nginx serves estrel.ai.
7. `DC logs --tail 100 nextjs` should show no database errors. On the first visits the site adds the new
   solutions, connectors, Vision and Mission content itself.

## Path B: a new, empty server

1. Create `.env` from `.env.example`, taking the live values from the current production `.env`.
   `MYSQL_DATABASE=wizz_db`, `MYSQL_USER=wizz_db_user`. Set new strong database passwords: `DB_PASSWORD` and
   `DB_ROOT_PASSWORD`, and make `MYSQL_PASSWORD` the same as `DB_PASSWORD`.
2. `DC up -d mysql` and wait until `docker ps` shows it healthy.
3. Load the schema (all tables), then the CMS data:
   ```
   for f in database/devops/01_schema.sql database/devops/02_cms_data.sql; do
     echo $f
     docker exec -i wiiz_mysql sh -c 'exec mysql -uroot -p"$MYSQL_ROOT_PASSWORD" --default-character-set=utf8mb4 wizz_db' < $f || break
   done
   ```
   Load them once, into an empty database.
4. `DC up -d --build nextjs`. Images in `assets/` are copied into the uploads volume on first start.
5. nginx needs certificates for wiiz.it and estrel.ai in /etc/letsencrypt, and an `estrel_web` container for
   estrel.ai. Issue or copy the certificates first. If estrel.ai is not hosted here, remove `nginx/conf.d/estrel.conf`.
6. `DC up -d nginx certbot`

**Accounts are not in this package.** `users`, `oauth_sessions`, `subscription_history` and `cookie_consent_events`
are created empty. If this server replaces the old one, move the whole database from the live server instead.

## Changing the database passwords on an existing server

The values in `.env` only apply when a database is first created. On a running one, change them in MySQL first:
```
docker exec -it wiiz_mysql mysql -uroot -p
ALTER USER 'wizz_db_user'@'%' IDENTIFIED BY '<new password>';
ALTER USER 'root'@'localhost' IDENTIFIED BY '<new root password>';
ALTER USER 'root'@'%' IDENTIFIED BY '<new root password>';
```
(skip the last line if that account does not exist). Then set `DB_PASSWORD`, `MYSQL_PASSWORD` and
`DB_ROOT_PASSWORD` in `.env` and run `DC up -d`.

## Checks after going live

- Home, Platform, Solutions, About, Partner, Pricing, Contact, Blog and Sign up open on laptop and phone.
- `/api/assets/%2e%2e%2fpackage.json` returns 404; an upload to `/api/media/upload/team` without signing in returns 401.
- CMS sign-in works, an edit appears on the website, and a team photo uploads.
- Pricing loads plans. On staging test sign-up, free to monthly, free to annual and monthly to annual.
- The Login menu and pricing "login" links open the production hub.

## Roll back

Restore the code folder backup and run `DC up -d --build nextjs`, keeping the nginx lines from section 0
(the old code has the security holes). The new tables do not affect the old code.
If content must go back too, restore the database backup from step A2.

## Never

`docker compose down -v` (it deletes the database and uploads).
