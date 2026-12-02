VERDICT: APPROVED

14 `BUG:` failures are real shop behaviour, not bad expectations. `squad/results.md` and the failure snapshots match the plan. The same defect is often pinned more than once; `squad/bugs.md` files each distinct bug once. Sibling tests stay. They are the boundary checks (quantity 9 is correct, Decrease clears the badge, `123` is rejected).

## App bugs, not bad tests

- **TS-01 (five failures).** At quantity 9 the Kladdkaka line is `405 kr`. At 10 the badge is `10` and subtotal, cart total, and the line stay `405 kr`, not `450 kr`. Quantity 11 and 15 stay on that same `405 kr`. 10 Kladdkaka plus one Bryggkaffe is `435 kr` (405 + 30), not `480 kr`, so this is not a cart-wide cap. Checkout with discount `0 kr` charges `405 kr`. Expectations are price × quantity. One bug.
- **TS-02.** One `FIKA10` on the 80 kr cart is discount `8 kr` / total `72 kr` (that assertion passed). A second Apply, field unchanged, goes to `16 kr` / `64 kr`. The 35 kr rounding case is not asserted.
- **TS-03.** Not the stacked-discount bug. A single Apply is proven first (`8 kr`, cart total `72 kr`), then `order-total` is `80 kr`.
- **TS-04 (three failures).** Remove updates the row and the money. The badge does not move: `2` beside a 30 kr line, `2` on an empty cart, `3` after removing a quantity-3 line. Decrease from 1 still sets the badge to `0` (that test passes), so the tests are not blaming the wrong control.
- **TS-05 (two failures).** `abcde`, `123`, and `123456` stay on Checkout with `Postal code must be 5 digits.` `1234` and `12 34` both reach `Thank you for your order!`. `123 45` is not asserted. The failing assertion is the thank-you heading, which is the confirmation view the plan forbids; the alert and order-number checks are behind it and do not run. The hand check still recorded an order. Same hole, one bug.
- **TS-06 (two failures, two bugs).** These are not the same symptom. After `NOPE`, the snapshot shows status `Invalid discount code.` with discount `3 kr` and total `27 kr`. That is the pair the plan forbids, and the test still allows either "code kept, message unchanged" or "discount back to `0 kr`". Separately, the empty cart hides the status and the discount (those checks passed), and the next Bryggkaffe with no new Apply is `3 kr` / `27 kr`. A completed order does return the next cart to full price (that test passes). The plan says not to require Remove to clear a code that is still on screen; this test only forbids a hidden code changing the next price.

## Assertions

Bug tests assert amounts, badge text, alert text, or the confirmation heading. They do not stop at "something is visible". Exact-tenth carts are used for every 10% figure. `priceCell` uses an exact cell name so `45 kr` is not accepted as `450 kr`. The quantity bug tests also assert `#subtotal` and `cart-total` with `toHaveText`, so the extra `toContainText` on the row is not the only check.

`expect.soft` is only on the known-wrong amounts. Playwright still fails the test. The runs did fail, on the value the title names.

## Conventions

`login`, `cart`, `discount`, and `checkout` are one `describe` each. Locators are `getByRole`, `getByLabel`, and `getByTestId`, scoped to the product or the row. No `nth()`, no `waitForTimeout`. The second add waits with `toHaveText('Add to cart')`. `#subtotal`, `#discount`, and `#order-number` are the plan's locators for nodes that have no test id. Every `BUG:` title failed. No passing test is a suspect scenario with a weak check in front of it.

## Coverage

| Scenario | Where |
|---|---|
| TS-01 quantity ≥ 10, mixed line, checkout charge | `cart.spec.ts`, `checkout.spec.ts` |
| TS-02 one `FIKA10` on 30/70/80/90 kr, quantity follow to 60 kr, second Apply on 80 kr | `discount.spec.ts` |
| TS-03 receipt vs cart total | `checkout.spec.ts` |
| TS-04 Remove vs Decrease | `cart.spec.ts` |
| TS-05 bad postal codes, including `1234` and `12 34`, plus `12345` | `checkout.spec.ts` |
| TS-06 invalid code, hidden code, and clear-after-order | `discount.spec.ts` |
| TS-07 incomplete checkout and a cleared cart | `checkout.spec.ts` |
| TS-08 login messages | `login.spec.ts` |
| TS-09 quantities 1–9 | `cart.spec.ts` |
| TS-10 Decrease from 1 | `cart.spec.ts` |
| TS-11 logout, next login empty, reload with no error | `login.spec.ts`, `cart.spec.ts` |
| TS-12 one row on a second add | `cart.spec.ts` |

Not required, and correctly absent: 35 kr rounding, postal `123 45`, padded username, `fika10` / ` FIKA10 `, and whether Remove must clear a code that is still visible. The second Apply is specified on the 80 kr cart; a repeat on the 30 kr cart would be the same bug.
