export const applicationFixtures = [
  {
    id: 1,
    name: 'Portal',
    account_class: true,
    notice_class: true,
    mark_class: true,
    pre_password_size: 12,
  },
  {
    id: 2,
    name: 'Notes',
    account_class: false,
    notice_class: false,
    mark_class: false,
    pre_password_size: 10,
  },
];

export const accountFixtures = [
  { id: 1, name: 'Personal', application_id: 1, notice_class: false },
];
