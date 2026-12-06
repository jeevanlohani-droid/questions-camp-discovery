import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { consentQuery, hasConsent } from '@/lib/learning-governance';
import { authUserQuery } from '@/lib/marketplace';
import { ParentAgreementStep } from '@/components/parent-agreement';
import { compassPaymentReady } from '@/lib/compass-payment-gate';

export function CompassPaymentReview({ studentId, children }: { studentId: string; children: ReactNode }) {
  const user = useQuery(authUserQuery);
  const child = useQuery({ queryKey: ['compass-payment-child', studentId], queryFn: async () => {
    const r = await supabase.from('student_records').select('id,name,parent_id,user_id').eq('id', studentId).maybeSingle();
    if (r.error) throw r.error;
    return r.data;
  }});
  const agreement = useQuery({ queryKey: ['compass-payment-agreement', studentId], queryFn: async () => {
    const r = await supabase.rpc('has_parent_agreement', { _student: studentId });
    if (r.error) throw r.error;
    return r.data;
  }});
  const consent = useQuery(consentQuery(studentId));
  if (user.isPending || child.isPending || agreement.isPending || consent.isPending) return <p role="status">Loading agreement…</p>;
  if (child.error || agreement.error || consent.error) return <p role="alert">Could not load this child's agreement. Close and try again.</p>;
  const ownsChild = !!user.data && !!child.data && (child.data.parent_id === user.data.id || child.data.user_id === user.data.id);
  if (!ownsChild || !child.data) return <p role="alert">Choose a child on your family account.</p>;
  if (compassPaymentReady(ownsChild, !!agreement.data, hasConsent(consent.data ?? [], 'compass'))) return <>{children}</>;
  if (child.data.parent_id !== user.data?.id) return <p>Your parent or guardian needs to sign the agreement and grant Curiosity Compass consent before payment. <Link to="/help" className="underline">Contact QC</Link></p>;
  return <>
    <p className="text-sm text-muted-foreground">Review the agreement and Curiosity Compass consent for {child.data.name} before payment.</p>
    <ParentAgreementStep key={studentId} studentId={studentId} childName={child.data.name} requiredPurpose="compass" initialConsents={Object.fromEntries((consent.data ?? []).map(c => [c.purpose, c.granted && !c.withdrawn_at]))} />
  </>;
}