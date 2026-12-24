type SavedPassword = {
  applicationId: number;
  accountId: number | null;
  password: string;
  updatedAt: string;
};

export const initialPasswords: SavedPassword[] = [
  {
    applicationId: 1,
    accountId: 1,
    password: 'example-portal-password',
    updatedAt: '2025-01-01T00:00:00.000Z',
  },
];
