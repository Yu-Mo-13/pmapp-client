import { capture } from './capture';
import { devices, type Page } from '@playwright/test';
import { guestTest, test, expect } from './fixture';
import { credentials, mobileUser, webUser } from './mock/credentials';

async function submitLogin(page: Page, email: string, password: string) {
  await page.getByLabel('メールアドレス').fill(email);
  await page.getByLabel('パスワード', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'ログイン' }).click();
}

function emulateDevice(deviceName: string) {
  const { userAgent, viewport, isMobile, hasTouch } = devices[deviceName];
  guestTest.use({ userAgent, viewport, isMobile, hasTouch });
}

guestTest(
  '未ログイン時の保護画面、認証失敗、再試行、ログアウト',
  async ({ page }) => {
    await page.goto('/accounts');
    await expect(page).toHaveURL(/\/login(?:\?|$)/);
    await submitLogin(page, credentials.email, 'incorrect-password');
    await expect(
      page.getByText('ログインに失敗しました。', { exact: true })
    ).toBeVisible();
    await capture(page, '誤ったパスワードでログインするとエラーが表示される');
    await submitLogin(page, credentials.email, credentials.password);
    await expect(
      page.getByRole('link', { name: credentials.name })
    ).toBeVisible();
    await capture(page, '再試行後に管理者名とログアウトボタンが表示される');
    await page.getByRole('button', { name: 'ログアウト' }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.goto('/accounts');
    await expect(page).toHaveURL(/\/login(?:\?|$)/);
  }
);

for (const deviceName of ['iPhone 13', 'Pixel 7']) {
  guestTest.describe(deviceName, () => {
    emulateDevice(deviceName);

    for (const user of [credentials, webUser]) {
      guestTest(
        `${deviceName} で ${user.name} のログインを拒否する`,
        async ({ page, context }) => {
          await page.goto('/login');
          await submitLogin(page, user.email, user.password);

          await expect(
            page.getByText('ログインに失敗しました。')
          ).toBeVisible();
          await expect(page).toHaveURL(/\/login$/);
          const cookies = await context.cookies();
          expect(cookies.map(({ name }) => name)).not.toContain('auth_token');
          expect(cookies.map(({ name }) => name)).not.toContain(
            'auth_user_name'
          );
          await capture(page, '認証 Cookie を発行せずログインエラーを表示する');
        }
      );
    }

    guestTest(
      `${deviceName} でモバイル一般ユーザーがログインできる`,
      async ({ page }) => {
        await page.goto('/login');
        await submitLogin(page, mobileUser.email, mobileUser.password);

        await expect(page).toHaveURL(/\/passwords$/);
        await capture(page, 'モバイル一般ユーザーがパスワード検索へ遷移する');
      }
    );
  });
}

for (const deviceName of ['iPad Mini', 'Galaxy Tab S4']) {
  guestTest.describe(deviceName, () => {
    emulateDevice(deviceName);

    for (const { user, destination } of [
      { user: credentials, destination: '/applications' },
      { user: webUser, destination: '/passwords' },
      { user: mobileUser, destination: '/passwords' },
    ]) {
      guestTest(
        `${deviceName} で ${user.name} がログインできる`,
        async ({ page }) => {
          await page.goto('/login');
          await submitLogin(page, user.email, user.password);

          await expect(page).toHaveURL(destination);
          await capture(page, 'タブレットでロールに応じた初期画面へ遷移する');
        }
      );
    }
  });
}

for (const user of [webUser, mobileUser]) {
  guestTest(
    user.name + ' は検索画面から管理者専用画面へアクセスできない',
    async ({ page }) => {
      await page.goto('/login');
      await submitLogin(page, user.email, user.password);
      await expect(page).toHaveURL(/\/passwords$/);
      const navigation = page.getByRole('navigation', {
        name: 'メインナビゲーション',
        exact: true,
      });
      await expect(
        navigation.getByRole('link', { name: 'パスワード検索' })
      ).toBeVisible();
      await expect(
        navigation.getByRole('link', { name: 'アプリケーション一覧' })
      ).toHaveCount(0);
      await capture(
        page,
        '検索画面のナビゲーションに管理者メニューが表示されない'
      );
      await page.goto('/applications');
      await expect(
        page.getByText('指定したページが見つかりませんでした。')
      ).toBeVisible();
      await capture(
        page,
        '管理者専用のURLを開くとページが見つからない旨が表示される'
      );
    }
  );
}

test('プロフィール更新でヘッダーに氏名を即時反映し、メール変更は確認待ちになる', async ({
  page,
}) => {
  await page.getByRole('link', { name: credentials.name }).click();
  const name = page.getByLabel('氏名');
  const email = page.getByLabel('メールアドレス');
  await expect(name).toHaveValue(credentials.name);
  await expect(email).toHaveValue(credentials.email);
  await name.fill('E2E 更新後');
  await email.fill('pending@example.test');
  await page.getByRole('button', { name: '変更する' }).click();
  await expect(page.getByRole('link', { name: 'E2E 更新後' })).toBeVisible();
  await expect(page.getByText('プロフィールを更新しました。')).toBeVisible();
  await expect(
    page.getByText(/新しいメールアドレス宛に確認メールを送信しました/)
  ).toBeVisible();
  await capture(
    page,
    '更新した氏名がヘッダーに反映され、メールの確認待ちが表示される'
  );
  await page.reload();
  await expect(name).toHaveValue('E2E 更新後');
  await expect(email).toHaveValue(credentials.email);
});

test('現在のパスワードの誤りを訂正し、変更後のパスワードでログインできる', async ({
  page,
}) => {
  await page.goto('/profile');
  const current = page.getByLabel('現在のパスワード');
  const password = page.getByLabel('新しいパスワード', { exact: true });
  const save = page.getByRole('button', { name: '変更する' });
  const newPassword = 'Updated-Example123!';
  await current.fill('incorrect-password');
  await password.fill(newPassword);
  await page.getByLabel('新しいパスワード（確認）').fill(newPassword);
  await save.click();
  await expect(
    page.getByText('現在のパスワードが正しくありません。')
  ).toBeVisible();
  await capture(page, '現在のパスワードが誤っている場合のエラー');
  await current.fill(credentials.password);
  await save.click();
  await expect(page.getByText('パスワードを変更しました。')).toBeVisible();
  await capture(page, 'パスワード変更の成功メッセージ');
  await expect(password).toHaveValue('');
  await page.getByRole('button', { name: 'ログアウト' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await submitLogin(page, credentials.email, newPassword);
  await expect(page).toHaveURL(/\/applications$/);
});
