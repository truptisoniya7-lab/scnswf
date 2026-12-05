interface StepIndicatorProps {
  currentStep: 1 | 2 | 3
}

export function StepIndicator({ currentStep }: StepIndicatorProps) {
  const steps = [
    { number: 1, label: 'Details' },
    { number: 2, label: 'Verify' },
    { number: 3, label: 'Role' },
  ]

  return (
    <div className="w-full mb-6" aria-label={`Step ${currentStep} of 3`}>
      <div className="flex items-center justify-between relative">
        {/* Background track */}
        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-[2px] bg-[#d8ebe2] z-0" />
        {/* Active progress fill */}
        <div
          className="absolute left-0 top-1/2 -translate-y-1/2 h-[2px] bg-[#1a5c3c] transition-all duration-300 z-0"
          style={{ width: `${((currentStep - 1) / 2) * 100}%` }}
        />

        {steps.map((s) => {
          const isCompleted = currentStep > s.number
          const isCurrent = currentStep === s.number

          return (
            <div key={s.number} className="relative z-10 flex flex-col items-center">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 border ${
                  isCurrent
                    ? 'bg-[#1a5c3c] text-white border-[#1a5c3c] shadow-[0_0_0_4px_rgba(26,92,60,0.16)] scale-110'
                    : isCompleted
                    ? 'bg-[#2d7a56] text-white border-[#2d7a56]'
                    : 'bg-[#f4f9f6] text-[#4b6a5b] border-[#a9d1bd]'
                }`}
              >
                {isCompleted ? '✓' : s.number}
              </div>
              <span
                className={`text-[11px] tracking-wide mt-1 font-medium transition-colors ${
                  isCurrent ? 'text-[#1a5c3c] font-bold' : 'text-[#4b6a5b]'
                }`}
              >
                {s.label}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
