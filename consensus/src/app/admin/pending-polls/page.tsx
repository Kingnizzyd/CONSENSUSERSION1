import Link from "next/link";
import { Shield, LogIn } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { isDemoMode } from "@/lib/demo-data";
import { AdminPendingPolls } from "@/components/AdminPendingPolls";

export const dynamic = "force-dynamic";

export default async function PendingPollsPage() {
  if (isDemoMode()) {
    return (
      <div className="max-w-5xl mx-auto space-y-6">
        <Header />
        <AdminPendingPolls demoMode />
      </div>
    );
  }

  const supabase = createClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;

  if (!user) {
    return (
      <div className="max-w-md mx-auto card p-8 text-center space-y-4">
        <Shield className="w-12 h-12 mx-auto text-muted" />
        <h1 className="text-xl font-display font-bold">Admin access required</h1>
        <p className="text-sm text-muted">Sign in to review pending polls.</p>
        <Link href="/auth" className="btn-primary inline-flex">
          <LogIn className="w-4 h-4" /> Sign in
        </Link>
      </div>
    );
  }

  const { data: profile } = await supabase.from("users").select("is_admin").eq("id", user.id).single();
  const isAdmin = !!profile?.is_admin;

  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto card p-8 text-center space-y-4">
        <Shield className="w-12 h-12 mx-auto text-muted" />
        <h1 className="text-xl font-display font-bold">Not authorized</h1>
        <p className="text-sm text-muted">This route is restricted to admins.</p>
        <Link href="/" className="btn-ghost inline-flex">Back to feed</Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <Header />
      <AdminPendingPolls />
    </div>
  );
}

function Header() {
  return (
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 rounded-xl bg-elevated border border-border flex items-center justify-center">
        <Shield className="w-5 h-5 text-brand" />
      </div>
      <div>
        <h1 className="text-2xl font-display font-bold">Pending Polls</h1>
        <p className="text-sm text-muted">Review AI-ingested drafts before they hit the feed.</p>
      </div>
    </div>
  );
}

