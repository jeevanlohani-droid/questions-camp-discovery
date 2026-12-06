export function compassPaymentReady(ownsChild: boolean, signedAgreement: boolean, compassConsent: boolean) {
  return ownsChild && signedAgreement && compassConsent;
}