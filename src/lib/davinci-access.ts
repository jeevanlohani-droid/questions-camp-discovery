/** DaVinci is exclusively for an enrolled child using their own student self-report. */
export function canUseDaVinci(
  enrolled: boolean,
  isOwnStudent: boolean,
  respondent: string,
): boolean {
  return enrolled && isOwnStudent && respondent === "student";
}
