import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { adminAccounts, adminAccountAction } from "@/lib/accounts.functions";
export function AccountControls({ allowedIds }: { allowedIds: string[] }) {
  const list = useServerFn(adminAccounts);
  const action = useServerFn(adminAccountAction);
  const qc = useQueryClient();
  const { data, error } = useQuery({ queryKey: ["admin-accounts"], queryFn: () => list() });
  const save = useMutation({
    mutationFn: (v: {
      action: "invite" | "reset" | "deactivate" | "reactivate";
      userId?: string;
      email?: string;
      name?: string;
    }) => action({ data: { ...v, origin: window.location.origin } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-accounts"] });
      qc.invalidateQueries({ queryKey: ["role-data"] });
      toast.success("Account action completed");
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <section className="portal-workspace-section">
      <h2>Account access</h2>
      <form
        className="mb-5 flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          save.mutate({
            action: "invite",
            email: String(fd.get("email")),
            name: String(fd.get("name")),
          });
        }}
      >
        <div>
          <Label htmlFor="invite-name">Name</Label>
          <Input id="invite-name" name="name" minLength={2} required />
        </div>
        <div>
          <Label htmlFor="invite-email">Email</Label>
          <Input id="invite-email" name="email" type="email" required />
        </div>
        <Button disabled={save.isPending}>Send account invitation</Button>
      </form>
      <p className="mb-3 text-xs text-muted-foreground">
        Invitees choose their own password. Invitations never grant teacher, center or admin
        privileges. Deactivation blocks sign-in; existing sessions may last until their token
        expires.
      </p>
      {error && <p role="alert">Account access could not load.</p>}
      <div className="portal-table-wrap">
        <table className="portal-table">
          <thead>
            <tr>
              <th>Email</th>
              <th>Account</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {data
              ?.filter((u) => allowedIds.includes(u.id))
              .map((u) => {
                const banned = u.bannedUntil && Date.parse(u.bannedUntil) > Date.now();
                return (
                  <tr key={u.id}>
                    <td className="break-all">{u.email}</td>
                    <td>{banned ? "Deactivated" : "Active"}</td>
                    <td>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={save.isPending}
                          onClick={() => save.mutate({ action: "reset", userId: u.id })}
                        >
                          Send password reset
                        </Button>
                        <Button
                          size="sm"
                          variant={banned ? "secondary" : "outline"}
                          disabled={save.isPending}
                          onClick={() => {
                            if (
                              window.confirm(
                                banned
                                  ? "Reactivate this account?"
                                  : "Deactivate this account? It will be unable to sign in.",
                              )
                            )
                              save.mutate({
                                action: banned ? "reactivate" : "deactivate",
                                userId: u.id,
                              });
                          }}
                        >
                          {banned ? "Reactivate" : "Deactivate"}
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
