import { StoreShell } from "@/components/shared/store";
import { content } from "@/lib/db";
import type { SiteSettings } from "@/lib/content";
// Load the saved store settings for all interior pages.
export const dynamic = "force-dynamic";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <StoreShell settings={content<SiteSettings>("settings")}>
      {children}
    </StoreShell>
  );
}
