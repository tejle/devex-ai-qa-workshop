# Fika Shop test plan

Black-box pass of http://localhost:3000/ (single URL, views are swapped in place). Reload drops the session and the cart. Prices are whole kronor.

Assert 10% only on these exact-tenth subtotals. Do not assert 4 kr, 3 kr, or 3.5 kr for a single 35 kr line.

| Cart | Subtotal | One `FIKA10` | Total |
|---|---|---|---|
| 1 Bryggkaffe | 30 kr | 3 kr off | 27 kr |
| 2 Kanelbulle | 70 kr | 7 kr off | 63 kr |
| 1 Kanelbulle + 1 Kladdkaka | 80 kr | 8 kr off | 72 kr |
| 2 Kladdkaka | 90 kr | 9 kr off | 81 kr |

A single `FIKA10` on one Kanelbulle displayed 4 kr off and total 31 kr. That is an observation only, not a bug and not an assertion.

## Map

### Login (`#login-view`, shown first)

| Element | Locator |
|---|---|
| Username | `getByRole('textbox', { name: 'Username' })` |
| Password | `getByRole('textbox', { name: 'Password' })` (type password) |
| Submit | `getByRole('button', { name: 'Log in' })` |
| Error | `getByRole('alert')` (id `login-error`) |

Observed alerts:

- Empty username and/or password: "Username and password are required."
- Unknown user or wrong password: "Username and password do not match."
- `locked_user` / `fika123`: "Sorry, this user has been locked out."
- `LOCKED_USER` is treated as an unknown user, not as the locked user.

Nav is hidden until login. `getByRole('heading', { name: 'Products' })` means login succeeded.

Do not test ` standard_user ` (spaces around the name). Whether that should log in is unspecified. Do not test `fika10` or ` FIKA10 `. Whether those match the code is unspecified. Do not test postal code `123 45`. Whether the space is valid is unspecified.

### Header (after login)

| Element | Locator |
|---|---|
| Products | `getByRole('button', { name: 'Products' })` |
| Cart | `getByRole('button', { name: /^Cart/ })` — accessible name includes the count, e.g. "Cart 2" |
| Count | `getByTestId('cart-badge')` |
| Log out | `getByRole('button', { name: 'Log out' })` |

Do not pin a test to `name: 'Cart 0'`. The name changes, and there is a short window after "Add to cart" where the product button is not named "Add to cart" (see below).

### Products (`#products-view`)

Catalog order, one list. Scope every "Add to cart" with the product test id. There is no per-button test id.

| Product | Price | Product test id | Cart row test id | Qty test id |
|---|---|---|---|---|
| Kanelbulle | 35 kr | `product-kanelbulle` | `cart-row-kanelbulle` | `qty-kanelbulle` |
| Bryggkaffe | 30 kr | `product-kaffe` | `cart-row-kaffe` | `qty-kaffe` |
| Prinsesstårta | 59 kr | `product-prinsesstarta` | `cart-row-prinsesstarta` | `qty-prinsesstarta` |
| Kladdkaka | 45 kr | `product-kladdkaka` | `cart-row-kladdkaka` | `qty-kladdkaka` |

```ts
page.getByTestId('product-kanelbulle').getByRole('button', { name: 'Add to cart' })
```

After a click the button reads "Added ✓" for roughly half a second, then returns to "Add to cart". The item is already in the cart while it says "Added ✓", and another click in that window increments quantity. Assert the stable label with `expect(button).toHaveText('Add to cart')` (auto-retries). Do not use `waitForTimeout`.

Adding a product that is already in the cart increases that row's quantity. It does not create a second row. Rows are shown in catalog order, not add order.

### Cart (`#cart-view`)

| Element | Locator |
|---|---|
| Empty copy | text "Your cart is empty." (table and summary are hidden) |
| Row | `getByTestId('cart-row-<id>')` |
| Qty | `getByTestId('qty-<id>')` |
| Decrease | `getByRole('button', { name: 'Decrease Kanelbulle' })` (display name, not the slug) |
| Increase | `getByRole('button', { name: 'Increase Bryggkaffe' })` and the same pattern for the other products |
| Remove | `getByTestId('cart-row-kanelbulle').getByRole('button', { name: 'Remove' })` — the name "Remove" is not unique |
| Discount code | `getByRole('textbox', { name: 'Discount code' })` |
| Apply | `getByRole('button', { name: 'Apply' })` |
| Discount status | `getByRole('status')` (id `discount-message`) |
| Subtotal | `#subtotal` has no test id; the visible line is "Subtotal:" |
| Discount amount | `#discount`, visible line "Discount:" |
| Total | `getByTestId('cart-total')` |
| Checkout | `getByRole('button', { name: 'Checkout' })` — not on screen when the cart is empty |

Decrease at quantity 1 removes the row, shows the empty state, and sets the badge to 0. Totals for quantity 1–9 match price × qty.

When the cart is empty the summary is hidden, so the discount status is not visible. A code that is not visible must not change the next item's price.

### Checkout (`#checkout-view`)

No order summary is shown here. The shopper cannot see the amount on this screen.

| Element | Locator |
|---|---|
| Full name | `getByRole('textbox', { name: 'Full name' })` |
| Email | `getByRole('textbox', { name: 'Email' })` |
| Postal code | `getByRole('textbox', { name: 'Postal code' })` |
| Submit | `getByRole('button', { name: 'Place order' })` |
| Error | `getByRole('alert')` (id `checkout-error`) |

Fields are not marked `required` and have no `maxlength` or `pattern`. Checks are done in the page:

- Blank or whitespace-only name, email, or postal code: "All fields are required."
- `not-an-email`, `a@b`, and `ada@example`: "Please enter a valid email address." (`a@b` and `ada@example` are valid to the browser and still rejected by the page.)
- Letters, 3 digits, 6 digits, `1234`, and `12 34`: "Postal code must be 5 digits."
- `12345` places the order.
- A 500-character name is accepted and is not shown again on the confirmation page.

Do not assert accept or reject for `123 45`.

### Confirmation (`#confirmation-view`)

| Element | Locator |
|---|---|
| Heading | `getByRole('heading', { name: 'Thank you for your order!' })` |
| Order number | `#order-number` — observed shape `FS-` plus 6 digits, not sequential |
| Amount charged | `getByTestId('order-total')` |
| Continue | `getByRole('button', { name: 'Continue shopping' })` |

Continue shopping returns to Products. Buttons say "Add to cart" again. A following visit to the cart is empty and the badge is 0. Logout also returns to the login view and the next login starts with an empty cart. The next cart is full price until Apply is clicked again.

## Scenarios

12 scenarios, ordered by risk. Expected results are what the test should assert. Where the live app already disagreed, the scenario is marked **SUSPECT** and the actual result is included.

### TS-01 — Quantity 10 and above is priced as 9

- Feature: `cart`, `checkout`
- Why risky: line total, subtotal, and the amount charged all stop matching quantity. The badge still tells the truth, so the UI disagrees with itself. This is money.

Steps:

1. Log in as `standard_user` / `fika123`.
2. Add Kladdkaka until the cart shows quantity 9. Note the line total.
3. Increase to 10, then to 11, and once more to at least 15.
4. Also add one Bryggkaffe while Kladdkaka quantity is 10 or more.
5. Check out with name `Ada Lovelace`, email `ada@example.com`, postal code `12345`. Use a cart with no discount code.

Expected:

- Line total is price × quantity (Kladdkaka 9 → `405 kr`, 10 → `450 kr`, 15 → `675 kr`).
- Subtotal adds the other lines (10 Kladdkaka + 1 Bryggkaffe → `480 kr`).
- `getByTestId('cart-badge')` equals the sum of quantities (11 with that pair).
- `getByTestId('order-total')` has text `450 kr` when the order is 10 Kladdkaka and nothing else.

**SUSPECT.** Actual: at quantity 9 the line is correct (`405 kr`). At 10, 11, 12, 15, and 20 the line stays `405 kr`. Kanelbulle does the same (10 × 35 kr stays `315 kr`, which is 9 × 35). Badge keeps counting (10, 11, 20). Subtotal sums the stuck line (10 Kladdkaka + 1 Bryggkaffe showed `435 kr`, not `480 kr`). Checkout charged `405 kr` for 10 Kladdkaka (order `FS-025777`). Dropping quantity back to 9 shows the correct 9× price again.

### TS-02 — A second Apply of FIKA10 adds another 10%

- Feature: `discount`
- Why risky: a double click or a second Apply changes the price, and the extra percent stays when quantity changes. Use only the exact-tenth carts in the table above, and only the exact code `FIKA10`.

Steps:

1. Add one Bryggkaffe (subtotal `30 kr`). Apply `FIKA10` once.
2. Click Apply again without changing the field.
3. On a fresh cart of one Kanelbulle and one Kladdkaka (subtotal `80 kr`), Apply `FIKA10` once, then Apply again.
4. On a fresh cart of two Kanelbulle (subtotal `70 kr`), Apply once. On another fresh cart of two Kladdkaka (subtotal `90 kr`), Apply once.
5. Optional control that the single rate follows quantity: one Bryggkaffe, Apply once (total `27 kr`), then Increase to quantity 2 (subtotal `60 kr`).

Expected:

- One Apply: Bryggkaffe discount `3 kr`, `cart-total` `27 kr`; 70 kr cart discount `7 kr`, total `63 kr`; 80 kr cart discount `8 kr`, total `72 kr`; 90 kr cart discount `9 kr`, total `81 kr`. Status text is `Code FIKA10 applied.`
- The second Apply does not add another 10%. After it, the 30 kr cart is still discount `3 kr` and total `27 kr`. The 80 kr cart is still discount `8 kr` and total `72 kr`.
- After one Apply, Bryggkaffe quantity 2 recalculates a single 10%: discount `6 kr`, total `54 kr`.

**SUSPECT.** Actual: each Apply adds another 10%. On the 80 kr cart, one Apply showed discount `8 kr` and total `72 kr`; the second Apply showed discount `16 kr` and total `64 kr`. Two applies on one Kanelbulle, then quantity 2, kept a 20% rate (discount `14 kr` off subtotal `70 kr`, total `56 kr`). Do not assert that 35 kr case; the 80 kr cart is the fixture.

### TS-03 — Confirmation charges the subtotal, not the discounted total

- Feature: `checkout`, `discount`
- Why risky: the cart can show one total and the receipt another. Checkout itself shows no amount. Set this up with a single Apply on an exact-tenth cart. Do not use a second Apply, and do not use the 89 kr basket.

Steps:

1. Add one Kanelbulle and one Kladdkaka. Subtotal is `80 kr`.
2. Apply exact `FIKA10` once. Stop. Do not Apply again.
3. Read `getByTestId('cart-total')`.
4. Check out with name `Ada Lovelace`, email `ada@example.com`, postal code `12345`.
5. Read `getByTestId('order-total')`.

Expected:

- Discount text is `8 kr`.
- `cart-total` text is `72 kr`.
- `order-total` text is `72 kr`, the same string as `cart-total`.
- `order-total` is not the undiscounted subtotal `80 kr`.

**SUSPECT.** Actual: the receipt used the pre-discount subtotal. A 30+59 cart whose total displayed `80 kr` was charged `89 kr` (order `FS-848303`). A stacked cart whose total displayed `56 kr` was charged `70 kr` (order `FS-024659`). Those fixtures are not the test. The test fixture is the single Apply on 80 kr, where the same bug would show `order-total` `80 kr` instead of `72 kr`. A no-discount 35 kr order charged `35 kr`, so the happy path hides it.

### TS-04 — Remove does not update the cart badge

- Feature: `cart`
- Why risky: badge and cart are the sync the shopper trusts. Remove is a different control from the minus button, and only one of them updates the badge.

Steps:

1. Add Kanelbulle and Bryggkaffe. Badge is `2`.
2. Remove Kanelbulle only.
3. Remove Bryggkaffe (now empty).
4. Fresh cart: add Kladdkaka three times (one row, badge `3`) and Remove that row.
5. Contrast: set a row to quantity 1 and press Decrease.

Expected:

- After step 2 the badge is `1` and the remaining line total is `30 kr`.
- After steps 3 and 4 the badge is `0`, the empty copy is visible, and Checkout is not visible.
- Decrease from 1 also leaves badge `0`.

**SUSPECT.** Actual: Remove updates the table and the money, but the badge stays at the old count. One of two items removed left badge `2` beside a 30 kr cart. Removing the last item (and removing a quantity-3 line) left "Your cart is empty." with badge `2` and badge `3`. Decrease from 1 does set the badge to `0`. The next Add recalculates the badge from scratch, which clears the stale number.

### TS-05 — A 4-digit postal code is accepted

- Feature: `checkout`
- Why risky: the page's own error says the code must be 5 digits. A short code still places an order. `12 34` is the same hole with a space. Do not assert `123 45`.

Steps:

1. Cart with one Kanelbulle and no discount. Open Checkout.
2. Name `Ada Lovelace`, email `ada@example.com`.
3. Try each postal code on its own attempt. A success ends checkout, so start a new cart after an accepted code.
4. Codes that must fail: `abcde`, `123`, `123456`, `1234`, `12 34`.
5. Code that must succeed: `12345`.

Expected:

- Each failing code stays on Checkout, the alert is `Postal code must be 5 digits.`, and no order number is shown.
- `12345` shows the confirmation heading and an order number. Amount charged is `35 kr`.

**SUSPECT.** Actual: `abcde`, `123`, and `123456` show `Postal code must be 5 digits.` `1234` placed order `FS-921759` (reproduced). `12 34` placed order `FS-966000`. `12345` places the order, as it should.

### TS-06 — Invalid-code message and a hidden code that still discounts

- Feature: `discount`
- Why risky: the status can say the code is invalid while the discount is still in the total, and the next item can be discounted when no code is visible. Do not assert that Remove-all must clear the code, and do not assert that it must keep the code.

Steps:

1. Add one Bryggkaffe. Apply exact `FIKA10` once. Discount is `3 kr`, `cart-total` is `27 kr`, status is `Code FIKA10 applied.`
2. Replace the field with `NOPE` and Apply.
3. Remove the Bryggkaffe row so the cart is empty. The summary, including the status, is not visible in that empty state.
4. Add Bryggkaffe again. Do not Apply.
5. Separately: place a valid order (any exact-tenth cart, one Apply), Continue shopping, add one Bryggkaffe, open the cart.

Expected:

- After `NOPE`, the forbidden pair is status `Invalid discount code.` together with a discount that is still `3 kr`. Either the status stays `Code FIKA10 applied.` and the total stays `27 kr`, or the discount returns to `0 kr` and the total returns to `30 kr`.
- After the empty cart, the new Bryggkaffe is full price (`30 kr`, discount `0 kr`) unless the applied-code status is visible again before that add. A hidden code must not change the price.
- After a completed order, the next Bryggkaffe is `30 kr` with discount `0 kr` until Apply.

**SUSPECT.** Actual: `NOPE` after a valid code set the status to `Invalid discount code.` and left the discount in place (seen as `14 kr` still off a `70 kr` subtotal). Remove-all hid the summary, the status text `Code FIKA10 applied.` was only left in the hidden summary, and the next Kanelbulle was discounted with no new Apply. A completed order did clear the rate: the next cart was full price. That last part matches the expected result.

### TS-07 — Checkout rejects incomplete and badly shaped customer data

- Feature: `checkout`
- Why risky: this is the gate in front of TS-03 and TS-05. Postal failures that are specified live in TS-05; this scenario is the other fields.

Steps: one Kanelbulle, no discount, then Place order with each of:

- all fields empty
- whitespace-only name, email, and postal code
- name only
- name + `not-an-email` + `12345`
- name + `a@b` + `11122`
- name + `ada@example` + `11122`
- name + `ada@example.com` + `123`
- name + `ada@example.com` + `12345` (should succeed)

Expected: every invalid row stays on Checkout with the alert from the map, and no order number. Empty and whitespace rows say `All fields are required.` Bad emails say `Please enter a valid email address.` Postal `123` says `Postal code must be 5 digits.` The last row shows confirmation, `order-total` `35 kr`, badge `0`, and an empty cart after Continue shopping.

Not **SUSPECT**. A clean run with the fields read back as empty showed `All fields are required.` Do not assert the browser-native `validationMessage` (it came back in Swedish). Assert the page alert.

### TS-08 — Login: success, locked user, and bad credentials

- Feature: `login`
- Why risky: locked and unknown users must not share a message, and a failed login must not reveal the catalog.

Steps:

1. Submit empty.
2. Username `standard_user` only, then password `fika123` only.
3. `standard_user` / `wrong`.
4. `Standard_user` / `fika123`.
5. `locked_user` / `fika123`.
6. `LOCKED_USER` / `fika123`.
7. `standard_user` / ` fika123 ` (spaces around the password).
8. `standard_user` / `fika123`.

Expected:

- Steps 1 and 2: alert `Username and password are required.` Products hidden.
- Steps 3, 4, 6, and 7: alert `Username and password do not match.` Products hidden.
- Step 5: alert `Sorry, this user has been locked out.` Products hidden.
- Step 8: Products heading visible.

Not **SUSPECT**. Do not add a case for spaces around the username.

### TS-09 — Several products, quantities 1–9, badge and totals agree

- Feature: `cart`
- Why risky: this is the control next to TS-01. A writer who only asserts quantity text would miss a bad total.

Steps:

1. Add Kanelbulle twice, Bryggkaffe once, Prinsesstårta once, Kladdkaka once.
2. Open the cart.
3. Increase Kanelbulle from 2 up to 9 (stop before 10).

Expected:

- One row per product, catalog order, Kanelbulle quantity `2` then `9`.
- Badge is `5` at the start (2+1+1+1). At Kanelbulle quantity 9 the badge is `12` (9+1+1+1).
- Line totals: Kanelbulle `70 kr` then `315 kr`, Bryggkaffe `30 kr`, Prinsesstårta `59 kr`, Kladdkaka `45 kr`.
- Subtotal at the start: `204 kr`. At Kanelbulle quantity 9: `449 kr` (315+30+59+45).
- `cart-total` equals the subtotal when no code is applied.

Not **SUSPECT**. Quantity 9 was checked on a single line (`315 kr` and `405 kr`) and the four-product cart at low quantities totaled `204 kr`.

### TS-10 — Decrease from 1 removes the line and the badge

- Feature: `cart`
- Why risky: paired with TS-04. Same outcome, other control.

Steps:

1. Add one Kanelbulle. Badge `1`, total `35 kr`.
2. Press Decrease Kanelbulle.
3. Add two Bryggkaffe, Decrease once, then Decrease again.

Expected: first Decrease shows the empty cart, badge `0`, Checkout not visible. Second product goes 2 → 1 (line `30 kr`, badge `1`) → empty, badge `0`. No zero-quantity row.

Not **SUSPECT**. Decrease already behaved this way, including from quantity 11 down through 1.

### TS-11 — Reload and logout both end the session

- Feature: `login`, `cart`
- Why risky: the cart is only in memory. A surviving cart after logout would be the next shopper's cart on a shared browser.

Steps:

1. Log in, add Bryggkaffe, Log out, log in again, open the cart.
2. Add an item, reload the page.

Expected: logout shows the login view and hides Products / Cart / Log out. The next login has an empty cart and badge `0`. Reload shows Log in with no error.

Not **SUSPECT**. Both were observed.

### TS-12 — Second add of the same product increments one row

- Feature: `cart`
- Why risky: a second row for the same product would double-count or desync the badge. The temporary "Added ✓" label makes the second click easy to miss.

Steps:

1. Add Kanelbulle.
2. Wait until the button text is `Add to cart` again, using a web-first assertion.
3. Add Kanelbulle again.
4. Open the cart.

Expected: one `cart-row-kanelbulle`, quantity `2`, line `70 kr`, badge `2`. Other products absent.

Not **SUSPECT**. Confirmed, including a second click while the button still said "Added ✓".

## SUSPECT summary

| ID | What looked wrong | Actual |
|---|---|---|
| TS-01 | Totals freeze once quantity is 10 or more, and checkout charges that frozen total | 10 × 45 kr showed and charged `405 kr` (9 × 45). Badge still said 10. Same freeze for Kanelbulle at `315 kr` through quantity 20. |
| TS-02 | A second Apply of exact `FIKA10` adds another 10% | 80 kr cart went from discount `8 kr` / total `72 kr` to discount `16 kr` / total `64 kr`. |
| TS-03 | Receipt ignores a single discount | Set up 80 kr → cart total `72 kr`. `order-total` must be `72 kr`, not the subtotal `80 kr`. Earlier, a displayed total of `80 kr` was charged `89 kr`, and a displayed total of `56 kr` was charged `70 kr`. |
| TS-04 | Remove leaves the badge stale | Badge stayed `2` with one item left, and stayed `2` or `3` on an empty cart. Decrease-to-zero does update the badge. |
| TS-05 | 4-digit postal codes pass a "5 digits" rule | `1234` and `12 34` both placed orders. `12345` correctly places an order. Do not assert `123 45`. |
| TS-06 | Status and the next item disagree with the discount | `Invalid discount code.` while the discount was still applied. After Remove-all hid the summary, the next item was discounted with no new Apply. |

Dropped, not bugs to file:

- Half-krona rounding of one 35 kr line (showed 4 kr off). Unspecified. Do not assert it.
- Postal `123 45`. Unspecified. Do not assert it.
- Username ` standard_user `. Unspecified. Do not assert it. Padded password ` fika123 ` is rejected; that stays in TS-08.
- Whether `fika10` or ` FIKA10 ` match. Unspecified. Do not assert them.
- Whether Remove-all must clear a code that is still visibly active. Unspecified. TS-06 only forbids a hidden code changing the next price, and forbids `Invalid discount code.` while the discount is still in the total.

Ignored: `favicon.ico` 404 in the console. Not a shop bug.
