import { render, screen } from '@testing-library/react';
import Page from '../page';
import {
  extractProfile,
  ProfileService,
} from '@/api/services/profile/profileService';
import { guardApiResponse } from '@/app/_lib/responseGuard';
import { getServerAuthConfig } from '@/lib/serverAuthConfig';

jest.mock('../_components/ProfileView', () => {
  return function MockProfileView({ profile }: { profile: { name: string } }) {
    return <div>profile-view: {profile.name}</div>;
  };
});

jest.mock('@/api/services/profile/profileService', () => ({
  ProfileService: {
    show: jest.fn(),
  },
  extractProfile: jest.fn(),
}));

jest.mock('@/app/_lib/responseGuard', () => ({
  guardApiResponse: jest.fn((value) => value),
}));

jest.mock('@/lib/serverAuthConfig', () => ({
  getServerAuthConfig: jest.fn(),
}));

describe('profile page', () => {
  const mockShow = ProfileService.show as jest.MockedFunction<
    typeof ProfileService.show
  >;
  const mockExtract = extractProfile as jest.MockedFunction<
    typeof extractProfile
  >;
  const mockGuard = guardApiResponse as jest.MockedFunction<
    typeof guardApiResponse
  >;
  const mockGetServerAuthConfig = getServerAuthConfig as jest.MockedFunction<
    typeof getServerAuthConfig
  >;

  beforeEach(() => {
    jest.clearAllMocks();
    mockShow.mockResolvedValue({
      success: true,
      data: {},
    });
    mockExtract.mockReturnValue({
      name: '山田太郎',
      email: 'taro@example.com',
      role: { code: 'WEB_USER', name: 'WEB一般ユーザー' },
    });
    mockGuard.mockImplementation((value) => value);
    mockGetServerAuthConfig.mockResolvedValue({
      headers: {
        Authorization: 'Bearer test-token',
      },
    });
  });

  it('プロフィールを取得して ProfileView に渡す', async () => {
    render(await Page({}));

    expect(mockGetServerAuthConfig).toHaveBeenCalled();
    expect(mockShow).toHaveBeenCalledWith({
      headers: {
        Authorization: 'Bearer test-token',
      },
    });
    expect(screen.getByText('マイプロフィール')).toBeInTheDocument();
    expect(screen.getByText('profile-view: 山田太郎')).toBeInTheDocument();
  });
});
