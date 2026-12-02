# Pizza Palace: MERN Pizza Delivery App

React (Vite) + Node/Express + MongoDB + Razorpay (test mode) + Nodemailer + node-cron.

## Setup
Requirements: Node 18+, MongoDB running locally (or an Atlas URI).

```bash
# 1. Backend
cd server
npm install
cp .env.example .env        # fill in JWT_SECRET, RAZORPAY test keys, SMTP (optional)
npm run seed                # creates inventory, 4 pizzas, and the admin account
npm start                   # http://localhost:5000

# 2. Frontend (new terminal)
cd client
npm install
cp .env.example .env
npm run dev                 # http://localhost:5173
```

- If `SMTP_HOST` is empty, all emails (verification, reset, low-stock) are printed in the server console, so you can click the link from there.
- Admin login: http://localhost:5173/admin/login, with the `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env` (default admin@pizza.test / Admin@12345).
- Razorpay: use TEST keys. In the checkout popup choose Netbanking/UPI/Card test options and click "Success".

## Feature checklist
**User**: registration with email verification, JWT login, forgot/reset password (email link), dashboard with pizza varieties, 4-step custom builder (base, sauce, cheese, multi-select veggies), order summary, Razorpay checkout with server-side signature verification, live order status (polls every 5 s).

**Admin**: separate admin login (`/api/auth/admin-login`; registration can only create `user` accounts), inventory dashboard for bases/sauces/cheeses/veggies, stock auto-decremented after payment is verified, manual stock + threshold edit, node-cron job emails admin when stock < threshold (`CRON_SCHEDULE`, one alert per drop, re-armed when restocked), order management panel with status updates reflected on the user's dashboard.

## API summary
| Method | Route | Access |
|---|---|---|
| POST | /api/auth/register, /verify, /login, /forgot, /reset | public |
| POST | /api/auth/admin-login | admin |
| GET | /api/catalog, /api/pizzas | user |
| POST | /api/orders/create, /api/orders/verify | user |
| GET | /api/orders/mine | user |
| GET/PUT | /api/admin/inventory(/:id) | admin |
| GET/PUT | /api/admin/orders(/:id/status) | admin |

## Structure
```
server/  server.js models.js middleware.js mailer.js cron.js seed.js routes/{auth,shop,admin}.js
client/  src/{App.jsx,api.js,styles.css,pages/{Auth,Dashboard,Builder,Admin}.jsx}
```
