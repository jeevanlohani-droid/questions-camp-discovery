import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useState } from "react";
import { CircleHelp, LogOut, Mail } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { brandImages } from "@/lib/brand";
import { Button } from "@/components/ui/button";
import { Notifications } from "@/components/notifications";
import { supabase } from "@/integrations/supabase/client";
import { authUserQuery, myProfileQuery } from "@/lib/marketplace";

const ROLES = [
  { value: "parent", label: "Parent / Family" },
  { value: "student", label: "Student" },
  { value: "teacher", label: "Teacher" },
  { value: "center", label: "Center" },
  { value: "admin", label: "Admin" },
] as const;

export function SiteHeader() {
  const [help, setHelp] = useState(false);
  const { data: user } = useQuery(authUserQuery);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const { data: profile } = useQuery(myProfileQuery(user?.id));
  const setRole = useMutation({
    mutationFn: async (role: string) => {
      if (!user) throw new Error("Sign in required");
      const { error } = await supabase
        .from("profiles")
        .update({ preview_role: role })
        .eq("id", user.id);
      if (error) throw error;
      return role;
    },
    onError: (e: Error) => toast.error(e.message),
    onSuccess: (role) => {
      queryClient.invalidateQueries({ queryKey: ["profile", user?.id] });
      if (role === "parent") navigate({ to: "/dashboard" });
      else if (role === "student") navigate({ to: "/student" });
      else navigate({ to: "/views/$role", params: { role } });
    },
  });

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur">
      <div className="portal-topbar">
        <Link to="/" className="flex min-w-0 items-center gap-2 font-semibold">
          <img
            src={brandImages.logo}
            alt="Questions Camp · Critical Thinking"
            className="h-12 w-20 object-contain"
          />
          <span className="text-base font-extrabold text-foreground">
            Questions Camp<span className="text-accent">.</span>
            <small className="block text-[9px] font-semibold text-muted-foreground">
              CRITICAL THINKING
            </small>
          </span>
        </Link>
        <nav className="flex flex-wrap items-center gap-1 sm:gap-2">
          <Button variant="ghost" size="sm" asChild>
            <Link to="/">Browse courses</Link>
          </Button>
          {user ? (
            <>
              <Notifications userId={user.id} />
              <span className="hidden text-xs text-muted-foreground lg:inline">
                {profile?.display_name}
              </span>
              <select
                disabled={setRole.isPending}
                aria-label="Preview view as"
                className="portal-role-select h-8 rounded-md border border-input px-2 text-xs"
                value={profile?.preview_role ?? "parent"}
                onChange={(e) => setRole.mutate(e.target.value)}
              >
                {ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
              <Button variant="ghost" size="sm" onClick={() => setHelp(true)}>
                <CircleHelp className="size-4" />
                Help
              </Button>
              <Button variant="outline" size="sm" onClick={signOut}>
                <LogOut className="size-4" />
                Sign out
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" size="sm" asChild>
                <Link to="/auth">Sign In</Link>
              </Button>
              <Button variant="gold" size="sm" asChild>
                <Link to="/auth" search={{ mode: "signup" }}>
                  Sign Up
                </Link>
              </Button>
            </>
          )}
        </nav>
      </div>
      <Dialog open={help} onOpenChange={setHelp}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Help & contact</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Need a hand or have a question? Reach the Questions Camp team.
          </p>
          <Button asChild variant="secondary">
            <Link to="/help" onClick={() => setHelp(false)}>
              <CircleHelp className="size-4" />
              Open Help conversation
            </Link>
          </Button>
          <Button asChild variant="outline">
            <a href="mailto:info@questionscamp.com">
              <Mail className="size-4" />
              Email Questions Camp
            </a>
          </Button>
        </DialogContent>
      </Dialog>
    </header>
  );
}
