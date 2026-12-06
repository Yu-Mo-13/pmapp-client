import { capture } from './capture';
import { test, expect } from './fixture';

test('サイドバーから画面を切り替え、ブラウザーで戻ると現在地が復元される', async ({
  page,
}) => {
  await page.goto('/passwords');
  const sidebar = page.getByRole('navigation', {
    name: 'メインナビゲーション',
    exact: true,
  });
  const passwords = sidebar.getByRole('link', { name: 'パスワード検索' });
  const applications = sidebar.getByRole('link', {
    name: 'アプリケーション一覧',
  });
  await expect(passwords).toHaveAttribute('aria-current', 'page');
  await applications.click();
  await expect(page).toHaveURL(/\/applications$/);
  await expect(applications).toHaveAttribute('aria-current', 'page');
  await expect(passwords).not.toHaveAttribute('aria-current', 'page');

  await capture(page, '移動先のアプリケーション一覧が選択中になる');
  await page.goBack();
  await expect(page).toHaveURL(/\/passwords$/);
  await expect(passwords).toHaveAttribute('aria-current', 'page');
  await capture(page, 'ブラウザーで戻るとパスワード検索が選択中になる');
});

test.describe('モバイルナビゲーション', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('メニューを開閉し、選択した画面へ移動するとメニューが閉じる', async ({
    page,
  }) => {
    await page.goto('/passwords');
    const open = page.getByRole('button', { name: 'メニューを開く' });
    const close = page.getByRole('button', { name: 'メニューを閉じる' });
    const mobileMenu = page.getByRole('navigation', {
      name: 'モバイルメインナビゲーション',
    });

    // The desktop sidebar mounts when the asynchronous menu request finishes.
    await expect(
      page.locator('nav[aria-label="メインナビゲーション"]')
    ).toBeAttached();
    await open.click();
    await expect(mobileMenu).toBeVisible();
    await expect(close).toHaveAttribute('aria-expanded', 'true');
    await capture(page, 'モバイル幅でナビゲーションが開く');
    await close.click();
    await expect(mobileMenu).toBeHidden();

    await open.click();
    await mobileMenu.getByRole('link', { name: 'アカウント一覧' }).click();
    await expect(page).toHaveURL(/\/accounts$/);
    await expect(mobileMenu).toBeHidden();
    await expect(open).toHaveAttribute('aria-expanded', 'false');
    await capture(
      page,
      '画面を選択するとメニューが閉じ、アカウント一覧が表示される'
    );
    await open.click();
    await expect(
      mobileMenu.getByRole('link', { name: 'アカウント一覧' })
    ).toHaveAttribute('aria-current', 'page');
  });
});
