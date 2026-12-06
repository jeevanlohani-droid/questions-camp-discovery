import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { CONSENT_PURPOSES } from "@/lib/learning-governance";
import { DRAFT_PARENT_AGREEMENT, PARENT_AGREEMENT_VERSION, REQUIRED_CONSENTS, canSignParentAgreement } from "@/lib/parent-agreement";

export function ParentAgreementStep({ studentId, childName, onSigned, requiredPurpose, initialConsents }: { studentId: string; childName: string; onSigned?: () => void; requiredPurpose?: string; initialConsents?: Record<string, boolean> }) {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [consents, setConsents] = useState<Record<string, boolean>>({ learning_data: true, ...initialConsents });
  const sign = useMutation({
    mutationFn: async () => {
      const r = await supabase.rpc("sign_parent_agreement", {
        _student: studentId,
        _version: PARENT_AGREEMENT_VERSION,
        _text: DRAFT_PARENT_AGREEMENT,
        _name: name,
        _consents: Object.fromEntries(CONSENT_PURPOSES.map((p) => [p.key, consents[p.key] === true])),
      });
      if (r.error) throw new Error(r.error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries();
      toast.success("Parental Agreement signed");
      onSigned?.();
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <section aria-label="Parental Agreement" className="mt-5 space-y-3 rounded-lg border border-border bg-secondary/40 p-4">
      <h3 className="font-bold">Step 1 · Parental Agreement & Terms for {childName}</h3>
      <p className="text-xs text-muted-foreground">Draft trial wording — lawyer-approved text to come.</p>
      <div className="max-h-56 overflow-y-auto whitespace-pre-line rounded-md bg-card p-3 text-sm">{DRAFT_PARENT_AGREEMENT}</div>
      <fieldset className="space-y-2">
        <legend className="text-sm font-bold">Consent choices for {childName}</legend>
        {CONSENT_PURPOSES.map((p) => {
          const required = (REQUIRED_CONSENTS as readonly string[]).includes(p.key);
          return (
            <label key={p.key} className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-1"
                aria-label={p.label}
                checked={consents[p.key] === true}
                onChange={(e) => setConsents((c) => ({ ...c, [p.key]: e.target.checked }))}
              />
              <span><b>{p.label}{p.key === requiredPurpose ? " (required for Compass)" : required ? " (required to enrol)" : p.label.includes("optional") ? "" : " (optional)"}</b> — {p.text}</span>
            </label>
          );
        })}
      </fieldset>
      <div className="space-y-1.5">
        <Label htmlFor={`agreement-name-${studentId}`}>Parent or guardian full name</Label>
        <Input id={`agreement-name-${studentId}`} value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" className="mt-1" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
        I am this child's parent or guardian and accept the agreement and terms above.
      </label>
      <Button type="button" className="w-full" disabled={sign.isPending || !canSignParentAgreement(name, consents, accepted) || (!!requiredPurpose && !consents[requiredPurpose])} onClick={() => sign.mutate()}>
        {sign.isPending ? "Signing…" : "Sign agreement & continue"}
      </Button>
    </section>
  );
}
