import { describe, expect, it } from 'vitest';
import { commissionCents, parseCourseDraft } from '@/lib/course-authoring';
describe('center commission', () => {
  it('uses agreed monthly tuition times the default 20% commission', () => expect(commissionCents(12000, 20)).toBe(2400));
  it('uses a negotiated center commission percentage', () => expect(commissionCents(9000, 15)).toBe(1350));
});
describe('course author draft parsing', () => {
  it('keeps title, summary and outline separate for review', () => expect(parseCourseDraft('Title: Sky Lab\nSummary: Testing claims about weather.\nOutline:\nWeek 1')).toEqual({ title: 'Sky Lab', summary: 'Testing claims about weather.', outline: 'Week 1' }));
});
