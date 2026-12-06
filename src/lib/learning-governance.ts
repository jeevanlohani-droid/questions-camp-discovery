import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
export const CONSENT_PURPOSES = [
  { key: 'learning_data', label: 'Learning data', text: "I agree Questions Camp may collect and use my child's learning work and progress to run the program and show progress to me and my child's teacher." },
  { key: 'ai_personalization', label: 'AI personalization (DaVinci)', text: "I agree my child (when enrolled) may use DaVinci, QC's AI learning partner, grounded on my child's profile to explain results and suggest next steps. (Enrolled students only.)" },
  { key: 'communications', label: 'Communications', text: "I agree to receive messages from Questions Camp about my child's classes and progress." },
  { key: 'compass', label: 'Curiosity Compass', text: "I agree my child may complete the Curiosity Compass, and that results are shared with me and (if enrolled) my child's teacher." },
  { key: 'media', label: 'Media (optional)', text: "I agree my child's class work or presentations may be recorded for learning review (optional)." },
] as const;
export const learningEvidenceQuery = (studentId: string) => queryOptions({
  queryKey: ['learning-evidence', studentId],
  queryFn: async () => {
    const [attempts, evidence, consents] = await Promise.all([
      supabase.from('worksheet_attempts').select('*,lesson:learning_lessons(title,worksheet_label,week_number,course_id,build_bit)').eq('student_record_id',studentId).order('submitted_at',{ascending:false}).limit(200),
      supabase.from('validated_learning_evidence').select('*').eq('student_record_id',studentId).order('validated_at',{ascending:false}).limit(200),
      supabase.from('child_consents').select('*').eq('student_record_id',studentId).order('purpose').limit(5),
    ]);
    for(const r of [attempts,evidence,consents]) if(r.error) throw r.error;
    return {attempts:attempts.data??[],evidence:evidence.data??[],consents:consents.data??[]};
  }
});
export const consentQuery = (studentId:string) => queryOptions({queryKey:['consents',studentId],queryFn:async()=>{
  const r=await supabase.from('child_consents').select('*').eq('student_record_id',studentId).order('purpose').limit(5);if(r.error)throw r.error;return r.data??[];
}});
export function hasConsent(rows:{purpose:string;granted:boolean;withdrawn_at:string|null}[],purpose:string){return rows.some(r=>r.purpose===purpose&&r.granted&&!r.withdrawn_at);}
export function evidenceMet(rubric:unknown){if(!rubric||typeof rubric!=='object')return 0;return Object.values(rubric).filter(v=>v==='Met').length;}
