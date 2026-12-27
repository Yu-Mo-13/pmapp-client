import { headers } from 'next/headers';
import apiClient from '@/api/client';
import { loginAction } from '../loginActions';

const mockSetCookie = jest.fn();

jest.mock('next/headers', () => ({
  cookies: jest.fn(async () => ({
    set: mockSetCookie,
  })),
  headers: jest.fn(),
}));

jest.mock('@/api/client', () => ({
  __esModule: true,
  default: { post: jest.fn() },
}));

describe('loginAction', () => {
  const mockedPost = jest.mocked(apiClient.post);
  const userAgent =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

  const credentials = {
    email: 'user@example.com',
    password: 'test-password',
  };

  const login = () => {
    const formData = new FormData();
    formData.set('email', credentials.email);
    formData.set('password', credentials.password);
    return loginAction({}, formData);
  };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(headers).mockResolvedValue(new Headers());
    mockedPost.mockResolvedValue({
      success: true,
      data: { access_token: 'test-token' },
    });
  });

  it('ブラウザのUser-AgentをログインAPIへそのまま転送する', async () => {
    jest
      .mocked(headers)
      .mockResolvedValue(new Headers({ 'User-Agent': userAgent }));

    await login();

    expect(mockedPost).toHaveBeenCalledWith('/login', credentials, {
      headers: { 'User-Agent': userAgent },
    });
  });

  it('ブラウザのUser-Agentがない場合は追加のヘッダーを指定しない', async () => {
    const result = await login();

    expect(mockedPost.mock.calls[0]?.[2]).toBeUndefined();
    expect(result.success).toBe(true);
  });

  it('ログインAPIが拒否した場合はフォームエラーを返し認証Cookieを設定しない', async () => {
    jest
      .mocked(headers)
      .mockResolvedValue(new Headers({ 'User-Agent': userAgent }));
    mockedPost.mockResolvedValue({
      success: false,
      error: {
        message: 'ログインに失敗しました。',
        status: 422,
        code: 'VALIDATION_ERROR',
      },
      validationErrors: {
        message: 'ログインに失敗しました。',
      },
    });

    const result = await login();

    expect(result).toEqual({
      errors: {
        form: ['ログインに失敗しました。'],
      },
      success: false,
      message: 'ログインに失敗しました。',
      shouldRedirect: false,
    });
    expect(mockSetCookie).not.toHaveBeenCalled();
  });
});
