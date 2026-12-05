import React, { useRef, useEffect } from 'react'

interface OtpInputProps {
  value: string
  onChange: (otp: string) => void
  onComplete?: (otp: string) => void
  isError?: boolean
  disabled?: boolean
  autoFocus?: boolean
}

export function OtpInput({
  value,
  onChange,
  onComplete,
  isError = false,
  disabled = false,
  autoFocus = true,
}: OtpInputProps) {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])

  // Ensure digits array has 6 items
  const digits = Array.from({ length: 6 }, (_, i) => value[i] || '')

  useEffect(() => {
    if (autoFocus && inputRefs.current[0] && !disabled) {
      inputRefs.current[0].focus()
    }
  }, [autoFocus, disabled])

  // Focus reset when error occurs
  useEffect(() => {
    if (isError && inputRefs.current[0]) {
      inputRefs.current[0].focus()
    }
  }, [isError])

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (!digits[index] && index > 0) {
        // Move to previous box if current box is empty
        inputRefs.current[index - 1]?.focus()
      } else {
        // Clear current box
        const newDigits = [...digits]
        newDigits[index] = ''
        onChange(newDigits.join(''))
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault()
      inputRefs.current[index - 1]?.focus()
    } else if (e.key === 'ArrowRight' && index < 5) {
      e.preventDefault()
      inputRefs.current[index + 1]?.focus()
    }
  }

  const handleChange = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value
    // Get last entered character
    const char = rawVal.replace(/\D/g, '').slice(-1)

    const newDigits = [...digits]
    newDigits[index] = char
    const newOtp = newDigits.join('')
    onChange(newOtp)

    if (char && index < 5) {
      inputRefs.current[index + 1]?.focus()
    }

    if (newOtp.length === 6 && onComplete) {
      onComplete(newOtp)
    }
  }

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault()
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (!pasted) return

    onChange(pasted)
    const nextIndex = Math.min(pasted.length, 5)
    inputRefs.current[nextIndex]?.focus()

    if (pasted.length === 6 && onComplete) {
      onComplete(pasted)
    }
  }

  return (
    <div
      role="group"
      aria-label="6-digit verification code"
      className={`flex items-center justify-center gap-1.5 min-[360px]:gap-2 sm:gap-3 ${isError ? 'auth-shake' : ''}`}
    >
      {Array.from({ length: 6 }).map((_, i) => (
        <input
          key={i}
          ref={(el) => {
            inputRefs.current[i] = el
          }}
          id={`otp-digit-${i}`}
          type="text"
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          pattern="[0-9]*"
          maxLength={1}
          value={digits[i]}
          disabled={disabled}
          onChange={(e) => handleChange(i, e)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={handlePaste}
          aria-label={`Digit ${i + 1} of 6`}
          className={`flex-1 min-w-0 max-w-[44px] sm:max-w-[48px] h-11 min-[360px]:h-12 sm:h-14 text-center text-lg min-[360px]:text-xl sm:text-2xl font-bold rounded-xl transition-all outline-none
            bg-[#f4f9f6] text-[#0f2419]
            border ${
              isError
                ? 'border-red-500 bg-red-50/40 shadow-[0_0_0_3px_rgba(239,68,68,0.15)]'
                : 'border-[#a9d1bd] focus:bg-white focus:border-[#1a5c3c] focus:shadow-[0_0_0_3px_rgba(26,92,60,0.14)]'
            }
            ${digits[i] ? 'scale-[1.02] border-[#1a5c3c] bg-[#e9f5ef]' : ''}
            disabled:opacity-50 disabled:cursor-not-allowed`}
        />
      ))}
    </div>
  )
}
