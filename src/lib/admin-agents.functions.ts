import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { draftWithAgent } from './admin-agents.server';
export const runAdminAgent = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ kind: z.enum(['course','email','invoice']), brief: z.string().trim().min(10).max(5000) }).parse(d))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    if (role.error || !role.data) throw new Error('Administrator access required');
    const text = await draftWithAgent(data.kind, data.brief);
    if (data.kind !== 'course') {
      const saved = await context.supabase.from('admin_agent_drafts').insert({ kind: data.kind, brief: data.brief, body: text, created_by: context.userId }).select('id').single();
      if (saved.error) throw new Error('The draft could not be saved.');
    }
    return { text };
  });
