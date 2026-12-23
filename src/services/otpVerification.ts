export const OTP_MAX_ATTEMPTS = 5

export type OtpFailureReason = 'invalid' | 'limit' | 'expired'

export class OtpVerificationError extends Error {
  constructor(public readonly reason: OtpFailureReason, message: string) {
    super(message)
  }
}
