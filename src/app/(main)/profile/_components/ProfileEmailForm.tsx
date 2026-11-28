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
    <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-28">
      <label htmlFor="profile-email" className="font-medium text-gray-700">
        メールアドレス
      </label>
      <div className="flex-1">
        <input
          type="email"
          id="profile-email"
          name="email"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-md border border-gray-300 bg-white px-4 py-3 text-black focus:border-transparent focus:outline-none focus:ring-2 focus:ring-black"
        />
        {error && <ErrorMessage message={error} />}
      </div>
    </div>
  );
};

export default ProfileEmailForm;
