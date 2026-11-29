'use client';

import React, { useState } from 'react';
import { extractUserName } from '@/api/services/auth/authService';
import SubmitButton from '@/components/button/SubmitButton';
import { ErrorMessage } from '@/components/form/ErrorMessage';
import {
  Profile,
  ProfileService,
  ProfileUpdateApiResponse,
  ProfileValidationError,
} from '@/api/services/profile/profileService';
import ProfileEmailForm from './ProfileEmailForm';
import ProfilePasswordForm from './ProfilePasswordForm';

const PROFILE_SUCCESS_MESSAGE = 'プロフィールを更新しました。';
const EMAIL_SUCCESS_MESSAGE =
  '新しいメールアドレス宛に確認メールを送信しました。メール内のリンクから確認を完了すると変更が確定します。';
const PASSWORD_SUCCESS_MESSAGE = 'パスワードを変更しました。';

type ProfileViewProps = {
  profile: Profile;
};

type UpdateOutcome = {
  succeeded: boolean;
  errors?: ProfileValidationError;
  errorMessage?: string;
};

const toOutcome = (
  response: ProfileUpdateApiResponse,
  fallbackMessage: string
): UpdateOutcome => {
  if ('success' in response && response.success) {
    return { succeeded: true };
  }

  if ('errors' in response && response.errors) {
    return { succeeded: false, errors: response.errors };
  }

  if ('error' in response) {
    return {
      succeeded: false,
      errorMessage: response.error?.message ?? fallbackMessage,
    };
  }

  return { succeeded: false, errorMessage: fallbackMessage };
};

const ProfileView: React.FC<ProfileViewProps> = ({ profile }) => {
  const [name, setName] = useState(profile.name);
  const [savedName, setSavedName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [errors, setErrors] = useState<ProfileValidationError | undefined>(
    undefined
  );
  const [errorMessages, setErrorMessages] = useState<string[]>([]);
  const [successMessages, setSuccessMessages] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    const nameChanged = name !== savedName;
    const emailChanged = email !== profile.email;
    const shouldUpdateProfile = nameChanged || emailChanged;
    const shouldUpdatePassword = password !== '';

    setIsSubmitting(true);
    setErrors(undefined);
    setErrorMessages([]);
    setSuccessMessages([]);

    const nextErrors: ProfileValidationError = { profile: {} };
    const nextErrorMessages: string[] = [];
    const nextSuccessMessages: string[] = [];
    let hasFieldErrors = false;

    const applyOutcome = (outcome: UpdateOutcome) => {
      if (outcome.errors?.profile) {
        hasFieldErrors = true;
        nextErrors.profile = {
          ...nextErrors.profile,
          ...outcome.errors.profile,
        };
      }
      if (outcome.errorMessage) {
        nextErrorMessages.push(outcome.errorMessage);
      }
    };

    if (shouldUpdateProfile) {
      try {
        const authToken = localStorage.getItem('auth_token');
        const response = await ProfileService.updateProfile({
          profile: { name, email },
        });
        if ('success' in response && response.success) {
          if (nameChanged) {
            const updatedName = extractUserName(response.data) ?? name;
            setSavedName(updatedName);
            setName((draft) => (draft === name ? updatedName : draft));
            if (authToken && localStorage.getItem('auth_token') === authToken) {
              localStorage.setItem('auth_user_name', updatedName);
              window.dispatchEvent(new Event('auth-user-name-updated'));
            }
            nextSuccessMessages.push(PROFILE_SUCCESS_MESSAGE);
          }
          if (emailChanged) {
            nextSuccessMessages.push(EMAIL_SUCCESS_MESSAGE);
          }
        } else {
          applyOutcome(
            toOutcome(response, 'プロフィールの更新に失敗しました。')
          );
        }
      } catch (error) {
        console.error('An error occurred during profile update:', error);
        nextErrorMessages.push('プロフィールの更新中にエラーが発生しました。');
      }
    }

    if (shouldUpdatePassword) {
      try {
        const response = await ProfileService.updatePassword({
          profile: {
            current_password: currentPassword,
            password,
            password_confirmation: passwordConfirmation,
          },
        });
        const outcome = toOutcome(response, 'パスワードの変更に失敗しました。');
        if (outcome.succeeded) {
          nextSuccessMessages.push(PASSWORD_SUCCESS_MESSAGE);
          setCurrentPassword('');
          setPassword('');
          setPasswordConfirmation('');
        } else {
          applyOutcome(outcome);
        }
      } catch (error) {
        console.error('An error occurred during password update:', error);
        nextErrorMessages.push('パスワードの変更中にエラーが発生しました。');
      }
    }

    setErrors(hasFieldErrors ? nextErrors : undefined);
    setErrorMessages(nextErrorMessages);
    setSuccessMessages(nextSuccessMessages);
    setIsSubmitting(false);
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="space-y-6 px-0 text-base md:px-6 md:text-[20px]">
        <section>
          <ProfileEmailForm
            name={name}
            email={email}
            onNameChange={setName}
            onEmailChange={setEmail}
            nameError={errors?.profile?.name?.[0]}
            emailError={errors?.profile?.email?.[0]}
          />
        </section>

        <section>
          <h3 className="mb-4 text-lg font-bold text-gray-800">
            パスワード変更
          </h3>
          <ProfilePasswordForm
            currentPassword={currentPassword}
            password={password}
            passwordConfirmation={passwordConfirmation}
            onCurrentPasswordChange={setCurrentPassword}
            onPasswordChange={setPassword}
            onPasswordConfirmationChange={setPasswordConfirmation}
            errors={errors}
          />
        </section>

        {errorMessages.map((message) => (
          <ErrorMessage key={message} message={message} />
        ))}
        {successMessages.map((message) => (
          <p key={message} className="mt-1 text-sm text-green-600">
            {message}
          </p>
        ))}
      </div>

      <div className="mt-10 flex justify-center md:mt-14">
        <SubmitButton isSubmit text="変更する" disabled={isSubmitting} />
      </div>
    </form>
  );
};

export default ProfileView;
