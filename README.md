# Big Mamma's Burger ordering site

Customers order at `/`. Staff manage orders at `/staff`.

## Run it

Needs Node 22.18 or newer.

```bash
npm install
```

Make the staff password, then put the two lines it prints in a file named `.env.local`:

```bash
node src/server/hash-password.mjs
```

To take test orders outside opening hours, also add `ORDERS_IGNORE_HOURS=1` to `.env.local`.

```bash
npm run dev
```

Tests: `npm test`. Before launch, follow [docs/SECURITY.md](docs/SECURITY.md).

## Change things

- Menu and prices: `src/data/menu.ts` (then update the price list in `tests/menu.test.ts`)
- Phone, address, hours, delivery fee text: `src/data/business.ts`
- Photos: `public/images/<item id>.webp`. Page backgrounds: `public/images/bg-*.webp` and `plate.webp`

Orders are stored in one file on the server, so the host needs a permanent disk. Hosts that wipe the disk will lose orders.
