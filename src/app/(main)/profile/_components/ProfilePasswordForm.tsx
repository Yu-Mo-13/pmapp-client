'use client';

import React from 'react';
import { ErrorMessage } from '@/components/form/ErrorMessage';
import { ProfileValidationError } from '@/api/services/profile/profileService';

type ProfilePasswordFormProps = {
  currentPassword: string;
  password: string;
  passwordConfirmation: string;
  onCurrentPasswordChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onPasswordConfirmationChange: (value: string) => void;
  errors?: ProfileValidationError;
};

const inputClassName =
  'm-4 w-[97%] rounded-md border border-gray-300 bg-white px-4 py-3 text-black focus:border-transparent focus:outline-none focus:ring-2 focus:ring-black';

const ProfilePasswordForm: React.FC<ProfilePasswordFormProps> = ({
  currentPassword,
  password,
  passwordConfirmation,
  onCurrentPasswordChange,
  onPasswordChange,
  onPasswordConfirmationChange,
  errors,
}) => {
  return (
    <div className="space-y-6">
      <div>
        <label
          htmlFor="profile-current-password"
          className="mb-3 block font-medium text-gray-700"
        >
          現在のパスワード
        </label>
        <input
          type="password"
          id="profile-current-password"
          name="current_password"
          value={currentPassword}
          onChange={(e) => onCurrentPasswordChange(e.target.value)}
          className={inputClassName}
        />
        {errors?.profile?.current_password && (
          <ErrorMessage
            className="ml-4"
            message={errors.profile.current_password[0]}
          />
        )}
      </div>

      <div>
        <label
          htmlFor="profile-password"
          className="mb-3 block font-medium text-gray-700"
        >
          新しいパスワード
        </label>
        <input
          type="password"
          id="profile-password"
          name="password"
          value={password}
          onChange={(e) => onPasswordChange(e.target.value)}
          className={inputClassName}
        />
        {errors?.profile?.password && (
          <ErrorMessage className="ml-4" message={errors.profile.password[0]} />
        )}
      </div>

      <div>
        <label
          htmlFor="profile-password-confirmation"
          className="mb-3 block font-medium text-gray-700"
        >
          新しいパスワード（確認）
        </label>
        <input
          type="password"
          id="profile-password-confirmation"
          name="password_confirmation"
          value={passwordConfirmation}
          onChange={(e) => onPasswordConfirmationChange(e.target.value)}
          className={inputClassName}
        />
        {errors?.profile?.password_confirmation && (
          <ErrorMessage
            className="ml-4"
            message={errors.profile.password_confirmation[0]}
          />
        )}
      </div>
    </div>
  );
};

export default ProfilePasswordForm;
