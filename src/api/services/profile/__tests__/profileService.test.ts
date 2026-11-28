import apiClient from '@/api/client';
import { extractProfile, ProfileService } from '../profileService';

describe('extractProfile', () => {
  it('トップレベルのレスポンスからプロフィールを抽出できる', () => {
    const result = extractProfile({
      name: '山田太郎',
      email: 'taro@example.com',
      role: { code: 'WEB_USER', name: 'WEB一般ユーザー' },
    });

    expect(result).toEqual({
      name: '山田太郎',
      email: 'taro@example.com',
      role: { code: 'WEB_USER', name: 'WEB一般ユーザー' },
    });
  });

  it('dataラップ形式レスポンスからも抽出できる', () => {
    const result = extractProfile({
      data: {
        name: '管理者',
        email: 'admin@example.com',
        role: { code: 'ADMIN', name: '管理者' },
      },
    });

    expect(result).toEqual({
      name: '管理者',
      email: 'admin@example.com',
      role: { code: 'ADMIN', name: '管理者' },
    });
  });

  it('必須値がないデータは null を返す', () => {
    expect(extractProfile({ name: '名前のみ' })).toBeNull();
    expect(extractProfile(null)).toBeNull();
    expect(extractProfile('invalid')).toBeNull();
  });

  it('ロールがない場合は code / name が null になる', () => {
    const result = extractProfile({
      name: '山田太郎',
      email: 'taro@example.com',
      role: null,
    });

    expect(result).toEqual({
      name: '山田太郎',
      email: 'taro@example.com',
      role: { code: null, name: null },
    });
  });
});

describe('ProfileService.show', () => {
  it('GET /profile を呼び出す', async () => {
    jest.spyOn(apiClient, 'get').mockResolvedValue({
      success: true,
      data: {
        name: '山田太郎',
        email: 'taro@example.com',
        role: { code: 'WEB_USER', name: 'WEB一般ユーザー' },
      },
    });

    const response = await ProfileService.show();

    expect(response).toMatchObject({ success: true });
    expect(apiClient.get).toHaveBeenCalledWith('/profile', undefined);
  });
});

describe('ProfileService.updateEmail', () => {
  it('PUT /profile/email に profile.email を送る', async () => {
    jest.spyOn(apiClient, 'put').mockResolvedValue({
      success: true,
      data: {},
    });

    const response = await ProfileService.updateEmail({
      profile: { email: 'new@example.com' },
    });

    expect(response).toMatchObject({ success: true });
    expect(apiClient.put).toHaveBeenCalledWith(
      '/profile/email',
      { profile: { email: 'new@example.com' } },
      undefined
    );
  });

  it('バリデーションエラーは errors 形式に変換される', async () => {
    jest.spyOn(apiClient, 'put').mockResolvedValue({
      success: false,
      error: {
        message: '入力データに問題があります。',
        status: 422,
        code: 'VALIDATION_ERROR',
      },
      validationErrors: {
        message: 'メールアドレスはすでに使用されています。',
        errors: {
          'profile.email': ['メールアドレスはすでに使用されています。'],
        },
      },
    });

    const response = await ProfileService.updateEmail({
      profile: { email: 'used@example.com' },
    });

    expect(response).toEqual({
      errors: {
        profile: {
          email: ['メールアドレスはすでに使用されています。'],
        },
      },
    });
  });

  it('メッセージのみの422はそのまま返し、error.message を参照できる', async () => {
    jest.spyOn(apiClient, 'put').mockResolvedValue({
      success: false,
      error: {
        message: 'メールアドレスの変更に失敗しました。',
        status: 422,
        code: 'VALIDATION_ERROR',
      },
      validationErrors: {
        message: 'メールアドレスの変更に失敗しました。',
      },
    });

    const response = await ProfileService.updateEmail({
      profile: { email: 'new@example.com' },
    });

    expect(response).toMatchObject({
      success: false,
      error: { message: 'メールアドレスの変更に失敗しました。' },
    });
  });
});

describe('ProfileService.updatePassword', () => {
  it('PUT /profile/password に現在のパスワードと新しいパスワードを送る', async () => {
    jest.spyOn(apiClient, 'put').mockResolvedValue({
      success: true,
      data: {},
    });

    const response = await ProfileService.updatePassword({
      profile: {
        current_password: 'current-pass',
        password: 'new-pass',
        password_confirmation: 'new-pass',
      },
    });

    expect(response).toMatchObject({ success: true });
    expect(apiClient.put).toHaveBeenCalledWith(
      '/profile/password',
      {
        profile: {
          current_password: 'current-pass',
          password: 'new-pass',
          password_confirmation: 'new-pass',
        },
      },
      undefined
    );
  });

  it('バリデーションエラーは errors 形式に変換される', async () => {
    jest.spyOn(apiClient, 'put').mockResolvedValue({
      success: false,
      error: {
        message: '入力データに問題があります。',
        status: 422,
        code: 'VALIDATION_ERROR',
      },
      validationErrors: {
        message: '新しいパスワードは6文字以上で入力してください。',
        errors: {
          'profile.password': [
            '新しいパスワードは6文字以上で入力してください。',
          ],
        },
      },
    });

    const response = await ProfileService.updatePassword({
      profile: {
        current_password: 'current-pass',
        password: 'short',
        password_confirmation: 'short',
      },
    });

    expect(response).toEqual({
      errors: {
        profile: {
          password: ['新しいパスワードは6文字以上で入力してください。'],
        },
      },
    });
  });
});
