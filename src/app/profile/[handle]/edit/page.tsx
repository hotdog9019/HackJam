import Link from "next/link";
import { notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { ProfileEditForm } from "@/components/profile/profile-edit-form";
import { Badge, IconButtonLink, Panel, SectionTitle } from "@/components/ui";
import { authOptions } from "@/lib/auth";
import { getProfileView } from "@/lib/profile-data";

export default async function ProfileEditPage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const session = await getServerSession(authOptions);
  const profile = await getProfileView(handle, session?.user?.id);

  if (!profile) {
    notFound();
  }

  if (!profile.isOwner) {
    return (
      <AppShell>
        <Panel className="p-5">
          <SectionTitle eyebrow="profile" title="Нет доступа" />
          <p className="mt-4 text-sm text-stone-400">Редактировать можно только свой профиль.</p>
          <Link href={`/profile/${profile.handle}`} className="focus-ring mt-5 inline-flex rounded-[7px] text-sm text-stone-300 hover:text-white">
            Вернуться к профилю
          </Link>
        </Panel>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-5">
        <Panel className="p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap gap-2">
                <Badge tone="neutral">profile</Badge>
                <Badge tone="neutral">settings</Badge>
              </div>
              <h1 className="mt-7 text-4xl font-semibold leading-none text-white sm:text-6xl">Редактирование</h1>
              <p className="mt-4 max-w-2xl text-sm leading-6 text-stone-400">
                Профиль виден командам, организаторам и жюри. Лучше держать его коротким и конкретным.
              </p>
            </div>
            <IconButtonLink href={`/profile/${profile.handle}`} label="Профиль" icon={ArrowLeft} />
          </div>
        </Panel>

        <Panel className="p-5">
          <ProfileEditForm profile={profile} />
        </Panel>
      </div>
    </AppShell>
  );
}
