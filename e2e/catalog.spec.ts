import { capture } from './capture';
import type { Page } from '@playwright/test';
import { expect, test } from './fixture';

async function deleteFromDetail(page: Page, list: string, name: string) {
  await page.getByRole('button', { name: '削除する' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText(name);
  await dialog.getByRole('button', { name: '確認' }).click();
  await expect(dialog).toContainText(
    '指定されたパスフレーズを入力してください。'
  );
  await capture(page, '削除対象名と確認フレーズの入力エラー');
  await dialog.getByRole('button', { name: 'キャンセル' }).click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole('button', { name: '削除する' }).click();
  await dialog.getByRole('textbox').fill('delete');
  await dialog.getByRole('button', { name: '確認' }).click();
  await expect(page).toHaveURL(new RegExp('/' + list + '$'));
  await expect(page.getByRole('table')).toBeVisible();
  await expect(page.getByRole('row').filter({ hasText: name })).toHaveCount(0);
}

test('アプリケーションの一覧、入力検証、登録、設定変更、削除', async ({
  page,
}) => {
  await page.goto('/applications');
  await expect(page.getByRole('row', { name: /Portal/ })).toBeVisible();
  await page.getByRole('button', { name: '新規登録' }).click();
  const name = page.locator('input[name=name]');
  await page.getByRole('button', { name: '登録', exact: true }).click();
  await expect(page.getByText('アプリケーション名は必須です。')).toBeVisible();
  await capture(page, 'アプリケーション名の必須エラー');
  await name.fill('E2Eアプリ');
  await page.getByRole('button', { name: 'Toggle Off' }).first().click();
  await page.getByRole('button', { name: '増加' }).click();
  await page.getByRole('button', { name: '登録', exact: true }).click();

  const row = page.getByRole('row', { name: /E2Eアプリ/ });
  await expect(row.getByRole('cell', { name: 'あり' })).toHaveCount(1);
  await row.getByRole('button', { name: '詳細' }).click();
  await expect(page.getByRole('spinbutton')).toHaveValue('11');
  await name.fill('更新済みアプリ');
  await page.getByRole('button', { name: '減少' }).click();
  await page.getByRole('button', { name: 'Toggle On' }).click();
  await page.getByRole('button', { name: '更新' }).click();
  const updated = page.getByRole('row', { name: /更新済みアプリ/ });
  await expect(updated.getByRole('cell', { name: 'なし' })).toHaveCount(3);
  await capture(page, '更新したアプリ名と各設定が一覧に反映される');
  await updated.getByRole('button', { name: '詳細' }).click();
  await expect(page.getByRole('spinbutton')).toHaveValue('10');
  await deleteFromDetail(page, 'applications', '更新済みアプリ');
});

test('アカウントの一覧、対象アプリ選択、重複検証、登録、編集、削除', async ({
  page,
}) => {
  await page.goto('/accounts');
  await expect(page.getByRole('row', { name: /Personal/ })).toContainText(
    'Portal'
  );
  await page.getByRole('button', { name: '新規登録' }).click();
  const app = page.getByRole('combobox');
  await expect(app.getByRole('option', { name: 'Notes' })).toHaveCount(0);
  await app.selectOption({ label: 'Portal' });
  const name = page.locator('input[name=name]');
  await name.fill('Personal');
  await page.getByRole('button', { name: '登録', exact: true }).click();
  await expect(
    page.getByText('アカウント名はすでに使用されています。')
  ).toBeVisible();

  await capture(page, '重複したアカウント名の入力エラー');
  await app.selectOption({ label: 'Portal' });
  await name.fill('E2Eアカウント');
  await page.getByRole('button', { name: 'Toggle Off' }).click();
  await page.getByRole('button', { name: '登録', exact: true }).click();
  const row = page.getByRole('row', { name: /E2Eアカウント/ });
  await expect(row).toContainText('Portal');
  await expect(row).toContainText('あり');
  await row.getByRole('button', { name: '詳細' }).click();
  await expect(name).toHaveValue('E2Eアカウント');
  await name.fill('更新済みアカウント');
  await page.getByRole('button', { name: 'Toggle On' }).click();
  await page.getByRole('button', { name: '更新' }).click();
  const updated = page.getByRole('row', { name: /更新済みアカウント/ });
  await expect(updated).toContainText('なし');
  await updated.getByRole('button', { name: '詳細' }).click();
  await expect(name).toHaveValue('更新済みアカウント');
  await capture(page, '編集したアカウントの詳細');
  await deleteFromDetail(page, 'accounts', '更新済みアカウント');
});
