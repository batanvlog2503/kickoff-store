# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository layout

KickOff Store is a football-jersey shop. The NestJS API is in `backend/`; a React + Vite + TypeScript frontend is in `frontend/` (ported from a Figma Make design: all screens run on mock data in `src/mocks/`, not yet wired to the API; `src/api/` is kept for that; `npm run dev`, `build`, `lint`). The frontend runs on port 5173 to match the CORS origin `FRONTEND_URL`. Root-level `.txt` files are design docs written in Vietnamese and are the source of truth for planned scope:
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
npx vitest run src/modules/products/products.service.spec.ts   # single file
npx vitest run -t "should be defined"                          # by test name
npm run test:e2e           # vitest run --config vitest.config.e2e.ts (**/*.e2e-spec.ts)
```

Local services needed: MySQL (see `.env.example` for `DATABASE_*`, `JWT_ACCESS_SECRET`, `MAIL_*`, `REDIS_*`) and Redis on `localhost:6379` (`docker run -d --name redis-kickoff -p 6379:6379 redis:7`).

## Conventions that are easy to get wrong

- **ESM**: relative imports must end in `.js` (`import { X } from './x.service.js'`), no `__dirname` (use `import.meta.dirname`), mocks are `vi.fn()` not `jest.fn()`.
- **Bigint IDs are strings**: entity `id` columns are `bigint unsigned` typed as `string`.
- **Entities live in `src/entities/*.entity.ts`**, not inside modules. Cross-entity relations use string names and `import type` (`@ManyToOne('Product', ...)`) to avoid circular imports. The `DATABASE` config uses `autoLoadEntities` plus `synchronize: true`, so entity edits change the schema directly and there are no migrations. Each entity ends with the intended SQL as a comment; keep the two in sync.
- **Decimal columns** use `common/transformers/decimal.transformer.ts` (MySQL returns DECIMAL as string).
- **Nullable text uniqueness**: columns that take part in a UNIQUE key use `''` instead of NULL (e.g. `product_variants.color`), because MySQL treats NULLs as distinct.
- **Responses**: controllers return `ApiResponse.ok(data, message, HttpStatus.X)` / `ApiResponse.message(...)` from `common/api-response.ts`. Services return DTO instances built with `plainToInstance(Dto, entity, { excludeExtraneousValues: true })`, so every exposed field needs `@Expose()`.
- **Validation**: the global pipe is the custom `src/pipes/validation.pipe.ts`, not Nest's. It validates but returns the original `value`, with no whitelist and no transform, so unknown body fields pass through to `Object.assign` in services.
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

- `product-variants` and `product-images` controllers import guard/decorator paths that do not exist (`../auth/guards/...`, `../../common/guards/...`, `../../common/decorators/...`), so the build is broken until they point to the files above.
- Most admin routes (teams, competitions, seasons, kit-*, products, users, user-addresses) currently have no guard; the product guards are commented out.
- Not started: payments + SePay webhook, reviews, custom designs, AI try-on, dashboard, `inventory_movements`.
- All `*.spec.ts` files are generated "should be defined" stubs and mostly will not compile their DI graph; `test/app.e2e-spec.ts` is still the Nest hello-world sample.
- `app.module.ts` hard-codes `redis://localhost:6379` for the cache, ignoring `REDIS_HOST`.
- Planned order rules from `database.txt`: `order_items` stores snapshots (name, size, SKU, price); order creation must check and decrement stock in one transaction; never delete products with order history, archive them instead. For payments, mark paid only after verifying the SePay webhook (amount, payment code, unique `sepay_transaction_id`), never because the frontend says so.
