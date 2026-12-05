import { useState } from 'react'
import { OtpInput } from '../../../components/OtpInput'
import { useCountdown } from '../../../hooks/useCountdown'
import { Loader2, AlertCircle, ArrowLeft } from 'lucide-react'

interface OtpStepProps {
  email: string
  onSubmitOtp: (otp: string) => Promise<void>
  onResendOtp: () => Promise<void>
  onBackToDetails: () => void
  isLoading: boolean
  isResending: boolean
  errorMsg: string | null
  onClearError: () => void
}

function maskEmail(email: string): string {
  if (!email || !email.includes('@')) return email
  const [local, domain] = email.split('@')
  if (local.length <= 2) {
    return `${local[0]}*@${domain}`
  }
  return `${local[0]}***${local.slice(-1)}@${domain}`
}

export function OtpStep({
  email,
  onSubmitOtp,
  onResendOtp,
  onBackToDetails,
  isLoading,
  isResending,
  errorMsg,
  onClearError,
}: OtpStepProps) {
  const [otp, setOtp] = useState('')
  const [resendCount, setResendCount] = useState(0)
  const { secondsLeft, isActive, start } = useCountdown(30)

  // Start countdown initially
  useState(() => {
    start(30)
  })

  const handleOtpChange = (newOtp: string) => {
    setOtp(newOtp)
    if (errorMsg) onClearError()
  }

  const handleAutoSubmit = async (code: string) => {
    if (code.length === 6 && !isLoading) {
      await onSubmitOtp(code)
    }
  }

  const handleResendClick = async () => {
    if (resendCount >= 5 || isActive || isResending) return
    try {
      await onResendOtp()
      setResendCount((prev) => prev + 1)
      start(30)
      setOtp('')
    } catch {
      // Error handled by parent
    }
  }

  return (
    <div className="space-y-5">
      <div className="text-center">
        <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0f2419] tracking-tight">
          Verify your email
        </h2>
        <p className="text-xs sm:text-sm text-[#4b6a5b] mt-1.5 leading-relaxed">
          We sent a 6-digit code to{' '}
          <strong className="text-[#0f2419] font-semibold">{maskEmail(email)}</strong>
        </p>
      </div>

      {/* Error alert */}
      {errorMsg && (
        <div
          role="alert"
          aria-live="polite"
          className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2.5 animate-fadeIn"
        >
          <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
          <span className="flex-1 leading-snug">{errorMsg}</span>
          <button
            type="button"
            onClick={onClearError}
            className="text-red-500 hover:text-red-700 text-xs px-1 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* 6-digit OTP input */}
      <div className="py-2">
        <OtpInput
          value={otp}
          onChange={handleOtpChange}
          onComplete={handleAutoSubmit}
          isError={Boolean(errorMsg)}
          disabled={isLoading}
          autoFocus={true}
        />
      </div>

      {/* Manual Submit Button (for users who prefer clicking) */}
      <button
        type="button"
        disabled={otp.length !== 6 || isLoading}
        onClick={() => handleAutoSubmit(otp)}
        className="w-full h-12 rounded-xl text-white font-heading font-bold text-sm tracking-wide transition-all duration-200 flex items-center justify-center cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_4px_14px_rgba(26,92,60,0.35)] hover:shadow-[0_6px_20px_rgba(26,92,60,0.5)] hover:-translate-y-0.5 active:translate-y-0"
        style={{
          background: 'linear-gradient(135deg, #1a5c3c, #2d7a56)',
        }}
      >
        {isLoading ? (
          <div className="flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-white" />
            <span>Verifying code...</span>
          </div>
        ) : (
          <span>Continue to Role Selection &rarr;</span>
        )}
      </button>

      {/* Resend & Change Email Actions */}
      <div className="flex items-center justify-between text-xs pt-1 text-[#4b6a5b]">
        <button
          type="button"
          onClick={onBackToDetails}
          disabled={isLoading}
          className="inline-flex items-center gap-1 hover:text-[#1a5c3c] transition-colors cursor-pointer py-1 font-medium"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Change email</span>
        </button>

        <div>
          {resendCount >= 5 ? (
            <span className="text-red-600 font-medium">Max resends reached</span>
          ) : isActive ? (
            <span>
              Resend in <strong className="text-[#0f2419]">{secondsLeft}s</strong>
            </span>
          ) : (
            <button
              type="button"
              disabled={isResending || isLoading}
              onClick={handleResendClick}
              className="font-bold underline text-[#1a5c3c] hover:text-[#2d7a56] transition-colors cursor-pointer disabled:opacity-50"
            >
              {isResending ? 'Sending...' : 'Resend code'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
