import { accountFixtures, applicationFixtures } from './fixtures/catalog';

export let applications = structuredClone(applicationFixtures);
export let accounts = structuredClone(accountFixtures);

const initialApplicationId = Math.max(...applications.map((app) => app.id)) + 1;
const initialAccountId = Math.max(...accounts.map((account) => account.id)) + 1;
let nextApplicationId = initialApplicationId;
let nextAccountId = initialAccountId;

export function resetCatalog() {
  nextApplicationId = initialApplicationId;
  nextAccountId = initialAccountId;
  applications = structuredClone(applicationFixtures);
  accounts = structuredClone(accountFixtures);
}
export const getApplication = (id: number) =>
  applications.find((app) => app.id === id);
export const getAccount = (id: number) =>
  accounts.find((account) => account.id === id);

const ok = (data: unknown = []) => ({ status: 200, data });
const missing = { status: 404, data: { message: 'Not Found' } };

function invalid(key: string, message: string) {
  return { status: 422, data: { message, errors: { [key]: [message] } } };
}

function nameError(resource: string, name: string, duplicate: boolean) {
  const key = resource + '.name';
  const label = resource === 'account' ? 'アカウント名' : 'アプリケーション名';
  if (!name.trim()) return invalid(key, label + 'は必須です。');
  if (duplicate) return invalid(key, label + 'はすでに使用されています。');
  if (name.length > 255)
    return invalid(key, label + 'は255文字以内で指定してください。');
}

export function catalog(
  method: string,
  path: string,
  body: Record<string, unknown>,
  _query: URLSearchParams
) {
  void _query;
  if (method === 'GET' && path === '/accounts/applications') {
    return ok(
      applications
        .filter((a) => a.account_class)
        .map(({ id, name }) => ({ id, name }))
    );
  }

  const match = /^\/(applications|accounts)(?:\/(\d+))?(\/accounts)?$/.exec(
    path
  );
  if (!match) return;
  const id = Number(match[2]);
  if (match[1] === 'applications') {
    const app = getApplication(id);
    if (match[2] && !app) return missing;
    if (match[3]) {
      if (method === 'GET' && app)
        return ok(
          accounts
            .filter((a) => a.application_id === id)
            .map(({ id, name }) => ({ id, name }))
        );
      return;
    }
    if (method === 'GET') {
      return ok(
        app ??
          applications.map(
            ({ id, name, account_class, notice_class, mark_class }) => ({
              id,
              name,
              account_class,
              notice_class,
              mark_class,
            })
          )
      );
    }
    if (method === 'DELETE' && app) {
      applications = applications.filter((a) => a.id !== id);
      return ok();
    }
    if ((method === 'POST' && !id) || (method === 'PUT' && app)) {
      const input = body.application as Record<string, unknown> | undefined;
      const name = String(input?.name ?? '');
      const error = nameError(
        'application',
        name,
        applications.some((a) => a.id !== id && a.name === name)
      );
      if (error) return error;
      const size = Number(input?.pre_password_size);
      if (!Number.isInteger(size) || size < 1)
        return invalid(
          'application.pre_password_size',
          '仮登録パスワード桁数は1以上で指定してください。'
        );
      const flags = ['account_class', 'notice_class', 'mark_class'] as const;
      for (const flag of flags) {
        if (typeof input?.[flag] !== 'boolean')
          return invalid('application.' + flag, '真偽値を指定してください。');
      }
      const values = {
        name,
        account_class: input?.account_class === true,
        notice_class: input?.notice_class === true,
        mark_class: input?.mark_class === true,
        pre_password_size: size,
      };
      if (app) Object.assign(app, values);
      else
        applications.push({
          id: nextApplicationId++,
          ...values,
        });
      return ok();
    }
    return;
  }

  if (match[3]) return;
  const account = getAccount(id);
  const app = account && getApplication(account.application_id);
  if (match[2] && (!account || !app?.account_class)) return missing;
  if (method === 'GET') {
    if (account) return ok({ ...account, application: app });
    return ok(
      accounts.flatMap((a) => {
        const application = getApplication(a.application_id);
        return application?.account_class
          ? [{ ...a, application_name: application.name }]
          : [];
      })
    );
  }
  if (method === 'DELETE' && account) {
    accounts = accounts.filter((a) => a.id !== id);
    return ok();
  }
  if ((method === 'POST' && !id) || (method === 'PUT' && account)) {
    const input = body.account as Record<string, unknown> | undefined;
    const name = String(input?.name ?? '');
    const error = nameError(
      'account',
      name,
      accounts.some((a) => a.id !== id && a.name === name)
    );
    if (error) return error;
    if (typeof input?.notice_class !== 'boolean')
      return invalid('account.notice_class', '真偽値を指定してください。');
    const values = { name, notice_class: input.notice_class };
    if (account) {
      if ('application_id' in input)
        return invalid(
          'account.application_id',
          'アプリケーションを変更できません。'
        );
      Object.assign(account, values);
    } else {
      const application = getApplication(Number(input.application_id));
      if (!application)
        return invalid(
          'account.application_id',
          'アプリケーションを選択してください。'
        );
      if (!application.account_class)
        return {
          status: 403,
          data: { message: 'アカウントの作成に失敗しました。' },
        };
      accounts.push({
        id: nextAccountId++,
        application_id: application.id,
        ...values,
      });
    }
    return ok();
  }
}
