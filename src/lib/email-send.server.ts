import { supabaseAdmin } from '@/integrations/supabase/client.server';

const GATEWAY_URL = 'https://connector-gateway.lovable.dev/resend';
export const EMAIL_FROM = 'Questions Camp <hello@mail.questionscamp.com>';

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

async function resendSend(to: string, subject: string, text: string) {
  const lovableKey = process.env['LOVABLE_API_KEY'];
  const resendKey = process.env['RESEND_API_KEY'];
  if (!lovableKey || !resendKey) throw new Error('Email sending is not configured');
  const res = await fetch(`${GATEWAY_URL}/emails`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${lovableKey}`, 'X-Connection-Api-Key': resendKey },
    body: JSON.stringify({ from: EMAIL_FROM, to: [to], subject, text, html: `<div style="font-family:sans-serif;white-space:pre-line">${escapeHtml(text)}</div>` }),
  });
  const body = await res.text();
  if (!res.ok) {
    console.error(`Resend send failed [${res.status}]: ${body}`);
    throw new Error(`Email provider rejected the message [${res.status}]`);
  }
  return (JSON.parse(body) as { id?: string }).id ?? null;
}

/** Sends one approved, unsent email draft. Only approved drafts with a recipient and subject are sent. */
export async function sendApprovedDraft(id: string) {
  const { data: d, error } = await supabaseAdmin.from('admin_agent_drafts').select('*').eq('id', id).maybeSingle();
  if (error || !d) throw new Error('Email draft not found');
  if (d.kind !== 'email' || d.status !== 'approved' || d.sent_at || !d.recipient || !d.subject) throw new Error('Approve the email with a recipient and subject before sending');
  try {
    const messageId = await resendSend(d.recipient, d.subject, d.body);
    await supabaseAdmin.from('admin_agent_drafts').update({ status: 'sent', sent_at: new Date().toISOString(), provider_message_id: messageId, send_error: null }).eq('id', id);
    return { sent: true };
  } catch (e) {
    await supabaseAdmin.from('admin_agent_drafts').update({ send_error: e instanceof Error ? e.message : 'Send failed' }).eq('id', id);
    throw e;
  }
}

export async function sendDueEmails() {
  const { data } = await supabaseAdmin.from('admin_agent_drafts').select('id').eq('kind', 'email').eq('status', 'approved').is('sent_at', null).not('send_after', 'is', null).lte('send_after', new Date().toISOString()).limit(50);
  let sent = 0;
  for (const row of data ?? []) {
    try { await sendApprovedDraft(row.id); sent++; } catch { /* recorded on the draft */ }
  }
  return sent;
}
