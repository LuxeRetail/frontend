# LuxeRetail storefront

Next.js 16 (App Router, Cache Components) storefront for the LuxeRetail platform.
The browser only ever talks to the Next.js server; the server talks to the Spring
API Gateway with the JWT held in an httpOnly cookie.

## What is implemented

- Public catalog (`/`, `/products/[productId]`) served from `GET /api/products`.
- Local + Cognito sign-in (`/login`, `/api/auth/*`), session cookie, sign-out.
- Customer onboarding (`POST /api/users/me/customer`) from `/account`.
- Profile, roles and order history at `/account`.
- Order detail (`/account/orders/[orderId]`) with reservation retry and cancellation.
- Cart in `localStorage` (`/cart`) and checkout through `POST /api/orders`.
- Multi-stage production `Dockerfile` using Next.js standalone output and
  `/api/health` for liveness probes.

## Product imagery

The catalog API has no image field, so `lib/productImage.ts` maps each product
to one of the artworks in `public/images/`. Audio products match their finish
(noir/black/charcoal/graphite or sand/beige/champagne/tan/ivory) when the name
says so; everything else uses the first hex nibble of the product UUID as a
stable fallback. The same product therefore looks the same on the grid, the
detail page and after a reload, and renaming a product does not break its image.

## Environment

Copy `.env.example` to `.env.local` for `next dev`, or provide the same variables
to the container.

| Variable | Purpose |
| --- | --- |
| `API_GATEWAY_URL` | Server-side gateway URL, e.g. `http://localhost:8080` |
| `AUTH_MODE` | `local` (dev tokens) or `cognito` (Hosted UI) |
| `COGNITO_DOMAIN` | Hosted UI domain, no trailing slash |
| `COGNITO_CLIENT_ID` / `COGNITO_CLIENT_SECRET` | Cognito app client |
| `COGNITO_REDIRECT_URI` | Must match the app client callback, e.g. `https://shop.example.com/api/auth/callback` |
| `COGNITO_SCOPES` | Defaults to `openid email profile` |

## Local development

The gateway and services run from `infrastructure-service`:

```powershell
docker compose --project-directory infrastructure-service up -d
npm install
Copy-Item .env.example .env.local
npm run dev
```

Open <http://localhost:3000>. With `AUTH_MODE=local`, sign in with any email; the
user service mints a short-lived HS256 token. Tick “Sign in as staff” to test
admin routes.

Catalog data comes from the product service, so create products with a `STAFF`
or `ADMIN` token first. Empty states are rendered when nothing is published.

## Production

```powershell
docker build -t luxeretail/frontend .
docker run --rm -p 3000:3000 -e API_GATEWAY_URL=http://gateway:8080 -e AUTH_MODE=cognito luxeretail/frontend
```

`next build` performs no live network calls: pages and route handlers render per
request. Set `AUTH_MODE=cognito` and the `COGNITO_*` values in the task
definition; never expose the gateway URL as a `NEXT_PUBLIC_` variable.

## Verification

```powershell
npm run lint
npm run build
```
