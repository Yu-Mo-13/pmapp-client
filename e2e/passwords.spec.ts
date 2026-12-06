import { capture } from './capture';
import { expect, test } from './fixture';

test('パスワード一覧を絞り込み、未登録のアプリで取得結果を確認する', async ({
  page,
}) => {
  await page.goto('/passwords');
  const portal = page.getByRole('row', { name: /Portal.*Personal/ });
  const notes = page.getByRole('row', { name: /Notes.*アカウントなし/ });
  await expect(portal).toBeVisible();
  await expect(notes).toBeVisible();

  await page.getByRole('combobox').selectOption({ label: 'Notes' });
  await expect(page).toHaveURL(/application_id=2/);
  await expect(portal).toHaveCount(0);
  await notes.getByRole('button', { name: '取得' }).click();
  await expect(
    page.getByText('最新パスワードが見つかりません。条件を確認してください。')
  ).toBeVisible();

  await capture(
    page,
    'Notes で絞り込み、未登録のパスワードを取得した際のメッセージ'
  );
  await page.getByRole('combobox').selectOption('');
  await expect(portal).toBeVisible();
});

test('桁数を指定して生成したパスワードをアカウントに登録し、最新値をコピーする', async ({
  page,
  context,
}) => {
  await page.goto('/passwords');
  await page.getByRole('button', { name: '新規登録' }).click();
  const account = page.locator('select[name="account_id"]');
  await expect(account).toBeDisabled();
  await page
    .locator('select[name="application_id"]')
    .selectOption({ label: 'Portal' });
  await account.selectOption({ label: 'Personal' });
  await page.getByRole('spinbutton').fill('14');
  await page.getByRole('button', { name: '生成' }).click();
  const input = page.locator('input[name="password"]');
  await expect(input).toHaveValue(/^.{14}$/);
  const generated = await input.inputValue();
  await page.getByRole('button', { name: '登録', exact: true }).click();
  await expect(page).toHaveURL(/\/passwords$/);

  await context.grantPermissions(['clipboard-read', 'clipboard-write'], {
    origin: new URL(page.url()).origin,
  });
  await page
    .getByRole('row', { name: /Portal.*Personal/ })
    .getByRole('button', { name: '取得' })
    .click();
  await expect(page.getByText('パスワードをコピーしました。')).toBeVisible();
  await capture(
    page,
    '生成したパスワードを登録し、最新値をコピーした成功メッセージ'
  );
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    generated
  );
});

test('登録エラーを修正してアカウントなしで登録し、作成画面をキャンセルできる', async ({
  page,
}) => {
  await page.goto('/passwords/create');
  await page
    .locator('select[name="application_id"]')
    .selectOption({ label: 'Notes' });
  await expect(page.locator('select[name="account_id"]')).toBeDisabled();
  await page.getByRole('button', { name: '登録', exact: true }).click();
  await expect(page.getByText('パスワードは必須です。')).toBeVisible();
  await capture(page, '未入力のパスワードに対する必須エラー');
  await page.locator('input[name="password"]').fill('example-notes-password');
  await page.getByRole('button', { name: '登録', exact: true }).click();
  await expect(page).toHaveURL(/\/passwords$/);
  const notes = page.getByRole('row', { name: /Notes.*アカウントなし/ });
  await expect(notes.getByRole('cell').first()).not.toHaveText('-');
  await capture(page, 'アカウントなしの Notes に登録日時が表示される');
  await page.getByRole('button', { name: '新規登録' }).click();
  await page.getByRole('link', { name: 'キャンセル' }).click();
  await expect(page).toHaveURL(/\/passwords$/);
});

test('モバイルで自動コピーが許可されないときは手動コピー画面を開閉できる', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined });
    Object.defineProperty(document, 'execCommand', { value: () => false });
  });
  await page.goto('/passwords');
  await page.getByRole('button', { name: /Portal.*Personal/ }).click();
  const dialog = page.getByRole('dialog', {
    name: 'パスワードを手動でコピーしてください',
  });
  await expect(dialog.getByRole('textbox')).toHaveValue(
    'example-portal-password'
  );
  await capture(
    page,
    '自動コピーできないときに表示されるモバイルの手動コピー画面（モック値）'
  );
  await dialog.getByRole('button', { name: '閉じる' }).click();
  await expect(dialog).toHaveCount(0);
});
