# Client handover checklist

## Client must provide
- Final brand name and written approval of logo/brand direction
- Legal business name, GST/tax details if applicable, business address
- Confirmed phone/WhatsApp number and business email
- Supplier product catalogue with actual product images
- SKU, exact dimensions/capacity, pack size, material/spec sheets
- Pricing, tax, minimum order quantity, stock/lead time
- Shipping zones, charges, dispatch timelines and returns/refund rules
- Admin password recipient and staff access list
- Domain purchased by client

## Developer / deployer completes
- Hosting account and deployment
- Environment secrets and persistent database
- Domain DNS mapping and HTTPS
- Admin access handover
- Enquiry notification workflow (email/CRM/WhatsApp API if required)
- Analytics/search-console setup with client consent
- Backups, uptime checks, security and maintenance plan
- End-to-end test on desktop and mobile

## Current starter defaults
- Brand: VANA TABLE (provisional)
- Prices: not shown; quote on enquiry
- Pack quantities: explicitly marked to confirm
- Product photos: one generated editorial placeholder reused across sample products
- Contact info: not configured
- Payment checkout: not enabled


## V3 commerce additions
- [ ] Test guest order requests and optional customer registration/sign-in.
- [ ] Test customer order history and admin order status/payment-status updates.
- [ ] Migrate `customers.json`, `orders.json`, `enquiries.json` and `products.json` to managed persistent database storage before production.
- [ ] Configure customer privacy, account deletion/data-retention process and backups.
- [ ] Connect a payment provider only after merchant onboarding and business approval; do not collect card details directly.
