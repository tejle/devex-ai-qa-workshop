import { expect, type Locator, type Page } from '@playwright/test';

export async function submitLogin(page: Page, username = 'standard_user', password = 'fika123') {
  await page.getByRole('textbox', { name: 'Username' }).fill(username);
  await page.getByRole('textbox', { name: 'Password' }).fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();
}

export async function login(page: Page, username = 'standard_user', password = 'fika123') {
  await page.goto('/');
  await submitLogin(page, username, password);
  await expect(page.getByRole('heading', { name: 'Products' })).toBeVisible();
}

export async function addProduct(page: Page, productTestId: string, times = 1) {
  const add = page.getByTestId(productTestId).getByRole('button', { name: 'Add to cart' });
  for (let i = 0; i < times; i += 1) {
    await expect(add).toHaveText('Add to cart');
    await add.click();
  }
}

export async function openCart(page: Page) {
  await page.getByRole('button', { name: /^Cart/ }).click();
  await expect(page.getByRole('heading', { name: 'Your cart' })).toBeVisible();
}

export async function applyDiscount(page: Page, code: string) {
  await page.getByRole('textbox', { name: 'Discount code' }).fill(code);
  await page.getByRole('button', { name: 'Apply' }).click();
}

export async function fillCheckout(page: Page, name: string, email: string, postal: string) {
  await page.getByRole('textbox', { name: 'Full name' }).fill(name);
  await page.getByRole('textbox', { name: 'Email' }).fill(email);
  await page.getByRole('textbox', { name: 'Postal code' }).fill(postal);
}

export async function placeOrder(page: Page, postal = '12345') {
  await page.getByRole('button', { name: 'Checkout' }).click();
  await fillCheckout(page, 'Ada Lovelace', 'ada@example.com', postal);
  await page.getByRole('button', { name: 'Place order' }).click();
}

// Unit price and line total are separate cells. exact: true keeps "45 kr" off "450 kr".
export function priceCell(page: Page, rowTestId: string, amount: string): Locator {
  return page.getByTestId(rowTestId).getByRole('cell', { name: amount, exact: true });
}

export async function expectEmptyCart(page: Page) {
  await expect(page.getByText('Your cart is empty.', { exact: true })).toBeVisible();
  await expect(page.getByTestId('cart-badge')).toHaveText('0');
  await expect(page.getByRole('button', { name: 'Checkout' })).toBeHidden();
}
