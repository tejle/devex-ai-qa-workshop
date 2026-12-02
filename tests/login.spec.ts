import { expect, type Page, test } from '@playwright/test';
import { addProduct, login, submitLogin } from './helpers';

async function expectLoginRejected(page: Page, message: string) {
  await expect(page.getByRole('alert')).toHaveText(message);
  await expect(page.getByRole('heading', { name: 'Log in' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Products' })).toBeHidden();
  await expect(page.getByRole('button', { name: /^Cart/ })).toBeHidden();
  await expect(page.getByRole('button', { name: 'Log out' })).toBeHidden();
}

test.describe('login', () => {
  test('empty username or password is rejected', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('button', { name: 'Log in' }).click();
    await expectLoginRejected(page, 'Username and password are required.');

    await page.getByRole('textbox', { name: 'Username' }).fill('standard_user');
    await page.getByRole('button', { name: 'Log in' }).click();
    await expectLoginRejected(page, 'Username and password are required.');

    await page.getByRole('textbox', { name: 'Username' }).fill('');
    await page.getByRole('textbox', { name: 'Password' }).fill('fika123');
    await page.getByRole('button', { name: 'Log in' }).click();
    await expectLoginRejected(page, 'Username and password are required.');
  });

  test('unknown user or wrong password is rejected', async ({ page }) => {
    await page.goto('/');

    await submitLogin(page, 'standard_user', 'wrong');
    await expectLoginRejected(page, 'Username and password do not match.');

    await submitLogin(page, 'Standard_user', 'fika123');
    await expectLoginRejected(page, 'Username and password do not match.');

    await submitLogin(page, 'LOCKED_USER', 'fika123');
    await expectLoginRejected(page, 'Username and password do not match.');

    await submitLogin(page, 'standard_user', ' fika123 ');
    await expectLoginRejected(page, 'Username and password do not match.');
  });

  test('locked user sees the locked-out message', async ({ page }) => {
    await page.goto('/');
    await submitLogin(page, 'locked_user', 'fika123');
    await expectLoginRejected(page, 'Sorry, this user has been locked out.');
  });

  test('standard user can log in', async ({ page }) => {
    await page.goto('/');
    await submitLogin(page);
    await expect(page.getByRole('heading', { name: 'Products' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Log out' })).toBeVisible();
  });

  test('logout returns to the login view and hides the shop', async ({ page }) => {
    await login(page);
    await page.getByRole('button', { name: 'Log out' }).click();

    await expect(page.getByRole('heading', { name: 'Log in' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Products' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Products' })).toBeHidden();
    await expect(page.getByRole('button', { name: /^Cart/ })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Log out' })).toBeHidden();
  });

  test('reload shows the login view with no error', async ({ page }) => {
    await login(page);
    await addProduct(page, 'product-kaffe');
    await page.reload();

    await expect(page.getByRole('heading', { name: 'Log in' })).toBeVisible();
    await expect(page.getByRole('alert')).toBeEmpty();
    await expect(page.getByRole('heading', { name: 'Products' })).toBeHidden();
    await expect(page.getByRole('button', { name: /^Cart/ })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Log out' })).toBeHidden();
  });
});
