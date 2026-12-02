import { expect, test } from '@playwright/test';
import { addProduct, applyDiscount, expectEmptyCart, fillCheckout, login, openCart, placeOrder } from './helpers';

const name = 'Ada Lovelace';
const email = 'ada@example.com';

test.describe('checkout', () => {
  test('BUG: 10 Kladdkaka is charged as 9', async ({ page }) => {
    await login(page);
    await addProduct(page, 'product-kladdkaka');
    await openCart(page);

    const increase = page.getByRole('button', { name: 'Increase Kladdkaka' });
    for (let i = 0; i < 9; i += 1) await increase.click();

    await expect(page.getByTestId('qty-kladdkaka')).toHaveText('10');
    await expect(page.getByTestId('cart-badge')).toHaveText('10');
    await expect(page.locator('#discount')).toHaveText('0 kr');

    await placeOrder(page);
    await expect(page.getByRole('heading', { name: 'Thank you for your order!' })).toBeVisible();
    await expect(page.locator('#order-number')).toHaveText(/^FS-\d{6}$/);
    await expect(page.getByTestId('order-total')).toHaveText('450 kr');
  });

  test('BUG: confirmation charges the subtotal instead of the discounted total', async ({ page }) => {
    await login(page);
    await addProduct(page, 'product-kanelbulle');
    await addProduct(page, 'product-kladdkaka');
    await openCart(page);
    await expect(page.locator('#subtotal')).toHaveText('80 kr');

    await applyDiscount(page, 'FIKA10');
    await expect(page.getByRole('status')).toHaveText('Code FIKA10 applied.');
    await expect(page.locator('#discount')).toHaveText('8 kr');
    await expect(page.getByTestId('cart-total')).toHaveText('72 kr');

    await placeOrder(page);
    await expect(page.getByRole('heading', { name: 'Thank you for your order!' })).toBeVisible();
    await expect(page.locator('#order-number')).toHaveText(/^FS-\d{6}$/);
    await expect(page.getByTestId('order-total')).toHaveText('72 kr');
  });

  test('postal codes that are not five digits are rejected', async ({ page }) => {
    await login(page);
    await addProduct(page, 'product-kanelbulle');
    await openCart(page);
    await page.getByRole('button', { name: 'Checkout' }).click();

    for (const postal of ['abcde', '123', '123456']) {
      await fillCheckout(page, name, email, postal);
      await page.getByRole('button', { name: 'Place order' }).click();
      await expect(page.getByRole('heading', { name: 'Checkout' })).toBeVisible();
      await expect(page.getByRole('alert')).toHaveText('Postal code must be 5 digits.');
      await expect(page.getByRole('heading', { name: 'Thank you for your order!' })).toBeHidden();
      await expect(page.locator('#order-number')).toBeHidden();
    }
  });

  test('BUG: postal code 1234 places an order', async ({ page }) => {
    await login(page);
    await addProduct(page, 'product-kanelbulle');
    await openCart(page);
    await page.getByRole('button', { name: 'Checkout' }).click();
    await fillCheckout(page, name, email, '1234');
    await page.getByRole('button', { name: 'Place order' }).click();

    await expect(page.getByRole('heading', { name: 'Thank you for your order!' })).toBeHidden();
    await expect(page.getByRole('alert')).toHaveText('Postal code must be 5 digits.');
    await expect(page.getByRole('heading', { name: 'Checkout' })).toBeVisible();
    await expect(page.locator('#order-number')).toBeHidden();
  });

  test('BUG: postal code 12 34 places an order', async ({ page }) => {
    await login(page);
    await addProduct(page, 'product-kanelbulle');
    await openCart(page);
    await page.getByRole('button', { name: 'Checkout' }).click();
    await fillCheckout(page, name, email, '12 34');
    await page.getByRole('button', { name: 'Place order' }).click();

    await expect(page.getByRole('heading', { name: 'Thank you for your order!' })).toBeHidden();
    await expect(page.getByRole('alert')).toHaveText('Postal code must be 5 digits.');
    await expect(page.getByRole('heading', { name: 'Checkout' })).toBeVisible();
    await expect(page.locator('#order-number')).toBeHidden();
  });

  test('postal code 12345 places the order', async ({ page }) => {
    await login(page);
    await addProduct(page, 'product-kanelbulle');
    await openCart(page);
    await placeOrder(page, '12345');

    await expect(page.getByRole('heading', { name: 'Thank you for your order!' })).toBeVisible();
    await expect(page.locator('#order-number')).toHaveText(/^FS-\d{6}$/);
    await expect(page.getByTestId('order-total')).toHaveText('35 kr');
  });

  test('incomplete or badly shaped checkout details are rejected', async ({ page }) => {
    await login(page);
    await addProduct(page, 'product-kanelbulle');
    await openCart(page);
    await page.getByRole('button', { name: 'Checkout' }).click();

    const rejected: Array<{ name: string; email: string; postal: string; alert: string }> = [
      { name: '', email: '', postal: '', alert: 'All fields are required.' },
      { name: '   ', email: '   ', postal: '   ', alert: 'All fields are required.' },
      { name, email: '', postal: '', alert: 'All fields are required.' },
      { name, email: 'not-an-email', postal: '12345', alert: 'Please enter a valid email address.' },
      { name, email: 'a@b', postal: '11122', alert: 'Please enter a valid email address.' },
      { name, email: 'ada@example', postal: '11122', alert: 'Please enter a valid email address.' },
      { name, email, postal: '123', alert: 'Postal code must be 5 digits.' },
    ];

    for (const row of rejected) {
      await fillCheckout(page, row.name, row.email, row.postal);
      await page.getByRole('button', { name: 'Place order' }).click();
      await expect(page.getByRole('heading', { name: 'Checkout' })).toBeVisible();
      await expect(page.getByRole('alert')).toHaveText(row.alert);
      await expect(page.getByRole('heading', { name: 'Thank you for your order!' })).toBeHidden();
      await expect(page.locator('#order-number')).toBeHidden();
    }
  });

  test('a valid customer places an order and the cart is cleared', async ({ page }) => {
    await login(page);
    await addProduct(page, 'product-kanelbulle');
    await openCart(page);
    await placeOrder(page);

    await expect(page.getByRole('heading', { name: 'Thank you for your order!' })).toBeVisible();
    await expect(page.locator('#order-number')).toHaveText(/^FS-\d{6}$/);
    await expect(page.getByTestId('order-total')).toHaveText('35 kr');
    await expect(page.getByTestId('cart-badge')).toHaveText('0');

    await page.getByRole('button', { name: 'Continue shopping' }).click();
    await expect(page.getByRole('heading', { name: 'Products' })).toBeVisible();
    await expect(page.getByTestId('product-kanelbulle').getByRole('button', { name: 'Add to cart' })).toHaveText(
      'Add to cart',
    );
    await openCart(page);
    await expectEmptyCart(page);
  });
});
