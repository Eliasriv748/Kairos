import { StoreShell } from "@/components/store";
import { content } from "@/lib/db";
import type { SiteSettings } from "@/lib/content";
export const dynamic = "force-dynamic";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <StoreShell settings={content<SiteSettings>("settings")}>
      {children}
    </StoreShell>
  );
}
