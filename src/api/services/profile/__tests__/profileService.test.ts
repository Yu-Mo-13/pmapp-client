import apiClient from '@/api/client';
import { extractProfile, ProfileService } from '../profileService';

describe('extractProfile', () => {
  it('トップレベルのレスポンスからプロフィールを抽出できる', () => {
    const result = extractProfile({
      name: '山田太郎',
      email: 'taro@example.com',
    });

    expect(result).toEqual({
      name: '山田太郎',
      email: 'taro@example.com',
    });
  });

  it('dataラップ形式レスポンスからも抽出できる', () => {
    const result = extractProfile({
      data: {
        name: '管理者',
        email: 'admin@example.com',
      },
    });

    expect(result).toEqual({
      name: '管理者',
      email: 'admin@example.com',
    });
  });

  it('必須値がないデータは null を返す', () => {
    expect(extractProfile({ name: '名前のみ' })).toBeNull();
    expect(extractProfile(null)).toBeNull();
    expect(extractProfile('invalid')).toBeNull();
  });

  it('レスポンスに role が含まれていても抽出結果には含めない', () => {
    const result = extractProfile({
      name: '山田太郎',
      email: 'taro@example.com',
      role: { code: 'WEB_USER', name: 'WEB一般ユーザー' },
    });

    expect(result).toEqual({
      name: '山田太郎',
      email: 'taro@example.com',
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
      },
    });

    const response = await ProfileService.show();

    expect(response).toMatchObject({ success: true });
    expect(apiClient.get).toHaveBeenCalledWith('/profile', undefined);
  });
});

describe('ProfileService.updateProfile', () => {
  it('PUT /profile に profile.name と profile.email を送る', async () => {
    jest.spyOn(apiClient, 'put').mockResolvedValue({
      success: true,
      data: {},
    });

    const response = await ProfileService.updateProfile({
      profile: { name: '山田太郎', email: 'new@example.com' },
    });

    expect(response).toMatchObject({ success: true });
    expect(apiClient.put).toHaveBeenCalledWith(
      '/profile',
      { profile: { name: '山田太郎', email: 'new@example.com' } },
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

    const response = await ProfileService.updateProfile({
      profile: { name: '山田太郎', email: 'used@example.com' },
    });

    expect(response).toEqual({
      errors: {
        profile: {
          email: ['メールアドレスはすでに使用されています。'],
        },
      },
    });
  });

  it('氏名のバリデーションエラーも errors 形式に変換される', async () => {
    jest.spyOn(apiClient, 'put').mockResolvedValue({
      success: false,
      error: {
        message: '入力データに問題があります。',
        status: 422,
        code: 'VALIDATION_ERROR',
      },
      validationErrors: {
        message: '氏名を入力してください。',
        errors: {
          'profile.name': ['氏名を入力してください。'],
        },
      },
    });

    const response = await ProfileService.updateProfile({
      profile: { name: '', email: 'taro@example.com' },
    });

    expect(response).toEqual({
      errors: {
        profile: {
          name: ['氏名を入力してください。'],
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

    const response = await ProfileService.updateProfile({
      profile: { name: '山田太郎', email: 'new@example.com' },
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
        current_password: 'secret',
        password: 'secret-password',
        password_confirmation: 'secret-password',
      },
    });

    expect(response).toMatchObject({ success: true });
    expect(apiClient.put).toHaveBeenCalledWith(
      '/profile/password',
      {
        profile: {
          current_password: 'secret',
          password: 'secret-password',
          password_confirmation: 'secret-password',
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
        current_password: 'secret',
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
