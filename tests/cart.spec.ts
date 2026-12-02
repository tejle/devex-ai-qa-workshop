import { expect, test } from '@playwright/test';
import { addProduct, expectEmptyCart, login, openCart, priceCell, submitLogin } from './helpers';

test.describe('cart', () => {
  test('BUG: quantity 10 is priced as 9', async ({ page }) => {
    await login(page);
    await addProduct(page, 'product-kladdkaka');
    await openCart(page);

    const increase = page.getByRole('button', { name: 'Increase Kladdkaka' });
    for (let i = 0; i < 8; i += 1) await increase.click();

    await expect(page.getByTestId('qty-kladdkaka')).toHaveText('9');
    await expect(page.getByTestId('cart-badge')).toHaveText('9');
    await expect(priceCell(page, 'cart-row-kladdkaka', '405 kr')).toBeVisible();
    await expect(page.locator('#subtotal')).toHaveText('405 kr');
    await expect(page.getByTestId('cart-total')).toHaveText('405 kr');
    await expect(page.locator('#discount')).toHaveText('0 kr');

    await increase.click();
    await expect(page.getByTestId('qty-kladdkaka')).toHaveText('10');
    await expect(page.getByTestId('cart-badge')).toHaveText('10');
    await expect.soft(page.locator('#subtotal')).toHaveText('450 kr');
    await expect.soft(page.getByTestId('cart-total')).toHaveText('450 kr');
    await expect.soft(page.getByTestId('cart-row-kladdkaka')).toContainText('450 kr');
  });

  test('BUG: quantity 11 is priced as 9', async ({ page }) => {
    await login(page);
    await addProduct(page, 'product-kladdkaka');
    await openCart(page);

    const increase = page.getByRole('button', { name: 'Increase Kladdkaka' });
    for (let i = 0; i < 10; i += 1) await increase.click();

    await expect(page.getByTestId('qty-kladdkaka')).toHaveText('11');
    await expect(page.getByTestId('cart-badge')).toHaveText('11');
    await expect.soft(page.locator('#subtotal')).toHaveText('495 kr');
    await expect.soft(page.getByTestId('cart-total')).toHaveText('495 kr');
    await expect.soft(page.getByTestId('cart-row-kladdkaka')).toContainText('495 kr');
  });

  test('BUG: quantity 15 is priced as 9', async ({ page }) => {
    await login(page);
    await addProduct(page, 'product-kladdkaka');
    await openCart(page);

    const increase = page.getByRole('button', { name: 'Increase Kladdkaka' });
    for (let i = 0; i < 14; i += 1) await increase.click();

    await expect(page.getByTestId('qty-kladdkaka')).toHaveText('15');
    await expect(page.getByTestId('cart-badge')).toHaveText('15');
    await expect.soft(page.locator('#subtotal')).toHaveText('675 kr');
    await expect.soft(page.getByTestId('cart-total')).toHaveText('675 kr');
    await expect.soft(page.getByTestId('cart-row-kladdkaka')).toContainText('675 kr');
  });

  test('BUG: 10 Kladdkaka plus Bryggkaffe subtotal ignores units above 9', async ({ page }) => {
    await login(page);
    await addProduct(page, 'product-kladdkaka');
    await openCart(page);

    const increase = page.getByRole('button', { name: 'Increase Kladdkaka' });
    for (let i = 0; i < 9; i += 1) await increase.click();
    await expect(page.getByTestId('qty-kladdkaka')).toHaveText('10');

    await page.getByRole('button', { name: 'Products' }).click();
    await addProduct(page, 'product-kaffe');
    await openCart(page);

    await expect(page.getByTestId('qty-kaffe')).toHaveText('1');
    await expect(priceCell(page, 'cart-row-kaffe', '30 kr')).toHaveCount(2);
    await expect(page.getByTestId('cart-badge')).toHaveText('11');
    await expect(page.locator('#discount')).toHaveText('0 kr');
    await expect.soft(page.locator('#subtotal')).toHaveText('480 kr');
    await expect.soft(page.getByTestId('cart-total')).toHaveText('480 kr');
    await expect.soft(page.getByTestId('cart-row-kladdkaka')).toContainText('450 kr');
  });

  test('BUG: Remove leaves the badge unchanged beside the remaining item', async ({ page }) => {
    await login(page);
    await addProduct(page, 'product-kanelbulle');
    await addProduct(page, 'product-kaffe');
    await expect(page.getByTestId('cart-badge')).toHaveText('2');
    await openCart(page);

    await page.getByTestId('cart-row-kanelbulle').getByRole('button', { name: 'Remove' }).click();

    await expect(page.getByTestId('cart-row-kanelbulle')).toHaveCount(0);
    await expect(priceCell(page, 'cart-row-kaffe', '30 kr')).toHaveCount(2);
    await expect(page.locator('#subtotal')).toHaveText('30 kr');
    await expect(page.getByTestId('cart-total')).toHaveText('30 kr');
    await expect(page.getByTestId('cart-badge')).toHaveText('1');
  });

  test('BUG: Remove of the last item leaves a stale badge', async ({ page }) => {
    await login(page);
    await addProduct(page, 'product-kanelbulle');
    await addProduct(page, 'product-kaffe');
    await openCart(page);

    await page.getByTestId('cart-row-kanelbulle').getByRole('button', { name: 'Remove' }).click();
    await page.getByTestId('cart-row-kaffe').getByRole('button', { name: 'Remove' }).click();

    await expect(page.getByText('Your cart is empty.', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Checkout' })).toBeHidden();
    await expect(page.getByTestId('cart-badge')).toHaveText('0');
  });

  test('BUG: Remove of a quantity-3 line leaves a stale badge', async ({ page }) => {
    await login(page);
    await addProduct(page, 'product-kladdkaka', 3);
    await expect(page.getByTestId('cart-badge')).toHaveText('3');
    await openCart(page);
    await expect(page.getByTestId('qty-kladdkaka')).toHaveText('3');
    await expect(page.getByTestId(/^cart-row-/)).toHaveCount(1);

    await page.getByTestId('cart-row-kladdkaka').getByRole('button', { name: 'Remove' }).click();

    await expect(page.getByText('Your cart is empty.', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Checkout' })).toBeHidden();
    await expect(page.getByTestId('cart-badge')).toHaveText('0');
  });

  test('quantities 1 to 9 keep the badge and totals in step', async ({ page }) => {
    await login(page);
    await addProduct(page, 'product-kanelbulle', 2);
    await addProduct(page, 'product-kaffe');
    await addProduct(page, 'product-prinsesstarta');
    await addProduct(page, 'product-kladdkaka');
    await expect(page.getByTestId('cart-badge')).toHaveText('5');
    await openCart(page);

    await expect(page.getByTestId(/^cart-row-/)).toHaveText([
      /Kanelbulle/,
      /Bryggkaffe/,
      /Prinsesstårta/,
      /Kladdkaka/,
    ]);
    await expect(page.getByTestId('qty-kanelbulle')).toHaveText('2');
    await expect(priceCell(page, 'cart-row-kanelbulle', '70 kr')).toBeVisible();
    await expect(priceCell(page, 'cart-row-kaffe', '30 kr')).toHaveCount(2);
    await expect(priceCell(page, 'cart-row-prinsesstarta', '59 kr')).toHaveCount(2);
    await expect(priceCell(page, 'cart-row-kladdkaka', '45 kr')).toHaveCount(2);
    await expect(page.locator('#discount')).toHaveText('0 kr');
    await expect(page.locator('#subtotal')).toHaveText('204 kr');
    await expect(page.getByTestId('cart-total')).toHaveText('204 kr');

    const increase = page.getByRole('button', { name: 'Increase Kanelbulle' });
    for (let i = 0; i < 7; i += 1) await increase.click();

    await expect(page.getByTestId('qty-kanelbulle')).toHaveText('9');
    await expect(page.getByTestId('cart-badge')).toHaveText('12');
    await expect(priceCell(page, 'cart-row-kanelbulle', '315 kr')).toBeVisible();
    await expect(priceCell(page, 'cart-row-kaffe', '30 kr')).toHaveCount(2);
    await expect(priceCell(page, 'cart-row-prinsesstarta', '59 kr')).toHaveCount(2);
    await expect(priceCell(page, 'cart-row-kladdkaka', '45 kr')).toHaveCount(2);
    await expect(page.locator('#subtotal')).toHaveText('449 kr');
    await expect(page.getByTestId('cart-total')).toHaveText('449 kr');
  });

  test('decrease from 1 removes the line and the badge', async ({ page }) => {
    await login(page);
    await addProduct(page, 'product-kanelbulle');
    await expect(page.getByTestId('cart-badge')).toHaveText('1');
    await openCart(page);
    await expect(page.getByTestId('cart-total')).toHaveText('35 kr');

    await page.getByRole('button', { name: 'Decrease Kanelbulle' }).click();
    await expect(page.getByTestId('cart-row-kanelbulle')).toHaveCount(0);
    await expect(page.getByTestId('qty-kanelbulle')).toHaveCount(0);
    await expectEmptyCart(page);

    await page.getByRole('button', { name: 'Products' }).click();
    await addProduct(page, 'product-kaffe', 2);
    await expect(page.getByTestId('cart-badge')).toHaveText('2');
    await openCart(page);

    await page.getByRole('button', { name: 'Decrease Bryggkaffe' }).click();
    await expect(page.getByTestId('qty-kaffe')).toHaveText('1');
    await expect(priceCell(page, 'cart-row-kaffe', '30 kr')).toHaveCount(2);
    await expect(page.getByTestId('cart-badge')).toHaveText('1');
    await expect(page.getByTestId('cart-total')).toHaveText('30 kr');

    await page.getByRole('button', { name: 'Decrease Bryggkaffe' }).click();
    await expect(page.getByTestId('cart-row-kaffe')).toHaveCount(0);
    await expect(page.getByTestId('qty-kaffe')).toHaveCount(0);
    await expectEmptyCart(page);
  });

  test('the next login starts with an empty cart', async ({ page }) => {
    await login(page);
    await addProduct(page, 'product-kaffe');
    await expect(page.getByTestId('cart-badge')).toHaveText('1');
    await page.getByRole('button', { name: 'Log out' }).click();

    await submitLogin(page);
    await expect(page.getByRole('heading', { name: 'Products' })).toBeVisible();
    await expect(page.getByTestId('cart-badge')).toHaveText('0');
    await openCart(page);
    await expectEmptyCart(page);
  });

  test('a second add of the same product increments one row', async ({ page }) => {
    await login(page);
    const add = page.getByTestId('product-kanelbulle').getByRole('button', { name: 'Add to cart' });
    await expect(add).toHaveText('Add to cart');
    await add.click();
    await expect(add).toHaveText('Add to cart');
    await add.click();

    await expect(page.getByTestId('cart-badge')).toHaveText('2');
    await openCart(page);
    await expect(page.getByTestId(/^cart-row-/)).toHaveCount(1);
    await expect(page.getByTestId('qty-kanelbulle')).toHaveText('2');
    await expect(priceCell(page, 'cart-row-kanelbulle', '70 kr')).toBeVisible();
    await expect(page.getByTestId('cart-row-kaffe')).toHaveCount(0);
    await expect(page.getByTestId('cart-row-prinsesstarta')).toHaveCount(0);
    await expect(page.getByTestId('cart-row-kladdkaka')).toHaveCount(0);
    await expect(page.locator('#subtotal')).toHaveText('70 kr');
    await expect(page.getByTestId('cart-total')).toHaveText('70 kr');
  });
});
