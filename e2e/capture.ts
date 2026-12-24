import { test, type Page } from '@playwright/test';

export async function capture(page: Page, caption: string) {
  await test.info().attach(caption, {
    body: await page.screenshot({ fullPage: true, animations: 'disabled' }),
    contentType: 'image/png',
  });
}
