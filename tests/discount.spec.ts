import { expect, type Page, test } from '@playwright/test';
import { addProduct, applyDiscount, login, openCart, placeOrder } from './helpers';

// Either the single FIKA10 rate is still shown, or the discount is gone.
// Invalid + a discount still in the total is not one of those.
async function expectBryggkaffeRateKeptOrCleared(page: Page) {
  await expect.poll(async () => {
    const statusText = (await page.getByRole('status').innerText()).trim();
    const discountText = (await page.locator('#discount').innerText()).trim();
    const totalText = (await page.getByTestId('cart-total').innerText()).trim();
    const kept = statusText === 'Code FIKA10 applied.' && discountText === '3 kr' && totalText === '27 kr';
    const cleared = discountText === '0 kr' && totalText === '30 kr';
    if (kept || cleared) return 'ok';
    return `${statusText} / ${discountText} / ${totalText}`;
  }).toBe('ok');
}

test.describe('discount', () => {
  test('one FIKA10 takes 10 percent off exact-tenth carts', async ({ page }) => {
    await login(page);
    await addProduct(page, 'product-kaffe');
    await openCart(page);
    await expect(page.locator('#subtotal')).toHaveText('30 kr');
    await applyDiscount(page, 'FIKA10');
    await expect(page.getByRole('status')).toHaveText('Code FIKA10 applied.');
    await expect(page.locator('#discount')).toHaveText('3 kr');
    await expect(page.getByTestId('cart-total')).toHaveText('27 kr');

    await page.getByRole('button', { name: 'Increase Bryggkaffe' }).click();
    await expect(page.getByTestId('qty-kaffe')).toHaveText('2');
    await expect(page.locator('#subtotal')).toHaveText('60 kr');
    await expect(page.locator('#discount')).toHaveText('6 kr');
    await expect(page.getByTestId('cart-total')).toHaveText('54 kr');

    await login(page);
    await addProduct(page, 'product-kanelbulle', 2);
    await openCart(page);
    await expect(page.locator('#subtotal')).toHaveText('70 kr');
    await applyDiscount(page, 'FIKA10');
    await expect(page.getByRole('status')).toHaveText('Code FIKA10 applied.');
    await expect(page.locator('#discount')).toHaveText('7 kr');
    await expect(page.getByTestId('cart-total')).toHaveText('63 kr');

    await login(page);
    await addProduct(page, 'product-kladdkaka', 2);
    await openCart(page);
    await expect(page.locator('#subtotal')).toHaveText('90 kr');
    await applyDiscount(page, 'FIKA10');
    await expect(page.getByRole('status')).toHaveText('Code FIKA10 applied.');
    await expect(page.locator('#discount')).toHaveText('9 kr');
    await expect(page.getByTestId('cart-total')).toHaveText('81 kr');
  });

  test('BUG: a second Apply of FIKA10 adds another 10 percent', async ({ page }) => {
    await login(page);
    await addProduct(page, 'product-kanelbulle');
    await addProduct(page, 'product-kladdkaka');
    await openCart(page);
    await expect(page.locator('#subtotal')).toHaveText('80 kr');

    await applyDiscount(page, 'FIKA10');
    await expect(page.getByRole('status')).toHaveText('Code FIKA10 applied.');
    await expect(page.locator('#discount')).toHaveText('8 kr');
    await expect(page.getByTestId('cart-total')).toHaveText('72 kr');

    await page.getByRole('button', { name: 'Apply' }).click();
    await expect.soft(page.locator('#discount')).toHaveText('8 kr');
    await expect.soft(page.getByTestId('cart-total')).toHaveText('72 kr');
  });

  test('BUG: invalid discount code leaves the previous discount in the total', async ({ page }) => {
    await login(page);
    await addProduct(page, 'product-kaffe');
    await openCart(page);
    await applyDiscount(page, 'FIKA10');
    await expect(page.getByRole('status')).toHaveText('Code FIKA10 applied.');
    await expect(page.locator('#subtotal')).toHaveText('30 kr');
    await expect(page.locator('#discount')).toHaveText('3 kr');
    await expect(page.getByTestId('cart-total')).toHaveText('27 kr');

    await applyDiscount(page, 'NOPE');
    await expectBryggkaffeRateKeptOrCleared(page);
  });

  test('BUG: a hidden discount code changes the next item price', async ({ page }) => {
    await login(page);
    await addProduct(page, 'product-kaffe');
    await openCart(page);
    await applyDiscount(page, 'FIKA10');
    await expect(page.locator('#discount')).toHaveText('3 kr');
    await expect(page.getByTestId('cart-total')).toHaveText('27 kr');

    await page.getByTestId('cart-row-kaffe').getByRole('button', { name: 'Remove' }).click();
    await expect(page.getByText('Your cart is empty.', { exact: true })).toBeVisible();
    // The code is not on screen while the cart is empty, so it must not change the next price.
    await expect(page.getByRole('status')).toBeHidden();
    await expect(page.locator('#discount')).toBeHidden();

    await page.getByRole('button', { name: 'Products' }).click();
    await addProduct(page, 'product-kaffe');
    await openCart(page);

    await expect(page.locator('#subtotal')).toHaveText('30 kr');
    await expect.soft(page.locator('#discount')).toHaveText('0 kr');
    await expect.soft(page.getByTestId('cart-total')).toHaveText('30 kr');
  });

  test('a completed order leaves the next cart at full price', async ({ page }) => {
    await login(page);
    await addProduct(page, 'product-kaffe');
    await openCart(page);
    await applyDiscount(page, 'FIKA10');
    await expect(page.getByTestId('cart-total')).toHaveText('27 kr');

    await placeOrder(page);
    await expect(page.getByRole('heading', { name: 'Thank you for your order!' })).toBeVisible();
    await page.getByRole('button', { name: 'Continue shopping' }).click();
    await expect(page.getByRole('heading', { name: 'Products' })).toBeVisible();

    await addProduct(page, 'product-kaffe');
    await openCart(page);
    await expect(page.locator('#subtotal')).toHaveText('30 kr');
    await expect(page.locator('#discount')).toHaveText('0 kr');
    await expect(page.getByTestId('cart-total')).toHaveText('30 kr');
    await expect(page.getByRole('status')).not.toHaveText('Code FIKA10 applied.');
  });
});
