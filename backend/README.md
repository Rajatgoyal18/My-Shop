ZShop backend

Setup:

1. Copy `.env.example` to `.env` and fill in the values.
2. Run `npm install` in `backend`.
3. Run `node create_admin.js` to create the initial admin account.
4. Run `node server.js` or `npm run dev`.

Notes:
- Admin user: use `ADMIN_EMAIL` and `ADMIN_PASSWORD` env vars to create an initial admin account.
- Product images are stored locally in `backend/uploads`.
