import { randomUUID } from 'node:crypto';
import { credentials, webUser, mobileUser } from './credentials';

const identities = [
  { ...credentials, role: 'ADMIN', home: '/applications' },
  { ...webUser, role: 'WEB_USER', home: '/passwords' },
  { ...mobileUser, role: 'MOBILE_USER', home: '/passwords' },
];
const menus = [
  { name: 'アプリケーション一覧', path: '/applications' },
  { name: 'アカウント一覧', path: '/accounts' },
  { name: 'パスワード検索', path: '/passwords' },
  { name: '仮登録パスワード一覧', path: '/temp-passwords' },
];

let users = structuredClone(identities);
const sessions = new Map<string, (typeof users)[number]>();

export function resetAuth() {
  users = structuredClone(identities);
  sessions.clear();
}

export function isAuthenticated(token: string) {
  return sessions.has(token);
}

const invalid = (message: string) => ({ status: 422, data: { message } });
const ok = (data: unknown) => ({ status: 200, data });
const fieldError = (field: string, message: string) => ({
  status: 422,
  data: { message, errors: { [field]: [message] } },
});

function isSmartphone(userAgent: string): boolean {
  if (/\b(iPad|Tablet)\b/i.test(userAgent)) return false;

  return (
    /\biPhone\b/i.test(userAgent) ||
    (/\bAndroid\b/i.test(userAgent) && /\bMobile\b/i.test(userAgent))
  );
}

export function auth(
  method: string,
  path: string,
  body: Record<string, unknown>,
  _query: URLSearchParams,
  token: string,
  userAgent: string
) {
  const user = sessions.get(token);
  if (method === 'POST' && path === '/login') {
    const identity = users.find(
      (item) => item.email === body.email && item.password === body.password
    );
    if (!identity) return invalid('ログインに失敗しました。');
    if (identity.role !== 'MOBILE_USER' && isSmartphone(userAgent)) {
      return invalid('ログインに失敗しました。');
    }
    const accessToken = randomUUID();
    sessions.set(accessToken, identity);
    return ok({ access_token: accessToken, top_page_url: identity.home });
  }
  if (method === 'GET' && path === '/login/status') {
    return ok(
      user
        ? { name: user.name, role: { code: user.role } }
        : { name: 'ゲスト', role: null }
    );
  }
  if (method === 'GET' && path === '/menus') {
    return ok(!user ? [] : user.role === 'ADMIN' ? menus : menus.slice(2));
  }
  // There is no logout endpoint in routes/api/v2/auth.php. The client clears its own session.
  if (method === 'POST' && path === '/logout') {
    return { status: 404, data: { message: 'Not Found' } };
  }
  if (path !== '/profile' && path !== '/profile/password') return;
  if (!user) return { status: 401, data: { message: 'Unauthorized' } };
  if (method === 'GET' && path === '/profile')
    return ok({ name: user.name, email: user.email });
  if (method !== 'PUT') return;
  const profile = (body.profile ?? {}) as Record<string, unknown>;
  if (path === '/profile/password') {
    if (
      typeof profile.password !== 'string' ||
      profile.password.length < 6 ||
      profile.password !== profile.password_confirmation
    ) {
      return fieldError(
        'profile.password',
        '新しいパスワードを確認してください。'
      );
    }
    if (profile.current_password !== user.password)
      return invalid('現在のパスワードが正しくありません。');
    user.password = profile.password;
    return ok([]);
  }
  if (typeof profile.name !== 'string' || !profile.name.trim()) {
    return fieldError('profile.name', '氏名は必須です。');
  }
  if (
    typeof profile.email !== 'string' ||
    !profile.email.includes('@') ||
    users.some((item) => item !== user && item.email === profile.email)
  ) {
    return fieldError('profile.email', 'メールアドレスを確認してください。');
  }
  // The backend retains the previous email until external confirmation.
  user.name = profile.name;
  return ok({ name: user.name, email: user.email });
}
