import { AppShell } from "@/components/app-shell";
import { MagicLogin } from "@/components/auth/magic-login";
import { Panel, SectionTitle } from "@/components/ui";

export default async function MagicPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const params = await searchParams;

  return (
    <AppShell>
      <div className="mx-auto max-w-md">
        <Panel className="p-5">
          <SectionTitle eyebrow="auth" title="Magic-link" />
          <div className="mt-5">
            <MagicLogin token={params.token ?? ""} />
          </div>
        </Panel>
      </div>
    </AppShell>
  );
}
