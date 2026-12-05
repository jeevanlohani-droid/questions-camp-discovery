import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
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
      else if (role === "student") navigate({ to: "/journey" });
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
      <div className="mx-auto flex min-h-24 flex-wrap py-2 max-w-6xl items-center justify-between gap-3 px-4">
        <Link to="/" className="flex min-w-0 items-center gap-2 font-semibold">
          <img src={brandImages.logo} alt="Questions Camp · Critical Thinking" className="h-20 w-28 object-contain" />
        </Link>
        <nav className="flex flex-wrap items-center gap-1 sm:gap-2">
          <Button variant="ghost" size="sm" asChild>
            <Link to="/listings">Browse</Link>
          </Button>
          {user ? (
            <>
              <Notifications userId={user.id} />
              <select
                disabled={setRole.isPending}
                aria-label="Preview view as"
                className="h-8 rounded-md border border-input bg-card px-2 text-sm"
                value={profile?.preview_role ?? "parent"}
                onChange={(e) => setRole.mutate(e.target.value)}
              >
                {ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    View: {r.label}
                  </option>
                ))}
              </select>
              <Button variant="ghost" size="sm" asChild className="hidden sm:inline-flex">
                <Link to="/dashboard">Dashboard</Link>
              </Button>
              <Button variant="outline" size="sm" onClick={signOut}>
                Sign out
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" size="sm" asChild><Link to="/auth">Sign In</Link></Button>
              <Button variant="gold" size="sm" asChild><Link to="/auth">Sign Up</Link></Button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
