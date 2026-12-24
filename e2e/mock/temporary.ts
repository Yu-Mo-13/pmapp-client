import { randomUUID } from 'node:crypto';
import { getAccount, getApplication } from './catalog';

type Entry = {
  uuid: string;
  application_id: number;
  account_id: number | null;
  created_at: string;
  password: string;
};

const entries = new Map<string, Entry>();
const missing = { status: 404, data: { message: 'Not Found' } };

export function resetTemporary() {
  entries.clear();
}

function relations(applicationId: number, accountId: number | null) {
  const application = getApplication(applicationId);
  const account = accountId === null ? undefined : getAccount(accountId);
  return {
    application: application
      ? { id: application.id, name: application.name }
      : null,
    account: account ? { id: account.id, name: account.name } : null,
  };
}

function summary(entry: Entry) {
  return {
    uuid: entry.uuid,
    created_at: entry.created_at,
    ...relations(entry.application_id, entry.account_id),
  };
}

function invalid(field: string, message: string) {
  return {
    status: 422,
    data: { message, errors: { [`preregisted_password.${field}`]: [message] } },
  };
}

export function temporary(
  method: string,
  path: string,
  body: Record<string, unknown>,
  query: URLSearchParams
) {
  // The backend removed these routes along with the menu entry.
  if (/^\/unregisted-passwords(?:\/|$)/.test(path)) return missing;
  const base = '/preregisted-passwords';
  if (method === 'GET' && path === base) {
    return {
      status: 200,
      data: Array.from(entries.values(), summary).reverse(),
    };
  }
  if (method === 'GET' && path === base + '/target') {
    const applicationId = Number(query.get('application_id'));
    const application = getApplication(applicationId);
    const accountId = query.get('account_id');
    const account =
      accountId === null ? undefined : getAccount(Number(accountId));
    if (
      !application ||
      (application.account_class
        ? account?.application_id !== applicationId
        : accountId !== null)
    )
      return missing;
    return {
      status: 200,
      data: relations(applicationId, account?.id ?? null),
    };
  }
  if (method === 'POST' && path === base) {
    const input = body.preregisted_password as
      | {
          application_id?: number;
          account_id?: number | null;
        }
      | undefined;
    const application = getApplication(Number(input?.application_id));
    const accountId = input?.account_id ?? null;
    const account = accountId === null ? undefined : getAccount(accountId);
    if (!application) {
      return invalid(
        'application_id',
        'The selected preregisted_password.application_id is invalid.'
      );
    }
    if (application.account_class && input?.account_id === undefined) {
      return invalid(
        'account_id',
        'The preregisted_password.account_id field is required.'
      );
    }
    if (!application.account_class && accountId !== null) {
      return invalid(
        'account_id',
        'The preregisted_password.account_id field is prohibited.'
      );
    }
    if (accountId !== null && account?.application_id !== application.id) {
      return invalid(
        'account_id',
        'The selected preregisted_password.account_id is invalid.'
      );
    }

    const uuid = randomUUID();
    const length = application.pre_password_size;
    const password = (application.mark_class ? '!Ab9' : 'Ab9')
      .repeat(length)
      .slice(0, length);
    entries.set(uuid, {
      uuid,
      application_id: application.id,
      account_id: accountId,
      created_at: new Date().toISOString(),
      password,
    });
    return { status: 200, data: [] };
  }
  if (!path.startsWith(base + '/')) return undefined;
  const uuid = path.slice(base.length + 1);
  const entry = entries.get(uuid);
  if (!entry) return missing;
  if (method === 'GET') {
    return {
      status: 200,
      data: { ...summary(entry), password: entry.password },
    };
  }
  if (method === 'DELETE') {
    entries.delete(uuid);
    return { status: 200, data: [] };
  }
}
