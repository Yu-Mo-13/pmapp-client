import React from 'react';
import { notFound } from 'next/navigation';
import Title from '@/components/Title';
import {
  extractProfile,
  ProfileService,
} from '@/api/services/profile/profileService';
import { guardApiResponse } from '@/app/_lib/responseGuard';
import { getServerAuthConfig } from '@/lib/serverAuthConfig';
import ProfileView from './_components/ProfileView';

const Page: React.FC = async () => {
  const authConfig = await getServerAuthConfig();
  const response = guardApiResponse(await ProfileService.show(authConfig));

  const profile = extractProfile(response.data);
  if (!profile) {
    notFound();
  }

  return (
    <main className="flex-1 p-4 md:p-6" role="main">
      <div className="mb-6 flex flex-col gap-4 md:mb-8 md:flex-row md:items-center md:justify-between [&_h2]:mb-0">
        <Title title="マイプロフィール" />
      </div>
      <ProfileView profile={profile} />
    </main>
  );
};

export default Page;
