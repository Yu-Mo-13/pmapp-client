'use client';

import React, { useState } from 'react';
import SubmitButton from '@/components/button/SubmitButton';
import { ErrorMessage } from '@/components/form/ErrorMessage';
import {
  ProfileService,
  ProfileValidationError,
} from '@/api/services/profile/profileService';

const SUCCESS_MESSAGE = 'パスワードを変更しました。';

const inputClassName =
  'm-4 w-[97%] rounded-md border border-gray-300 bg-white px-4 py-3 text-black focus:border-transparent focus:outline-none focus:ring-2 focus:ring-black';

const ProfilePasswordForm: React.FC = () => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [errors, setErrors] = useState<ProfileValidationError | undefined>(
    undefined
  );
  const [errorMessage, setErrorMessage] = useState<string | undefined>(
    undefined
  );
  const [successMessage, setSuccessMessage] = useState<string | undefined>(
    undefined
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setErrors(undefined);
    setErrorMessage(undefined);
    setSuccessMessage(undefined);

    try {
      const response = await ProfileService.updatePassword({
        profile: {
          current_password: currentPassword,
          password,
          password_confirmation: passwordConfirmation,
        },
      });

      if ('success' in response && response.success) {
        setSuccessMessage(SUCCESS_MESSAGE);
        setCurrentPassword('');
        setPassword('');
        setPasswordConfirmation('');
      } else if ('errors' in response && response.errors) {
        setErrors(response.errors);
      } else if ('error' in response) {
        setErrorMessage(
          response.error?.message ?? 'パスワードの変更に失敗しました。'
        );
      }
    } catch (error) {
      console.error('An error occurred during password update:', error);
      setErrorMessage('パスワードの変更中にエラーが発生しました。');
    }

    setIsSubmitting(false);
  };

  return (
    <form onSubmit={handleSubmit}>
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
            onChange={(e) => setCurrentPassword(e.target.value)}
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
            onChange={(e) => setPassword(e.target.value)}
            className={inputClassName}
          />
          {errors?.profile?.password && (
            <ErrorMessage
              className="ml-4"
              message={errors.profile.password[0]}
            />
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
            onChange={(e) => setPasswordConfirmation(e.target.value)}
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

      {errorMessage && <ErrorMessage message={errorMessage} />}
      {successMessage && (
        <p className="mt-1 text-sm text-green-600">{successMessage}</p>
      )}

      <div className="mt-6 flex justify-center">
        <SubmitButton
          isSubmit
          text="パスワードを変更する"
          disabled={isSubmitting}
        />
      </div>
    </form>
  );
};

export default ProfilePasswordForm;
