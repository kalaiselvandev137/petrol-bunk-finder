# Going live — checklist

1. **Server packages**: Node 20+, MongoDB 7 (or Atlas), Nginx, `npm i -g pm2`, `mongodb-database-tools` (for backups).
2. **Backend**
   ```
   cd backend && npm install --omit=dev
   cp .env.example .env   # fill in values (below)
   pm2 start ecosystem.config.cjs && pm2 save && pm2 startup
   ```
3. **Frontend**: set `VITE_API_URL=https://api.work.example.com` in `.env`, run `npm run build`, copy `dist/` to `/var/www/petromoney`.
4. **Nginx + HTTPS**: use `deploy/nginx.conf`, then `sudo certbot --nginx -d …`. Camera, GPS and secure cookies only work on HTTPS.
5. **Backups**: add `deploy/backup.sh` to cron (daily). Test a restore once.
6. **Secrets**: long random `TOKENSECRET`, a fresh Gmail app password, `CORS_ORIGINS=https://work.example.com`.
7. **First login**: `npm run make-superadmin -- you@company.com`, then everybody logs in once — old plain-text passwords are converted to secure hashes automatically on their first login.

## .env reference
```
PORT=5000
NODE_ENV=production
SERVER_NAME=Petromoney Work Track
TOKENSECRET=<64+ random characters>
TOKEN_EXPIRES=7d              # session length (12h, 1d, 30d …)
LOGIN_MAX_FAILS=5             # lock after this many wrong passwords
LOGIN_LOCK_MINUTES=15
EMAIL_USER=you@gmail.com
EMAIL_PASSWORD=<gmail app password>
CORS_ORIGINS=https://work.example.com
```
