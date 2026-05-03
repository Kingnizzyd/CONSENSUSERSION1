import { SessionProvider } from "@/components/SessionProvider";
import { TopBar, BottomNav } from "@/components/Navigation";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <TopBar />
      <main className="mx-auto max-w-6xl px-4 pt-6 pb-24 md:pb-12">{children}</main>
      <BottomNav />
    </SessionProvider>
  );
}
