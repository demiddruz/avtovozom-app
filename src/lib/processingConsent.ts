// Match the published website and backend/app/pd_consent.py.
export const PD_CONSENT_VERSION = "2026-12-07-2";
export type SubmissionConsent = {pd_consent:boolean;terms_accepted:boolean;consent_version:string};
export function processingConsentFields(accepted:boolean,termsAccepted:boolean):SubmissionConsent{
  return {pd_consent:accepted,terms_accepted:termsAccepted,consent_version:PD_CONSENT_VERSION};
}
