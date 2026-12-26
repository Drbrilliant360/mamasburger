# Security

Checked 26 December 2026 by attacking a production build on a private test machine.

## What is protected

- **Prices.** The server works out every price from our own menu. Changed totals, odd quantities and made-up options are refused.
- **Double orders.** Pressing "Place order" again, or a retry on a bad connection, never makes a second order.
- **Customer details.** Name, phone and address are shown only to signed-in staff. The customer's order link shows the food, any notes on the items, and the status, nothing more. The link cannot be guessed, and the site tells browsers not to pass it to other websites or save the page.
- **Shared phones.** Details are kept on the phone only if the customer ticks "Remember my details".
- **Staff page.** Code typed into a name, address or note is shown as plain text and does not run. Phone links only ever contain a Tanzanian mobile number.
- **Staff sign-in.** The password is stored scrambled. Sign-in lasts 12 hours, "Log out" ends it at once, and other websites cannot act through a signed-in browser.
- **Flooding.** One internet address can place 15 orders in 10 minutes, one phone number 6 in an hour, and one address gets 8 password tries in 15 minutes.

## Do this before launch

1. **Set `TRUST_PROXY`** (usually `1`, see `.env.example`). Without it all visitors share one limit, and one person can stop all orders and lock staff out. The server warns at start until it is set. The proxy must add each visitor's address to `X-Forwarded-For`.
2. **Let visitors in only through the proxy.** Start with `npx next start -H 127.0.0.1`, or close the app's port in the firewall. Otherwise people can fake their address and avoid the limits.
3. **Use HTTPS.** Staff sign-in does not work without it.
4. **Make the staff password** with `node src/server/hash-password.mjs`. Use four or more random words, not the restaurant's name. Never put the results in Git or a chat.
5. **Keep the orders file private and backed up.** A new file can be read only by the app's own user; check the rights on older files and backups.

When someone leaves, or a staff phone is lost, make a new password. That signs everyone out.

## Known limits

- **Fake orders are still possible.** Phone numbers are not verified. Call the customer before cooking a large or strange order.
- Someone who knows a customer's number can use up its 6 orders, blocking that customer for up to an hour.
- Someone with very many internet addresses can keep staff from signing in. Staff who are already signed in keep working, so sign in before opening.
- Customers on one mobile network can share an address. If real customers see "Too many tries", raise `placed` in `src/server/rate-limit.ts`.
- All staff share one password, so there is no record of who changed an order.
- The customer's own browser keeps a link to their current order for up to 12 hours, so "Track your order" works. It is removed when the order is finished. Details typed at checkout are kept only until the tab closes or the order is placed, unless they tick "Remember my details".
- Anyone with an order link can see that order, and cancel it until the kitchen starts.
- Orders are never deleted automatically. Decide how long to keep them.
- The limits reset when the server restarts, and work for one running copy of the app only.
