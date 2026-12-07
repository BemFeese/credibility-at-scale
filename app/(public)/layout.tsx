import { PublicShell } from "@/components/layout/PublicShell";
import { env } from "@/lib/config/env";

export default function PublicLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <PublicShell live preview={env.previewReadOnly}>
      {children}
    </PublicShell>
  );
}
