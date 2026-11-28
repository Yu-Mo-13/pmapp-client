'use client';

import React from 'react';
import { Profile } from '@/api/services/profile/profileService';
import ProfileEmailForm from './ProfileEmailForm';
import ProfilePasswordForm from './ProfilePasswordForm';

type ProfileViewProps = {
  profile: Profile;
};

const ProfileView: React.FC<ProfileViewProps> = ({ profile }) => {
  return (
    <div className="space-y-10 px-0 text-base md:px-6 md:text-[20px]">
      <section className="space-y-6">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-28">
          <span className="font-medium text-gray-700">名前</span>
          <span className="font-medium text-gray-700">{profile.name}</span>
        </div>

        <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-28">
          <span className="font-medium text-gray-700">メールアドレス</span>
          <span className="font-medium text-gray-700">{profile.email}</span>
        </div>

        <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-28">
          <span className="font-medium text-gray-700">ロール</span>
          <span className="font-medium text-gray-700">
            {profile.role.name ?? '-'}
          </span>
        </div>
      </section>

      <section>
        <h3 className="mb-4 text-lg font-bold text-gray-800">
          メールアドレス変更
        </h3>
        <ProfileEmailForm />
      </section>

      <section>
        <h3 className="mb-4 text-lg font-bold text-gray-800">パスワード変更</h3>
        <ProfilePasswordForm />
      </section>
    </div>
  );
};

export default ProfileView;
