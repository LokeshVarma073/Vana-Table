# VANA TABLE — Storefront (v3)

A responsive product catalogue with optional customer accounts, guest order requests, bulk enquiries, and a password-protected admin area.

## Included
- Responsive premium-style homepage, collection filters, search and product detail modal.
- Cart with two paths: request a bulk quote or submit an order request.
- Optional customer registration/sign-in; guest order requests remain available.
- Customer order history for signed-in customers.
- Admin order management with order and payment-status tracking.
- Server-side product/quantity validation and password hashing with Node scrypt.
- Payment gateway intentionally deferred: orders are requests until the business confirms stock, final pricing and payment.
- Product and bulk enquiry forms; submissions stored server-side.
- Admin sign-in, enquiry status updates, order management and product catalogue editing.
- Local generated hero photography.
- SEO/social metadata, FAQ, privacy/terms starter pages.
- Environment configuration for brand, WhatsApp, email and admin password.

## Run locally
1. Install Node.js 18 or newer.
2. Open this folder in Terminal.
3. Run `npm install`
4. Copy `.env.example` to `.env`, then set a strong `ADMIN_PASSWORD` and a random `SESSION_SECRET`.
5. Run `npm start`
6. Visit `http://localhost:3000` and admin at `http://localhost:3000/admin`.

On Windows PowerShell, copy the environment template with:
`Copy-Item .env.example .env`
On macOS/Linux:
`cp .env.example .env`

The server loads `.env` automatically using dotenv. In production, `SESSION_SECRET` must be a unique random value of at least 32 characters.

## Before client demo / production
- Confirm brand name and legal/trademark/domain availability. VANA TABLE is a working name, not cleared.
- Replace all sample product photos with the client's actual supplier/product photos. The included original generated hero image is a visual placeholder, not a verified photograph of their stock.
- Confirm every product's exact name, sizes, material composition, pack quantity, SKU, price, tax and availability.
- Add the client's WhatsApp number in `public/site-config.js` (digits only, country code included) and email/location.
- Set `ADMIN_PASSWORD` and `SESSION_SECRET` in hosting environment variables. Do not use the development defaults.
- Configure persistent storage/database before real customer use. Customers, orders, enquiries and products are currently stored in JSON files; this is suitable for local demo only and is not safe for concurrent multi-instance production. Migrate to PostgreSQL or another managed database and enable automated backups.
- Complete privacy policy, terms, shipping/returns/refunds and business legal identity. The included policy pages are placeholders, not ready legal documents.
- Add transactional email/CRM notifications if required. Enquiries and order requests are stored in the admin panel; no email notification is sent.
- Configure backups, HTTPS, monitoring, spam controls and access policy.
- Connect a payment gateway only if the client wants online payments and has the merchant account/KYC complete.

## Deploy and connect client's domain
1. Push the folder to a private GitHub repository.
2. Create a Node web service on a host such as Render, Railway, or a VPS. Use `npm install` as build command and `npm start` as start command.
3. Add environment variables `ADMIN_PASSWORD`, `SESSION_SECRET`, `NODE_ENV=production`, and `PORT` if required by the host.
4. Ensure the `data/` directory is persistent or migrate the JSON store to a managed database before taking real enquiries.
5. Deploy and test `/api/health`, a test enquiry and `/admin`.
6. Give the client the hosting URL for review.
7. When the client buys a domain, add it in the hosting dashboard and copy the host-provided DNS records into the registrar DNS panel. Enable HTTPS.
8. Re-test domain, forms, admin, mobile layout, SEO and policies.

## Honest scope
This is a functional order-request and enquiry storefront, not a fully audited commerce platform. Optional customer accounts and order-request management are implemented. It does not yet include payment processing, stock management, shipping label integration, tax invoices, automated email/WhatsApp notifications, or production-grade database persistence. Before real customer use, migrate JSON-file storage to a managed database, configure backups and monitoring, and complete a security review.


**Brand note:** VANA TABLE is a proposed working name only. Check trademark, company-name and domain availability and get the client's written approval before using it commercially.
