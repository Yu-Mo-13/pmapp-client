'use client';

import React from 'react';
import { ErrorMessage } from '@/components/form/ErrorMessage';

type ProfileEmailFormProps = {
  value: string;
  onChange: (value: string) => void;
  error?: string;
};

const ProfileEmailForm: React.FC<ProfileEmailFormProps> = ({
  value,
  onChange,
  error,
}) => {
  return (
    <div>
      <label
        htmlFor="profile-email"
        className="mb-3 block font-medium text-gray-700"
      >
        メールアドレス
      </label>
      <input
        type="email"
        id="profile-email"
        name="email"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="m-4 w-[97%] rounded-md border border-gray-300 bg-white px-4 py-3 text-black focus:border-transparent focus:outline-none focus:ring-2 focus:ring-black"
      />
      {error && <ErrorMessage className="ml-4" message={error} />}
    </div>
  );
};

export default ProfileEmailForm;
