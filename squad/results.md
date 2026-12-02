# Test results

Command: `npx playwright test --reporter=list` (chromium, `http://localhost:3000`, existing server reused).

- **31 total**
- **17 passed**
- **14 failed**
- **14 APP BUG**
- **0 TEST PROBLEM**

Every failure is a `BUG:` test. The locator resolved, earlier assertions in the same test passed, and the received value is the wrong shop behaviour described in `squad/plan.md` (TS-01 through TS-06). Each case was repeated once in the browser with Playwright MCP. None of the failures are a wrong locator, a timeout before the element existed, a bad expectation against the plan, or bad test data.

## Passing tests

- `tests/smoke.spec.ts` — standard user can log in and see products
- `tests/login.spec.ts` — empty username or password is rejected
- `tests/login.spec.ts` — unknown user or wrong password is rejected
- `tests/login.spec.ts` — locked user sees the locked-out message
- `tests/login.spec.ts` — standard user can log in
- `tests/login.spec.ts` — logout returns to the login view and hides the shop
- `tests/login.spec.ts` — reload shows the login view with no error
- `tests/cart.spec.ts` — quantities 1 to 9 keep the badge and totals in step
- `tests/cart.spec.ts` — decrease from 1 removes the line and the badge
- `tests/cart.spec.ts` — the next login starts with an empty cart
- `tests/cart.spec.ts` — a second add of the same product increments one row
- `tests/checkout.spec.ts` — postal codes that are not five digits are rejected
- `tests/checkout.spec.ts` — postal code 12345 places the order
- `tests/checkout.spec.ts` — incomplete or badly shaped checkout details are rejected
- `tests/checkout.spec.ts` — a valid customer places an order and the cart is cleared
- `tests/discount.spec.ts` — one FIKA10 takes 10 percent off exact-tenth carts
- `tests/discount.spec.ts` — a completed order leaves the next cart at full price

## Failing tests

| Test | File | Classification | Evidence |
|---|---|---|---|
| BUG: quantity 10 is priced as 9 | `tests/cart.spec.ts` | APP BUG | Qty and badge were `10` (those assertions passed). Subtotal, cart total, and the line were `405 kr` (9 × 45), not `450 kr`. Hand check: badge `10`, line `405 kr`, subtotal `405 kr`, total `405 kr`, discount `0 kr`. Matches plan TS-01. |
| BUG: quantity 11 is priced as 9 | `tests/cart.spec.ts` | APP BUG | Qty and badge were `11`. Subtotal, cart total, and the line stayed `405 kr`, not `495 kr`. Hand check: badge `11`, line `405 kr`, subtotal and total `405 kr`. Matches plan TS-01. |
| BUG: quantity 15 is priced as 9 | `tests/cart.spec.ts` | APP BUG | Qty and badge were `15`. Subtotal and cart total were `405 kr`, not `675 kr`. Hand check: badge `15`, line `405 kr`, subtotal and total `405 kr`. Matches plan TS-01. |
| BUG: 10 Kladdkaka plus Bryggkaffe subtotal ignores units above 9 | `tests/cart.spec.ts` | APP BUG | Kladdkaka qty `10`, Bryggkaffe qty `1`, badge `11`, discount `0 kr` (those assertions passed). Subtotal and cart total were `435 kr` (405 + 30), not `480 kr`. The Kladdkaka line stayed `405 kr`, not `450 kr`. Hand check matched `435 kr` / line `405 kr`. Matches plan TS-01. |
| BUG: Remove leaves the badge unchanged beside the remaining item | `tests/cart.spec.ts` | APP BUG | Kanelbulle row was gone. Bryggkaffe line, subtotal, and total were `30 kr`. Badge stayed `2`, not `1`. Hand check: badge before remove `2`, after remove badge `2` with only Bryggkaffe at `30 kr`. Matches plan TS-04. |
| BUG: Remove of the last item leaves a stale badge | `tests/cart.spec.ts` | APP BUG | Empty copy was visible and Checkout was hidden. Badge stayed `2`, not `0`. Hand check: empty cart, Checkout hidden, badge `2`. Matches plan TS-04. |
| BUG: Remove of a quantity-3 line leaves a stale badge | `tests/cart.spec.ts` | APP BUG | One Kladdkaka row at qty `3`, badge `3` before Remove. After Remove the cart was empty and Checkout was hidden, but the badge stayed `3`, not `0`. Hand check: badge before `3`, empty cart, badge `3`. Matches plan TS-04. |
| BUG: 10 Kladdkaka is charged as 9 | `tests/checkout.spec.ts` | APP BUG | Qty `10`, badge `10`, discount `0 kr`, and the thank-you heading appeared. `order-total` was `405 kr`, not `450 kr`. Hand check: cart total `405 kr`, confirmation `FS-319335`, `order-total` `405 kr`. Matches plan TS-01. |
| BUG: confirmation charges the subtotal instead of the discounted total | `tests/checkout.spec.ts` | APP BUG | One Apply of `FIKA10` on the 80 kr cart passed: status `Code FIKA10 applied.`, discount `8 kr`, cart total `72 kr`. Confirmation `order-total` was `80 kr`, not `72 kr`. Hand check: same cart figures, order `FS-323235`, `order-total` `80 kr`. Matches plan TS-03. |
| BUG: postal code 1234 places an order | `tests/checkout.spec.ts` | APP BUG | Checkout with postal `1234` showed the thank-you heading, so the test’s `toBeHidden` failed. It did not stay on Checkout with `Postal code must be 5 digits.` Hand check: thank-you visible, no checkout alert, order `FS-323515`, charged `35 kr`. `12345` and the other rejected codes still behave as the passing tests say. Matches plan TS-05. |
| BUG: postal code 12 34 places an order | `tests/checkout.spec.ts` | APP BUG | Checkout with postal `12 34` showed the thank-you heading instead of staying on Checkout. Hand check: thank-you visible, no checkout alert, order `FS-323816`, charged `35 kr`. Matches plan TS-05. |
| BUG: a second Apply of FIKA10 adds another 10 percent | `tests/discount.spec.ts` | APP BUG | First Apply on the 80 kr cart passed: discount `8 kr`, total `72 kr`, status `Code FIKA10 applied.` Second Apply made discount `16 kr` and total `64 kr`, not `8 kr` / `72 kr`. Hand check matched that pair. Matches plan TS-02. |
| BUG: invalid discount code leaves the previous discount in the total | `tests/discount.spec.ts` | APP BUG | After `FIKA10` on one Bryggkaffe: status `Code FIKA10 applied.`, discount `3 kr`, total `27 kr`. After `NOPE`: status `Invalid discount code.` while discount stayed `3 kr` and total stayed `27 kr`. That pair is the one the test forbids (poll received `Invalid discount code. / 3 kr / 27 kr`, not `ok`). Hand check matched. Matches plan TS-06. |
| BUG: a hidden discount code changes the next item price | `tests/discount.spec.ts` | APP BUG | After Remove, the empty cart hid the status and the discount (those assertions passed; hand check: status hidden, discount hidden). Adding Bryggkaffe again with no new Apply showed subtotal `30 kr`, discount `3 kr`, total `27 kr`, status `Code FIKA10 applied.`, not discount `0 kr` and total `30 kr`. Hand check matched. Matches plan TS-06. |

## TEST PROBLEM error messages

None. No failing test was classified as a TEST PROBLEM, so there is no test-problem error message to quote.

The Playwright messages below are the app mismatches, kept so the assertion text is on record:

- `BUG: quantity 10 is priced as 9` — `expect(locator).toHaveText(expected) failed` Locator: `locator('#subtotal')` Expected: `"450 kr"` Received: `"405 kr"`. Same for `getByTestId('cart-total')`. `toContainText('450 kr')` on `cart-row-kladdkaka` received a row whose line total was `405 kr`.
- `BUG: quantity 11 is priced as 9` — `#subtotal` and `cart-total` Expected: `"495 kr"` Received: `"405 kr"`. Row did not contain `495 kr` (line total `405 kr`).
- `BUG: quantity 15 is priced as 9` — `#subtotal` and `cart-total` Expected: `"675 kr"` Received: `"405 kr"`.
- `BUG: 10 Kladdkaka plus Bryggkaffe subtotal ignores units above 9` — `#subtotal` and `cart-total` Expected: `"480 kr"` Received: `"435 kr"`.
- `BUG: Remove leaves the badge unchanged beside the remaining item` — `getByTestId('cart-badge')` Expected: `"1"` Received: `"2"`.
- `BUG: Remove of the last item leaves a stale badge` — `getByTestId('cart-badge')` Expected: `"0"` Received: `"2"`.
- `BUG: Remove of a quantity-3 line leaves a stale badge` — `getByTestId('cart-badge')` Expected: `"0"` Received: `"3"`.
- `BUG: 10 Kladdkaka is charged as 9` — `getByTestId('order-total')` Expected: `"450 kr"` Received: `"405 kr"`.
- `BUG: confirmation charges the subtotal instead of the discounted total` — `getByTestId('order-total')` Expected: `"72 kr"` Received: `"80 kr"`.
- `BUG: postal code 1234 places an order` — `expect(locator).toBeHidden() failed` Locator: `getByRole('heading', { name: 'Thank you for your order!' })` Expected: hidden Received: visible.
- `BUG: postal code 12 34 places an order` — `expect(locator).toBeHidden() failed` Locator: `getByRole('heading', { name: 'Thank you for your order!' })` Expected: hidden Received: visible.
- `BUG: a second Apply of FIKA10 adds another 10 percent` — `#discount` Expected: `"8 kr"` Received: `"16 kr"`. `cart-total` Expected: `"72 kr"` Received: `"64 kr"`.
- `BUG: invalid discount code leaves the previous discount in the total` — `expect(received).toBe(expected) // Object.is equality` Expected: `"ok"` Received: `"Invalid discount code. / 3 kr / 27 kr"`.
- `BUG: a hidden discount code changes the next item price` — `#discount` Expected: `"0 kr"` Received: `"3 kr"`. `cart-total` Expected: `"30 kr"` Received: `"27 kr"`.
