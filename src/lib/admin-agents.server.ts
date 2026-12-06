import { GatewayError, streamMessage } from '@lovable.dev/ai-gateway';
export type AgentKind = 'course' | 'email' | 'invoice';
export async function draftWithAgent(kind: AgentKind, brief: string) {
  const system = kind === 'course'
    ? 'You are the Questions Camp admin course author agent. Draft an original course proposal for administrator review. Return plain text with lines exactly: Title: ..., Summary: ..., then Outline: followed by a 12-week list. Preserve curiosity, evidence, kind child-safe language. Do not invent prices, legal terms, Moodle links or approval status.'
    : kind === 'email'
      ? 'You are the Questions Camp admin email agent. Draft a concise, warm email for administrator review. Do not send, invent recipients, personal child data, prices or commitments.'
      : 'You are the Questions Camp admin invoice agent. Draft an invoice cover note or reconciliation checklist for administrator review only. Center commission uses agreed monthly tuition per enrolled student times the negotiated commission percent, default 20%. Teachers are paid offline; never propose payouts or charge anyone.';
  try {
    const stream = await streamMessage({ model: 'anthropic/claude-sonnet-5-5', max_tokens: 4000, system, messages: [{ role: 'user', content: brief }] });
    let text = '';
    for await (const event of stream) if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') text += event.delta.text;
    if (!text.trim()) throw new Error('The agent returned no draft.');
    return text.trim();
  } catch (e) {
    if (e instanceof GatewayError) { console.error('admin agent failed', e.code, e.ids); throw new Error('The admin agent could not draft right now. Your brief is still in the form.'); }
    throw e;
  }
}
