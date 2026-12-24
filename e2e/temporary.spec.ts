import { capture } from './capture';
import { expect, test } from './fixture';

test('アカウント付きの仮登録パスワードを表示して本登録する', async ({
  page,
}) => {
  await page.goto('/temp-passwords/create?application_id=1&account_id=1');
  await expect(page.getByText('Personal', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: '仮登録', exact: true }).click();
  const row = page.getByRole('row').filter({ hasText: 'Portal' });
  await expect(row).toContainText('Personal');
  await row.getByRole('button', { name: '詳細' }).click();
  const field = page.locator('input[readonly]');
  await expect(field).toHaveAttribute('type', 'password');
  await page.getByRole('button', { name: 'パスワードを表示する' }).click();
  await expect(field).toHaveAttribute('type', 'text');
  await expect(field).toHaveValue(/^(?=.*[!@#$%^&*]).{12}$/);
  const password = await field.inputValue();
  await page.getByRole('button', { name: 'パスワードを非表示にする' }).click();
  await expect(field).toHaveAttribute('type', 'password');
  await capture(page, '仮登録したパスワードを再び非表示にした詳細画面');
  const saved = page.waitForResponse(
    (response) =>
      response.url().endsWith('/passwords') &&
      response.request().method() === 'POST'
  );
  await page.getByRole('button', { name: '登録', exact: true }).click();
  const response = await saved;
  expect(response.status()).toBe(200);
  expect(response.request().postDataJSON()).toEqual({
    password: { password, application_id: 1, account_id: 1 },
  });
  await expect(page).toHaveURL(/\/temp-passwords$/);
  await expect(
    page.getByRole('cell', { name: /表示できる仮登録パスワードはありません/ })
  ).toBeVisible();
});

test('アカウントなしで仮登録し、確認ダイアログから削除する', async ({
  page,
}) => {
  await page.goto('/temp-passwords/create?application_id=2');
  await expect(page.getByText('Notes', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: '仮登録', exact: true }).click();
  const row = page.getByRole('row').filter({ hasText: 'Notes' });
  await expect(row.getByRole('cell', { name: '-', exact: true })).toBeVisible();
  await row.getByRole('button', { name: '詳細' }).click();
  await page.getByRole('button', { name: '削除する' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'キャンセル' }).click();
  await expect(dialog).toBeHidden();
  await page.getByRole('button', { name: '削除する' }).click();
  await dialog.getByRole('button', { name: '確認' }).click();
  await expect(dialog).toContainText(
    '指定されたパスフレーズを入力してください。'
  );
  await capture(page, '仮登録の削除確認でフレーズが求められる');
  await dialog.getByPlaceholder('delete').fill('delete');
  await dialog.getByRole('button', { name: '確認' }).click();
  await expect(page).toHaveURL(/\/temp-passwords$/);
  await expect(
    page.getByRole('cell', { name: /表示できる仮登録パスワードはありません/ })
  ).toBeVisible();
});

test('存在しない仮登録対象と廃止済みの未登録パスワード画面は404を表示する', async ({
  page,
}) => {
  await page.goto('/temp-passwords/create?application_id=1&account_id=99999');
  await expect(page.getByText('404 Not Found', { exact: true })).toBeVisible();
  await capture(page, '存在しないアカウントを指定した際の404画面');
  await page.goto('/unregisted-passwords');
  await expect(page.getByText('404 Not Found', { exact: true })).toBeVisible();
});
