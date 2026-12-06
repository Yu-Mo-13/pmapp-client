// Synthetic identities used only by the local E2E API.
export const credentials = {
  name: 'E2E 管理者',
  email: 'admin@example.test',
  password: 'Example-Pass123!',
};

export const webUser = {
  ...credentials,
  name: 'E2E 一般',
  email: 'web@example.test',
};
export const mobileUser = {
  ...credentials,
  name: 'E2E モバイル',
  email: 'mobile@example.test',
};
