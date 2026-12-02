## BUG-01: Quantity of 10 or more is priced and charged as 9
- Severity: high
- Steps: 1. Log in as `standard_user` / `fika123`. 2. Add one Kladdkaka and open the cart. Increase it to 9 and note the line. 3. Increase to 10, then to 11, and then to 15. 4. On another cart, add one Bryggkaffe while Kladdkaka quantity is 10. 5. Check out 10 Kladdkaka with no discount code, name `Ada Lovelace`, email `ada@example.com`, postal code `12345`.
- Expected: The line total is price × quantity. Kladdkaka is `405 kr` at 9, `450 kr` at 10, `495 kr` at 11, and `675 kr` at 15. 10 Kladdkaka plus one Bryggkaffe has subtotal `480 kr`. The badge matches the sum of quantities. `order-total` for 10 Kladdkaka is `450 kr`.
- Actual: Quantity 9 is `405 kr`. From 10 upward the line, subtotal, and cart total stay `405 kr` while the badge shows 10, 11, or 15. 10 Kladdkaka plus one Bryggkaffe totals `435 kr` (405 + 30), not `480 kr`. Checkout charges `405 kr`. Same failure in the quantity 11, quantity 15, mixed-cart, and checkout tests.
- Proven by: tests/cart.spec.ts › BUG: quantity 10 is priced as 9

## BUG-02: A second Apply of FIKA10 adds another 10 percent
- Severity: high
- Steps: 1. Log in as `standard_user` / `fika123`. 2. Add one Kanelbulle and one Kladdkaka. Subtotal is `80 kr`. 3. Apply `FIKA10` once. 4. Click Apply again without changing the field.
- Expected: The second Apply does not add another 10%. Discount stays `8 kr` and the cart total stays `72 kr`.
- Actual: The first Apply is `8 kr` off and total `72 kr`. The second Apply changes that to discount `16 kr` and total `64 kr`.
- Proven by: tests/discount.spec.ts › BUG: a second Apply of FIKA10 adds another 10 percent

## BUG-03: Confirmation charges the subtotal instead of the discounted total
- Severity: high
- Steps: 1. Log in as `standard_user` / `fika123`. 2. Add one Kanelbulle and one Kladdkaka. Subtotal is `80 kr`. 3. Apply `FIKA10` once and stop. 4. Check out with name `Ada Lovelace`, email `ada@example.com`, postal code `12345`.
- Expected: The cart shows discount `8 kr` and total `72 kr`. `order-total` is `72 kr`, not the subtotal `80 kr`.
- Actual: The cart assertions passed at discount `8 kr` and total `72 kr`. `order-total` was `80 kr`. This order used a single Apply, so it is not BUG-02.
- Proven by: tests/checkout.spec.ts › BUG: confirmation charges the subtotal instead of the discounted total

## BUG-04: Remove does not update the cart badge
- Severity: medium
- Steps: 1. Log in as `standard_user` / `fika123`. 2. Add one Kanelbulle and one Bryggkaffe. The badge is `2`. 3. Remove only Kanelbulle. 4. On a fresh cart, remove both lines until the cart is empty. 5. On another fresh cart, add Kladdkaka three times and Remove that one line.
- Expected: After step 3 the badge is `1` and the remaining line is `30 kr`. After steps 4 and 5 the badge is `0`, "Your cart is empty." is shown, and Checkout is hidden. Decrease from quantity 1 does set the badge to `0`.
- Actual: Remove updates the table and the totals, but the badge stays at the old count. One item left is a `30 kr` cart with badge `2`. An empty cart keeps badge `2`, or badge `3` when the removed line had quantity 3. Decrease from 1 still clears the badge. Sibling tests: `BUG: Remove of the last item leaves a stale badge` and `BUG: Remove of a quantity-3 line leaves a stale badge`.
- Proven by: tests/cart.spec.ts › BUG: Remove leaves the badge unchanged beside the remaining item

## BUG-05: Postal codes 1234 and 12 34 place an order
- Severity: medium
- Steps: 1. Log in as `standard_user` / `fika123`. 2. Add one Kanelbulle and open Checkout. 3. Enter name `Ada Lovelace`, email `ada@example.com`, and postal code `1234`, then place the order. 4. Repeat on a new cart with postal code `12 34`.
- Expected: Each code stays on Checkout, the alert is `Postal code must be 5 digits.`, and no order number is shown. `abcde`, `123`, and `123456` already do this. `12345` correctly places the order for `35 kr`. Postal `123 45` is unspecified and is not this bug.
- Actual: `1234` and `12 34` both show `Thank you for your order!` and place an order charged `35 kr`. Sibling test: `BUG: postal code 12 34 places an order`.
- Proven by: tests/checkout.spec.ts › BUG: postal code 1234 places an order

## BUG-06: Invalid discount code leaves the previous discount in the total
- Severity: medium
- Steps: 1. Log in as `standard_user` / `fika123`. 2. Add one Bryggkaffe and open the cart. 3. Apply `FIKA10` once. 4. Replace the field with `NOPE` and Apply.
- Expected: Either the status stays `Code FIKA10 applied.` with discount `3 kr` and total `27 kr`, or the discount returns to `0 kr` and the total returns to `30 kr`. Status `Invalid discount code.` together with the discount still applied is not allowed.
- Actual: Status is `Invalid discount code.` while the discount stays `3 kr` and the total stays `27 kr`. Subtotal is still `30 kr`.
- Proven by: tests/discount.spec.ts › BUG: invalid discount code leaves the previous discount in the total

## BUG-07: A hidden discount still changes the next item's price
- Severity: medium
- Steps: 1. Log in as `standard_user` / `fika123`. 2. Add one Bryggkaffe, open the cart, and Apply `FIKA10` once. 3. Remove that row so the cart is empty. The discount status and the discount amount are not visible. 4. Add Bryggkaffe again. Do not Apply.
- Expected: The new line is full price: subtotal `30 kr`, discount `0 kr`, total `30 kr`. A code that is hidden before the add must not change that price. This does not require Remove to clear a code that is still on screen. A completed order does leave the next cart at full price.
- Actual: With no new Apply, the new cart shows subtotal `30 kr`, discount `3 kr`, total `27 kr`, and status `Code FIKA10 applied.`
- Proven by: tests/discount.spec.ts › BUG: a hidden discount code changes the next item price
