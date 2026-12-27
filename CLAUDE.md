# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository layout

KickOff Store is a football-jersey shop. The NestJS API is in `backend/`; a React + Vite + TypeScript frontend is in `frontend/` (all screens use the API: page → hook → `src/api/*` → `client.ts`; `src/mocks/` only holds fixed page content; file map in `frontend/STRUCTURE.md`). The frontend runs on port 5173 to match the CORS origin `FRONTEND_URL`. Root-level `.txt` files are design docs written in Vietnamese and are the source of truth for planned scope:
- `database.txt` / `mysql.txt`: the 22-table schema and the SQL for each table.
- `apiEndpointRequirement.txt`: planned API surface.
- `addPayment.txt`: SePay webhook payment design (`payments`, `payment_transactions`).

`backend/AGENTS.md` also applies. Its key points: Nest here is newer than your training data (docs index: https://docs.nestjs.com/llms.txt), and the project is ESM.

## Commands (run from `backend/`)

```bash
npm run start:dev          # nest start --watch
npm run build              # nest build (deletes dist first)
npm run lint               # oxlint --type-aware src/ test/
npm run format             # prettier
npm test                   # vitest run (unit, **/*.spec.ts)
npx vitest run src/pipes/validation.pipe.spec.ts   # single file
npx vitest run -t "should be defined"                          # by test name
npm run test:e2e           # builds, then runs dist/ against in-memory PostgreSQL (PGlite); needs Redis, uses Redis db 15
```

The database is PostgreSQL on Supabase (transaction pooler, port 6543; switched from MySQL, so `mysql.txt` keeps the old MySQL syntax). Settings are in `backend/.env` (see `.env.example` for `DATABASE_*`, `JWT_ACCESS_SECRET`, `MAIL_*`, `REDIS_*`) and Redis is needed on `localhost:6379` (`docker run -d --name redis-kickoff -p 6379:6379 redis:7`).

## Conventions that are easy to get wrong

- **ESM**: relative imports must end in `.js` (`import { X } from './x.service.js'`), no `__dirname` (use `import.meta.dirname`), mocks are `vi.fn()` not `jest.fn()`.
- **Bigint IDs are strings**: entity `id` columns are `bigint` typed as `string`. PostgreSQL has no `unsigned`; use `@Check` when a number must not be negative, `timestamptz` for dates, and `ILIKE` for case-insensitive search.
- **Entities live in `src/entities/*.entity.ts`**, not inside modules. Cross-entity relations use string names and `import type` (`@ManyToOne('Product', ...)`) to avoid circular imports. `synchronize` is off: an entity edit needs a migration in `src/migrations` (`npm run migration:generate -- src/migrations/Name` compares against the database in `.env`; read the file before use). Pending migrations run on backend start (`migrationsRun`), so starting the backend changes Supabase. New tables need `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` in the same migration, otherwise Supabase's public API exposes them; `test/migrations.e2e-spec.ts` checks both. Each entity ends with the intended SQL as a comment; keep the two in sync.
- **Decimal columns** use `common/transformers/decimal.transformer.ts` (PostgreSQL returns DECIMAL as string).
- **Nullable text uniqueness**: columns that take part in a UNIQUE key use `''` instead of NULL (e.g. `product_variants.color`), because PostgreSQL treats NULLs as distinct.
- **Responses**: controllers return `ApiResponse.ok(data, message, HttpStatus.X)` / `ApiResponse.message(...)` from `common/api-response.ts`. Services return DTO instances built with `plainToInstance(Dto, entity, { excludeExtraneousValues: true })`, so every exposed field needs `@Expose()`.
- **Validation**: the global pipe is the custom `src/pipes/validation.pipe.ts`, not Nest's. It drops top-level body fields that have no decorator in the DTO, but returns the original raw values (no type transform), so query numbers may still be strings.
- **Errors**: services throw Nest HTTP exceptions; DB duplicate/FK errors are mapped with `isDuplicateError` / `isReferencedError` from `common/utils/db-error.util.ts`. `AllExceptionsFilter` formats the output.
- **Route prefix** is hard-coded per controller as `v1/api/<resource>`. Declare static routes (`admin`, `slug/:slug`) before `:id` or they get swallowed.
- **Files are Vietnamese-commented**; user-facing messages are Vietnamese.

## Architecture

**Module pattern**: `modules/<name>/{controller,service,module}.ts` with `dto/` and `enums/`. Each service injects `Repository<Entity>` for its own entity and sometimes for a parent entity it must validate (e.g. `ProductVariantsService` also injects `Product`). `AppModule` imports every module explicitly.

**Catalog data chain**: `season` / `competition` / `team` feed `kit_designs` (a historical or new kit, even if unsold). Players were removed from scope (no `players`, `kit_players`, `player_images`). `products` are sellable items that optionally point to a `kit_design`. `product_variants` (SKU, size, color, version, sleeve, price, stock) and `product_images` hang off a product. Price and stock live on variants only, never on products.

**Media**: uploads go through `media-assets` (multer, files under `backend/uploads`, served statically at `/uploads/`). `product-images` is a join entity pointing at `media_assets`; `common/interceptors/product-images.interceptor.ts` attaches asset data to responses. Multi-row changes (primary image switching, reorder) run inside `DataSource.transaction`.

**Stock**: `ProductVariantsService.adjustStock` uses a single atomic `UPDATE ... SET stock_quantity = stock_quantity + :delta WHERE ... >= 0`. Do not replace it with read-then-write. `UpdateProductVariantDto` omits `stockQuantity` on purpose.

**Auth** (`modules/auth`, `strategy/`, `guard/`, `decorators/`): passport-local login issues a JWT access token plus an opaque refresh token set in the `kickoff_refresh_token` cookie with a CSRF token. Sessions live in Redis (cache-manager + Keyv) as `session:<sid>`; `JwtStrategy.validate` rejects tokens whose session is missing or revoked, so logout and revoke take effect immediately. Login revokes the previous session of the same device and caps sessions per user. Password reset sends mail through BullMQ (`modules/queue`, `modules/mail`).

**Authorization**: use `@UseGuards(JwtAuthGuard, RolesGuard)` with `@Roles(UserRole.ADMIN)`. The real files are `src/guard/jwt-auth.guard.ts`, `src/guard/role.guard.ts` and `src/decorators/roles.decorators.ts`. A route with no `@Roles` only needs a login, and a route with no guard is public.

## Current state and known gaps (verify before relying on these)

- `docs/` holds one Vietnamese lesson per project phase (index: `docs/README.md`); update the matching file when a phase changes.
- Admin routes use guards. New accounts are `CUSTOMER`; promote one with `npm run make-admin -- <email>`. `npm run seed` loads 100 sample products (photos in `scripts/seed/images`, rendered with Blender by `tools/jersey-3d`; team colors in `scripts/seed/colors.mjs`), and `npm run db:rls` enables RLS on new tables.
- SePay: with `SEPAY_API_TOKEN` set, `sepay-sync.service.ts` polls the SePay API v2 (while a customer has the payment page open, plus once a minute), so it works on localhost. `SEPAY_API_URL` switches to the sandbox. The webhook is optional; both paths go through `PaymentsService.saveTransfer`.
- SePay webhook (`POST /v1/api/payments/webhooks/sepay`, guarded by `SEPAY_API_KEY`) has only been tested with simulated requests.
- Unpaid bank-transfer orders are cancelled 24 h after `placed_at` by `payments/unpaid-orders.service.ts` (every 10 minutes, only after a successful SePay check; orders with any recorded transaction are left to the admin).
- The shop's first product page is cached in Redis (`products/product-cache.ts`, 1 hour, reloaded on startup). `ClearProductCacheInterceptor` must be on every controller whose writes change catalog or stock; code outside a request calls `clearProductCache`. Direct SQL edits need a backend restart. `PAGE_SIZE` (frontend) must equal `SHOP_PAGE_SIZE`.
- Coupons (`modules/coupons`): `CouponsService.use` runs inside the order transaction and counts uses with one conditional `UPDATE`; cancelling an order gives the use back.
- Idempotent checkout: `POST /orders` takes an optional `Idempotency-Key` header, stored in `orders.idempotency_key` (UNIQUE per user). `placeOrder` locks the cart first, then looks for an order with that key and returns it. PGlite shares one session, so test simultaneous requests on a real PostgreSQL.
- `HUONG-DAN-BACKEND.md` and `HUONG-DAN-FRONTEND.md` explain each feature to the owner in Vietnamese; `HUONG-DAN-CHAY.md` covers running (npm, Docker). Update them when a feature changes.
- Custom designs (`modules/custom-designs`): only colors/pattern are stored, no image; the frontend draws them (`JerseyPreview.tsx`). Cart rows reference the design (`custom_design_id`, `'0'` = none), order rows keep a copy in `order_items.design`. Price and stock come from the seeded product whose variants are all `CUSTOM`.
- TypeORM compares UNIQUE constraints by name only: rename the constraint when its columns change, or `migration:generate` misses it.
- Login is limited to 10 tries per minute per IP + email (`guard/login-throttler.guard.ts`, in memory).
- Google login (`POST /v1/api/auth/google`, `google-auth.service.ts`) verifies the ID token with `GOOGLE_CLIENT_ID` (frontend: `VITE_GOOGLE_CLIENT_ID`), no client secret. `users.password_hash` is null for Google accounts; the first Google login on a password account clears its password and revokes its sessions, because a password account can be created (and used) without verifying the email. Real Google sign-in has not been automated in tests.
- All mail goes through `QueueService.sendMail`. Order mails (placed, paid, cancelled) come from `orders/order-mail.service.ts` and must be sent after the transaction commits; user-entered text in mail HTML goes through `escapeHtml`.
- Email verification (`users/email-verification.service.ts`): `users.email_verified` is required only for `POST /orders` (`VerifiedEmailGuard`). Google login and password reset also set it. The e2e helper `createCustomer` sets it by SQL.
- Not started: AI try-on, `inventory_movements`.
- Deployment files (`docker-compose.prod.yml`, both Dockerfiles, `frontend/Caddyfile`) were tried locally only; nothing is deployed. Image URLs are stored absolute, so run `npm run fix-image-url` after changing `APP_URL`.
- The frontend loads every active product once and filters in the browser.
- Unit tests (`src/**/*.spec.ts`) cover guards, pipe, utils and order transitions; order, payment, security and upload flows are covered in `test/*.e2e-spec.ts`.
- Redis address comes from `REDIS_URL`, else `REDIS_HOST`/`REDIS_PORT` (`common/utils/redis.util.ts`).
- Planned order rules from `database.txt`: `order_items` stores snapshots (name, size, SKU, price); order creation must check and decrement stock in one transaction; never delete products with order history, archive them instead. For payments, mark paid only after verifying the SePay webhook (amount, payment code, unique `payment_transactions.reference`), never because the frontend says so.
