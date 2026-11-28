import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProfileService } from '@/api/services/profile/profileService';
import ProfileView from '../ProfileView';

describe('ProfileView', () => {
  const profile = {
    name: '山田太郎',
    email: 'taro@example.com',
    role: { code: 'WEB_USER', name: 'WEB一般ユーザー' },
  };

  beforeEach(() => {
    jest.restoreAllMocks();
  });

  it('プロフィール情報が表示される', () => {
    render(<ProfileView profile={profile} />);

    expect(screen.getByText('山田太郎')).toBeInTheDocument();
    expect(screen.getByText('taro@example.com')).toBeInTheDocument();
    expect(screen.getByText('WEB一般ユーザー')).toBeInTheDocument();
  });

  it('メールアドレス変更成功時に確認メールの案内が表示される', async () => {
    const user = userEvent.setup();

    jest.spyOn(ProfileService, 'updateEmail').mockResolvedValue({
      success: true,
      data: {},
    });

    render(<ProfileView profile={profile} />);

    await user.type(
      screen.getByLabelText('新しいメールアドレス'),
      'new@example.com'
    );
    await user.click(screen.getByRole('button', { name: '変更する' }));

    await waitFor(() => {
      expect(ProfileService.updateEmail).toHaveBeenCalledWith({
        profile: { email: 'new@example.com' },
      });
      expect(
        screen.getByText(
          '新しいメールアドレス宛に確認メールを送信しました。メール内のリンクから確認を完了すると変更が確定します。'
        )
      ).toBeInTheDocument();
    });
  });

  it('メールアドレス変更のバリデーションエラーが表示される', async () => {
    const user = userEvent.setup();

    jest.spyOn(ProfileService, 'updateEmail').mockResolvedValue({
      errors: {
        profile: {
          email: ['メールアドレスはすでに使用されています。'],
        },
      },
    });

    render(<ProfileView profile={profile} />);

    await user.type(
      screen.getByLabelText('新しいメールアドレス'),
      'used@example.com'
    );
    await user.click(screen.getByRole('button', { name: '変更する' }));

    await waitFor(() => {
      expect(
        screen.getByText('メールアドレスはすでに使用されています。')
      ).toBeInTheDocument();
    });
  });

  it('メールアドレス変更に失敗した場合はエラーメッセージが表示される', async () => {
    const user = userEvent.setup();

    jest.spyOn(ProfileService, 'updateEmail').mockResolvedValue({
      success: false,
      error: {
        message: 'メールアドレスの変更に失敗しました。',
        status: 422,
        code: 'VALIDATION_ERROR',
      },
    });

    render(<ProfileView profile={profile} />);

    await user.type(
      screen.getByLabelText('新しいメールアドレス'),
      'new@example.com'
    );
    await user.click(screen.getByRole('button', { name: '変更する' }));

    await waitFor(() => {
      expect(
        screen.getByText('メールアドレスの変更に失敗しました。')
      ).toBeInTheDocument();
    });
  });

  it('パスワード変更成功時に成功メッセージが表示される', async () => {
    const user = userEvent.setup();

    jest.spyOn(ProfileService, 'updatePassword').mockResolvedValue({
      success: true,
      data: {},
    });

    render(<ProfileView profile={profile} />);

    await user.type(screen.getByLabelText('現在のパスワード'), 'current-pass');
    await user.type(screen.getByLabelText('新しいパスワード'), 'new-pass');
    await user.type(
      screen.getByLabelText('新しいパスワード（確認）'),
      'new-pass'
    );
    await user.click(
      screen.getByRole('button', { name: 'パスワードを変更する' })
    );

    await waitFor(() => {
      expect(ProfileService.updatePassword).toHaveBeenCalledWith({
        profile: {
          current_password: 'current-pass',
          password: 'new-pass',
          password_confirmation: 'new-pass',
        },
      });
      expect(
        screen.getByText('パスワードを変更しました。')
      ).toBeInTheDocument();
    });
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
    await user.type(screen.getByLabelText('新しいパスワード'), 'new-pass');
    await user.type(
      screen.getByLabelText('新しいパスワード（確認）'),
      'new-pass'
    );
    await user.click(
      screen.getByRole('button', { name: 'パスワードを変更する' })
    );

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

    await user.type(screen.getByLabelText('現在のパスワード'), 'current-pass');
    await user.type(screen.getByLabelText('新しいパスワード'), 'short');
    await user.type(screen.getByLabelText('新しいパスワード（確認）'), 'short');
    await user.click(
      screen.getByRole('button', { name: 'パスワードを変更する' })
    );

    await waitFor(() => {
      expect(
        screen.getByText('新しいパスワードは6文字以上で入力してください。')
      ).toBeInTheDocument();
    });
  });
});
