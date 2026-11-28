'use client';

import React, { useState } from 'react';
import SubmitButton from '@/components/button/SubmitButton';
import { ErrorMessage } from '@/components/form/ErrorMessage';
import {
  ProfileService,
  ProfileValidationError,
} from '@/api/services/profile/profileService';

const SUCCESS_MESSAGE =
  '新しいメールアドレス宛に確認メールを送信しました。メール内のリンクから確認を完了すると変更が確定します。';

const ProfileEmailForm: React.FC = () => {
  const [email, setEmail] = useState('');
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
      const response = await ProfileService.updateEmail({
        profile: { email },
      });

      if ('success' in response && response.success) {
        setSuccessMessage(SUCCESS_MESSAGE);
        setEmail('');
      } else if ('errors' in response && response.errors) {
        setErrors(response.errors);
      } else if ('error' in response) {
        setErrorMessage(
          response.error?.message ?? 'メールアドレスの変更に失敗しました。'
        );
      }
    } catch (error) {
      console.error('An error occurred during email update:', error);
      setErrorMessage('メールアドレスの変更中にエラーが発生しました。');
    }

    setIsSubmitting(false);
  };

  return (
    <form onSubmit={handleSubmit}>
      <div>
        <label
          htmlFor="profile-email"
          className="mb-3 block font-medium text-gray-700"
        >
          新しいメールアドレス
        </label>
        <input
          type="email"
          id="profile-email"
          name="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="m-4 w-[97%] rounded-md border border-gray-300 bg-white px-4 py-3 text-black focus:border-transparent focus:outline-none focus:ring-2 focus:ring-black"
        />
        {errors?.profile?.email && (
          <ErrorMessage className="ml-4" message={errors.profile.email[0]} />
        )}
      </div>

      {errorMessage && <ErrorMessage message={errorMessage} />}
      {successMessage && (
        <p className="mt-1 text-sm text-green-600">{successMessage}</p>
      )}

      <div className="mt-6 flex justify-center">
        <SubmitButton isSubmit text="変更する" disabled={isSubmitting} />
      </div>
    </form>
  );
};

export default ProfileEmailForm;
