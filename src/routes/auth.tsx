import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { ACCOUNT_TYPES } from "@/lib/marketplace";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { role?: string; mode?: "signup" } => ({
    ...(typeof search["role"] === "string" && ["student", "parent", "teacher", "center", "admin"].includes(search["role"]) ? { role: search["role"] } : {}),
    ...(search["mode"] === "signup" ? { mode: "signup" as const } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Sign in — QuestionsCamp Marketplace" },
      { name: "description", content: "Sign in or create a QuestionsCamp account." },
      { property: "og:title", content: "Sign in — QuestionsCamp" },
      { property: "og:description", content: "Sign in or create a QuestionsCamp account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

type Mode = "signin" | "signup" | "forgot";

function AuthPage() {
  const entry = Route.useSearch();
  const [mode, setMode] = useState<Mode>(entry.mode ?? "signin");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const navigate = useNavigate();
  async function openAccount() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data: profile } = await supabase.from("profiles").select("preview_role").eq("id", user.id).maybeSingle();
    const role = entry.role ?? profile?.preview_role ?? "parent";
    if (entry.role) await supabase.from("profiles").update({ preview_role: role }).eq("id", user.id);
    if (role === "student") navigate({ to: "/student" });
    else if (["teacher", "center", "admin"].includes(role)) navigate({ to: "/views/$role", params: { role } });
    else navigate({ to: "/dashboard" });
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email") ?? "").trim();
    const password = String(fd.get("password") ?? "");
    setBusy(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await openAccount();
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email, password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { display_name: String(fd.get("display_name") ?? "").trim(), account_type: String(fd.get("account_type") ?? "family") },
          },
        });
        if (error) throw error;
        if (data.session) await openAccount();
        else setNotice("Check your email to confirm your account, then sign in.");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        setNotice("If that email has an account, a reset link is on its way.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  async function social(provider: "google" | "lovable") {
    const r = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
    if (r.error) { toast.error("Sign-in failed. Please try again."); return; }
    if (r.redirected) return;
    await openAccount();
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <h1 className="text-3xl font-semibold">{mode === "signup" ? "Create your account" : mode === "forgot" ? "Reset your password" : "Welcome back"}</h1>
      <p className="mt-2 text-muted-foreground">{mode === "signup" ? "Families, students, teachers and centers all start here." : entry.role ? `${entry.role === "center" ? "Center" : entry.role.charAt(0).toUpperCase() + entry.role.slice(1)} sign in · Continue your Questions Camp experience.` : "Sign in to continue your Questions Camp experience."}</p>
      {notice && <p className="mt-4 rounded-lg bg-secondary p-3 text-sm">{notice}</p>}
      {mode !== "forgot" && (
        <div className="mt-6 grid gap-2">
          <Button type="button" variant="outline" onClick={() => social("google")} className="border-[#747775] bg-[#FFFFFF] text-[#1F1F1F] hover:bg-[#FFFFFF]/90">
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
            Continue with Google
          </Button>
          <Button type="button" variant="outline" onClick={() => social("lovable")}><LovableMark className="size-[18px]" />Continue with Lovable</Button>
          <p className="my-2 text-center text-xs uppercase tracking-wide text-muted-foreground">or with email</p>
        </div>
      )}
      <form onSubmit={submit} className="space-y-4">
        {mode === "signup" && (
          <>
            <div className="space-y-1.5"><Label htmlFor="display_name">Your name or center name</Label><Input id="display_name" name="display_name" required /></div>
            <fieldset className="space-y-1.5">
              <legend className="text-sm font-medium">I am a…</legend>
              <div className="grid grid-cols-3 gap-2">
                {ACCOUNT_TYPES.map((t, i) => (
                  <label key={t.value} className="flex cursor-pointer items-center justify-center rounded-md border border-input bg-card px-2 py-2 text-sm has-[:checked]:border-primary has-[:checked]:bg-secondary">
                    <input type="radio" name="account_type" value={t.value} defaultChecked={i === 0} className="sr-only" />{t.label}
                  </label>
                ))}
              </div>
            </fieldset>
          </>
        )}
        <div className="space-y-1.5"><Label htmlFor="email">Email</Label><Input id="email" name="email" type="email" required autoComplete="email" /></div>
        {mode !== "forgot" && <div className="space-y-1.5"><Label htmlFor="password">Password</Label><Input id="password" name="password" type="password" required minLength={6} autoComplete={mode === "signup" ? "new-password" : "current-password"} /></div>}
        <Button type="submit" className="w-full" disabled={busy}>{busy ? "Please wait…" : mode === "signup" ? "Create account" : mode === "forgot" ? "Send reset link" : "Sign in"}</Button>
      </form>
      <div className="mt-5 flex flex-wrap justify-between gap-2 text-sm">
        {mode === "signin" ? (
          <>
            <button className="text-primary hover:underline" onClick={() => { setMode("signup"); setNotice(null); }}>New here? Create an account</button>
            <button className="text-muted-foreground hover:underline" onClick={() => { setMode("forgot"); setNotice(null); }}>Forgot password?</button>
          </>
        ) : (
          <button className="text-primary hover:underline" onClick={() => { setMode("signin"); setNotice(null); }}>Already have an account? Sign in</button>
        )}
      </div>
    </div>
  );
}
