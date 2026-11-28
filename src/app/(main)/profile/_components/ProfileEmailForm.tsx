'use client';

import React from 'react';
import { ErrorMessage } from '@/components/form/ErrorMessage';

type ProfileEmailFormProps = {
  name: string;
  email: string;
  onNameChange: (value: string) => void;
  onEmailChange: (value: string) => void;
  nameError?: string;
  emailError?: string;
};

const inputClassName =
  'm-4 w-[97%] rounded-md border border-gray-300 bg-white px-4 py-3 text-black focus:border-transparent focus:outline-none focus:ring-2 focus:ring-black';

const ProfileEmailForm: React.FC<ProfileEmailFormProps> = ({
  name,
  email,
  onNameChange,
  onEmailChange,
  nameError,
  emailError,
}) => {
  return (
    <div className="space-y-6">
      <div>
        <label
          htmlFor="profile-name"
          className="mb-3 block font-medium text-gray-700"
        >
          氏名
        </label>
        <input
          type="text"
          id="profile-name"
          name="name"
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          className={inputClassName}
        />
        {nameError && <ErrorMessage className="ml-4" message={nameError} />}
      </div>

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
          value={email}
          onChange={(e) => onEmailChange(e.target.value)}
          className={inputClassName}
        />
        {emailError && <ErrorMessage className="ml-4" message={emailError} />}
      </div>
    </div>
  );
};

export default ProfileEmailForm;
