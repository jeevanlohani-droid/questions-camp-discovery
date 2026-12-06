import { createFileRoute } from '@tanstack/react-router';
import { authenticateCronRequest } from '@/integrations/supabase/cron-auth';
import { sendDueEmails } from '@/lib/email-send.server';

export const Route = createFileRoute('/api/public/jobs/send-scheduled-emails')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;
        const sent = await sendDueEmails();
        return Response.json({ sent });
      },
    },
  },
});
