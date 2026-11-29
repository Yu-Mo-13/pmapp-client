import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthService } from '@/api/services/auth/authService';
import { ProfileService } from '@/api/services/profile/profileService';
import Header from '@/components/Header';
import ProfileView from '../ProfileView';

jest.mock('next/navigation', () => ({
  usePathname: () => '/profile',
  useRouter: () => ({ push: jest.fn() }),
}));

describe('ProfileView', () => {
  const profile = {
    name: '山田太郎',
    email: 'taro@example.com',
  };

  beforeEach(() => {
    jest.restoreAllMocks();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('氏名とメールアドレスは現在の値が入ったテキストボックスで表示され、ロールは表示されない', () => {
    render(<ProfileView profile={profile} />);

    const nameInput = screen.getByLabelText('氏名');
    expect(nameInput).toHaveValue('山田太郎');
    expect(nameInput.className).toContain('m-4');
    expect(nameInput.className).toContain('w-[97%]');
    const emailInput = screen.getByLabelText('メールアドレス');
    expect(emailInput).toHaveValue('taro@example.com');
    expect(emailInput.className).toContain('m-4');
    expect(emailInput.className).toContain('w-[97%]');
    expect(screen.queryByText('ロール')).not.toBeInTheDocument();
    expect(screen.queryByText('WEB一般ユーザー')).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText('新しいメールアドレス')
    ).not.toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(
      screen.getByRole('button', { name: '変更する' })
    ).toBeInTheDocument();
  });

  it('氏名の保存直後にヘッダーが更新され、保存前のログイン状態の応答では元に戻らない', async () => {
    const user = userEvent.setup();
    localStorage.setItem('auth_token', 'profile.test.token');
    let resolveLoginStatus!: (
      response: Awaited<ReturnType<typeof AuthService.loginStatus>>
    ) => void;
    const loginStatus = jest.spyOn(AuthService, 'loginStatus').mockReturnValue(
      new Promise((resolve) => {
        resolveLoginStatus = resolve;
      })
    );

    const updateProfile = jest
      .spyOn(ProfileService, 'updateProfile')
      .mockResolvedValue({
        success: true,
        data: {},
      });
    const updatePassword = jest.spyOn(ProfileService, 'updatePassword');

    render(
      <>
        <Header userName={profile.name} />
        <ProfileView profile={profile} />
      </>
    );

    const nameInput = screen.getByLabelText('氏名');
    await user.clear(nameInput);
    await user.type(nameInput, '佐藤花子');
    expect(screen.getByRole('link', { name: '山田太郎' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '変更する' }));

    await waitFor(() => {
      expect(updateProfile).toHaveBeenCalledTimes(1);
      expect(updateProfile).toHaveBeenCalledWith({
        profile: { name: '佐藤花子', email: 'taro@example.com' },
      });
      expect(
        screen.getByText('プロフィールを更新しました。')
      ).toBeInTheDocument();
      expect(
        screen.queryByText(
          '新しいメールアドレス宛に確認メールを送信しました。メール内のリンクから確認を完了すると変更が確定します。'
        )
      ).not.toBeInTheDocument();
    });
    expect(updatePassword).not.toHaveBeenCalled();
    expect(screen.getByRole('link', { name: '佐藤花子' })).toHaveAttribute(
      'href',
      '/profile'
    );
    expect(loginStatus).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveLoginStatus({ success: true, data: { name: profile.name } });
    });
    expect(screen.getByRole('link', { name: '佐藤花子' })).toBeInTheDocument();

    await user.clear(nameInput);
    await user.type(nameInput, profile.name);
    await user.click(screen.getByRole('button', { name: '変更する' }));

    expect(updateProfile).toHaveBeenLastCalledWith({ profile });
    expect(screen.getByRole('link', { name: '山田太郎' })).toBeInTheDocument();
  });

  it('メールアドレス変更成功時に確認メールの案内が表示される', async () => {
    const user = userEvent.setup();

    const updateProfile = jest
      .spyOn(ProfileService, 'updateProfile')
      .mockResolvedValue({
        success: true,
        data: {},
      });
    const updatePassword = jest.spyOn(ProfileService, 'updatePassword');

    render(<ProfileView profile={profile} />);

    const emailInput = screen.getByLabelText('メールアドレス');
    await user.clear(emailInput);
    await user.type(emailInput, 'new@example.com');
    await user.click(screen.getByRole('button', { name: '変更する' }));

    await waitFor(() => {
      expect(updateProfile).toHaveBeenCalledTimes(1);
      expect(updateProfile).toHaveBeenCalledWith({
        profile: { name: '山田太郎', email: 'new@example.com' },
      });
      expect(
        screen.getByText(
          '新しいメールアドレス宛に確認メールを送信しました。メール内のリンクから確認を完了すると変更が確定します。'
        )
      ).toBeInTheDocument();
      expect(
        screen.queryByText('プロフィールを更新しました。')
      ).not.toBeInTheDocument();
    });
    expect(updatePassword).not.toHaveBeenCalled();
  });

  it('氏名とメールアドレスの両方を変更した場合は updateProfile が1回呼ばれ、両方の成功メッセージが表示される', async () => {
    const user = userEvent.setup();

    const updateProfile = jest
      .spyOn(ProfileService, 'updateProfile')
      .mockResolvedValue({
        success: true,
        data: {},
      });

    render(<ProfileView profile={profile} />);

    const nameInput = screen.getByLabelText('氏名');
    await user.clear(nameInput);
    await user.type(nameInput, '佐藤花子');
    const emailInput = screen.getByLabelText('メールアドレス');
    await user.clear(emailInput);
    await user.type(emailInput, 'new@example.com');
    await user.click(screen.getByRole('button', { name: '変更する' }));

    await waitFor(() => {
      expect(updateProfile).toHaveBeenCalledTimes(1);
      expect(updateProfile).toHaveBeenCalledWith({
        profile: { name: '佐藤花子', email: 'new@example.com' },
      });
      expect(
        screen.getByText('プロフィールを更新しました。')
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          '新しいメールアドレス宛に確認メールを送信しました。メール内のリンクから確認を完了すると変更が確定します。'
        )
      ).toBeInTheDocument();
    });
  });

  it('氏名のバリデーションエラーが表示される', async () => {
    const user = userEvent.setup();

    jest.spyOn(ProfileService, 'updateProfile').mockResolvedValue({
      errors: {
        profile: {
          name: ['氏名を入力してください。'],
        },
      },
    });

    render(<ProfileView profile={profile} />);

    const nameInput = screen.getByLabelText('氏名');
    await user.clear(nameInput);
    await user.click(screen.getByRole('button', { name: '変更する' }));

    await waitFor(() => {
      expect(screen.getByText('氏名を入力してください。')).toBeInTheDocument();
    });
  });

  it('メールアドレス変更のバリデーションエラーが表示される', async () => {
    const user = userEvent.setup();

    jest.spyOn(ProfileService, 'updateProfile').mockResolvedValue({
      errors: {
        profile: {
          email: ['メールアドレスはすでに使用されています。'],
        },
      },
    });

    render(<ProfileView profile={profile} />);

    const emailInput = screen.getByLabelText('メールアドレス');
    await user.clear(emailInput);
    await user.type(emailInput, 'used@example.com');
    await user.click(screen.getByRole('button', { name: '変更する' }));

    await waitFor(() => {
      expect(
        screen.getByText('メールアドレスはすでに使用されています。')
      ).toBeInTheDocument();
    });
  });

  it('プロフィール更新に失敗した場合はエラーメッセージが表示される', async () => {
    const user = userEvent.setup();

    jest.spyOn(ProfileService, 'updateProfile').mockResolvedValue({
      success: false,
      error: {
        message: 'メールアドレスの変更に失敗しました。',
        status: 422,
        code: 'VALIDATION_ERROR',
      },
    });

    render(<ProfileView profile={profile} />);

    const emailInput = screen.getByLabelText('メールアドレス');
    await user.clear(emailInput);
    await user.type(emailInput, 'new@example.com');
    await user.click(screen.getByRole('button', { name: '変更する' }));

    await waitFor(() => {
      expect(
        screen.getByText('メールアドレスの変更に失敗しました。')
      ).toBeInTheDocument();
    });
  });

  it('パスワード変更成功時に成功メッセージが表示され、入力欄がクリアされる', async () => {
    const user = userEvent.setup();

    const updateProfile = jest.spyOn(ProfileService, 'updateProfile');
    const updatePassword = jest
      .spyOn(ProfileService, 'updatePassword')
      .mockResolvedValue({
        success: true,
        data: {},
      });

    render(<ProfileView profile={profile} />);

    await user.type(screen.getByLabelText('現在のパスワード'), 'secret');
    await user.type(
      screen.getByLabelText('新しいパスワード'),
      'secret-password'
    );
    await user.type(
      screen.getByLabelText('新しいパスワード（確認）'),
      'secret-password'
    );
    await user.click(screen.getByRole('button', { name: '変更する' }));

    await waitFor(() => {
      expect(updatePassword).toHaveBeenCalledWith({
        profile: {
          current_password: 'secret',
          password: 'secret-password',
          password_confirmation: 'secret-password',
        },
      });
      expect(
        screen.getByText('パスワードを変更しました。')
      ).toBeInTheDocument();
      expect(screen.getByLabelText('現在のパスワード')).toHaveValue('');
      expect(screen.getByLabelText('新しいパスワード')).toHaveValue('');
      expect(screen.getByLabelText('新しいパスワード（確認）')).toHaveValue('');
    });
    expect(updateProfile).not.toHaveBeenCalled();
  });

  it('現在のパスワードが違う場合は422のメッセージが表示される', async () => {
    const user = userEvent.setup();

    jest.spyOn(ProfileService, 'updatePassword').mockResolvedValue({
      success: false,
      error: {
        message: '現在のパスワードが正しくありません。',
        status: 422,
        code: 'VALIDATION_ERROR',
      },
    });

    render(<ProfileView profile={profile} />);

    await user.type(screen.getByLabelText('現在のパスワード'), 'wrong-pass');
    await user.type(
      screen.getByLabelText('新しいパスワード'),
      'secret-password'
    );
    await user.type(
      screen.getByLabelText('新しいパスワード（確認）'),
      'secret-password'
    );
    await user.click(screen.getByRole('button', { name: '変更する' }));

    await waitFor(() => {
      expect(
        screen.getByText('現在のパスワードが正しくありません。')
      ).toBeInTheDocument();
    });
  });

  it('パスワード変更のバリデーションエラーが表示される', async () => {
    const user = userEvent.setup();

    jest.spyOn(ProfileService, 'updatePassword').mockResolvedValue({
      errors: {
        profile: {
          password: ['新しいパスワードは6文字以上で入力してください。'],
        },
      },
    });

    render(<ProfileView profile={profile} />);

    await user.type(screen.getByLabelText('現在のパスワード'), 'secret');
    await user.type(screen.getByLabelText('新しいパスワード'), 'short');
    await user.type(screen.getByLabelText('新しいパスワード（確認）'), 'short');
    await user.click(screen.getByRole('button', { name: '変更する' }));

    await waitFor(() => {
      expect(
        screen.getByText('新しいパスワードは6文字以上で入力してください。')
      ).toBeInTheDocument();
    });
  });

  it('何も変更せずに送信した場合はAPIが呼ばれない', async () => {
    const user = userEvent.setup();

    const updateProfile = jest.spyOn(ProfileService, 'updateProfile');
    const updatePassword = jest.spyOn(ProfileService, 'updatePassword');

    render(<ProfileView profile={profile} />);

    await user.click(screen.getByRole('button', { name: '変更する' }));
    await new Promise((resolve) => setTimeout(resolve, 100));

    expect(updateProfile).not.toHaveBeenCalled();
    expect(updatePassword).not.toHaveBeenCalled();
  });

  it('プロフィールとパスワードの両方を変更した場合は両方のAPIが呼ばれ、成功メッセージが表示される', async () => {
    const user = userEvent.setup();

    const updateProfile = jest
      .spyOn(ProfileService, 'updateProfile')
      .mockResolvedValue({
        success: true,
        data: {},
      });
    const updatePassword = jest
      .spyOn(ProfileService, 'updatePassword')
      .mockResolvedValue({
        success: true,
        data: {},
      });

    render(<ProfileView profile={profile} />);

    const emailInput = screen.getByLabelText('メールアドレス');
    await user.clear(emailInput);
    await user.type(emailInput, 'new@example.com');
    await user.type(screen.getByLabelText('現在のパスワード'), 'secret');
    await user.type(
      screen.getByLabelText('新しいパスワード'),
      'secret-password'
    );
    await user.type(
      screen.getByLabelText('新しいパスワード（確認）'),
      'secret-password'
    );
    await user.click(screen.getByRole('button', { name: '変更する' }));

    await waitFor(() => {
      expect(updateProfile).toHaveBeenCalledTimes(1);
      expect(updateProfile).toHaveBeenCalledWith({
        profile: { name: '山田太郎', email: 'new@example.com' },
      });
      expect(updatePassword).toHaveBeenCalledWith({
        profile: {
          current_password: 'secret',
          password: 'secret-password',
          password_confirmation: 'secret-password',
        },
      });
      expect(
        screen.getByText(
          '新しいメールアドレス宛に確認メールを送信しました。メール内のリンクから確認を完了すると変更が確定します。'
        )
      ).toBeInTheDocument();
      expect(
        screen.getByText('パスワードを変更しました。')
      ).toBeInTheDocument();
    });
  });
});
