import { AppShell } from "@/components/app-shell";
import { AuthPanel } from "@/components/auth/auth-panel";
import { GitProviderPanel } from "@/components/auth/git-provider-panel";
import { Panel, SectionTitle } from "@/components/ui";

export default function AuthPage() {
  return (
    <AppShell>
      <div className="mx-auto grid max-w-4xl gap-5 md:grid-cols-[1fr_1fr]">
        <Panel className="p-5">
          <SectionTitle eyebrow="auth" title="Вход участника" />
          <AuthPanel />
        </Panel>

        <Panel className="p-5">
          <SectionTitle eyebrow="providers" title="Привязки профиля" />
          <GitProviderPanel />
        </Panel>
      </div>
    </AppShell>
  );
}
