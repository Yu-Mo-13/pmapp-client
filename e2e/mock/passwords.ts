import { accounts, applications } from './catalog';
import { initialPasswords } from './fixtures/passwords';

let records = [...initialPasswords];

export function resetPasswords() {
  records = [...initialPasswords];
}

function latest(applicationId: number, accountId: number | null) {
  return records.find(
    (row) => row.applicationId === applicationId && row.accountId === accountId
  );
}

export function passwords(
  method: string,
  path: string,
  body: Record<string, unknown>,
  query: URLSearchParams
) {
  if (method === 'GET' && path === '/passwords/latest') {
    const accountId = query.get('account_id');
    const found = latest(
      Number(query.get('application_id')),
      accountId === null ? null : Number(accountId)
    );
    return found
      ? { status: 200, data: { password: found.password } }
      : { status: 404, data: { message: 'Not Found' } };
  }

  if (path !== '/passwords') return;

  if (method === 'GET') {
    const applicationId = query.get('application_id');
    const data = applications
      .filter((app) => !applicationId || app.id === Number(applicationId))
      .flatMap((app) => {
        const relatedAccounts = app.account_class
          ? accounts.filter((account) => account.application_id === app.id)
          : [null];
        return relatedAccounts.map((account) => ({
          application: { id: app.id, name: app.name },
          account: account ? { id: account.id, name: account.name } : null,
          latest_updated_at:
            latest(app.id, account?.id ?? null)?.updatedAt ?? null,
        }));
      });

    return { status: 200, data };
  }

  if (method === 'POST') {
    const fields = (body.password ?? {}) as Record<string, unknown>;
    const app = applications.find((item) => item.id === fields.application_id);
    const account = accounts.find((item) => item.id === fields.account_id);
    const errors: Record<string, string[]> = {};
    if (typeof fields.password !== 'string' || !fields.password) {
      errors['password.password'] = ['パスワードは必須です。'];
    } else if (fields.password.length > 255) {
      errors['password.password'] = [
        'パスワードには255文字以下で入力してください。',
      ];
    }
    if (!app) {
      errors['password.application_id'] = [
        '選択されたアプリケーションは無効です。',
      ];
    }
    if (
      fields.account_id != null &&
      (!account || account.application_id !== app?.id || !app?.account_class)
    ) {
      errors['password.account_id'] = ['選択されたアカウントは無効です。'];
    } else if ((!app || app.account_class) && !('account_id' in fields)) {
      errors['password.account_id'] = [
        'The password.account_id field is required.',
      ];
    }
    if (Object.keys(errors).length) {
      return {
        status: 422,
        data: { message: Object.values(errors)[0][0], errors },
      };
    }
    records.unshift({
      applicationId: Number(fields.application_id),
      accountId: account?.id ?? null,
      password: String(fields.password),
      updatedAt: new Date().toISOString(),
    });
    return { status: 200, data: [] };
  }
}
