import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export const PARENT_AGREEMENT_VERSION = 'parent-draft-trial-v1';

export const DRAFT_PARENT_AGREEMENT = `DRAFT / placeholder text for the trial enrolment flow — NOT legal advice. Replace with Questions Camp's lawyer-approved wording before production use.

Parties. FlourishEd LLC, operating as Questions Camp ("QC"), and the parent or guardian enrolling the child named below.

1. Enrolment. You are enrolling your child in a Questions Camp course delivered virtually by QC or in person by a QC partner center.

2. Payment. QC-direct virtual courses and the Curiosity Compass are paid to QC online. In-person courses at a partner center are billed to you by that center, not by QC.

3. Course progression. Each course runs for its stated number of months at the price shown when you enrol. Details on cancelling the next course are shown in My requests.

4. Your child's data. Your consent choices below control how your child's information is used. You can withdraw any optional consent at any time from your Consent & child data page, and request an export or erasure of your child's learning data.

5. Conduct and safety. Classes follow QC's child-safety practices. Please tell your child's teacher about anything that helps your child learn safely.

(Placeholder terms for the trial — QC's approved Terms & Conditions will replace this text.)`;

/** Learning data is required to enrol; every other consent is optional. */
export const REQUIRED_CONSENTS = ['learning_data'] as const;

export function canSignParentAgreement(name: string, consents: Record<string, boolean>, accepted: boolean) {
  return accepted && name.trim().length >= 2 && REQUIRED_CONSENTS.every((k) => consents[k] === true);
}

export const parentAgreementQuery = (studentId: string) =>
  queryOptions({
    queryKey: ['parent-agreement', studentId],
    queryFn: async () => {
      const r = await supabase.from('parent_agreements').select('*').eq('student_record_id', studentId).order('signed_at', { ascending: false }).limit(1);
      if (r.error) throw r.error;
      return r.data?.[0] ?? null;
    },
  });
