import { test as base, expect } from '@playwright/test';
import { credentials } from './mock/credentials';
import { mockURL } from './urls';

export { expect };

export const guestTest = base.extend<{ resetMock: void }>({
  resetMock: [
    async ({ request }, provide) => {
      const response = await request.post(mockURL + '/reset');
      expect(response.status()).toBe(204);
      await provide();
    },
    { auto: true },
  ],
});

export const test = guestTest.extend({
  page: async ({ page }, provide) => {
    await page.goto('/login');
    await page.getByLabel('メールアドレス').fill(credentials.email);
    await page.getByLabel('パスワード').fill(credentials.password);
    await page.getByRole('button', { name: 'ログイン' }).click();
    await expect(page).toHaveURL(/\/applications$/);
    await provide(page);
  },
});
