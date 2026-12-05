import React from 'react'
import { Check } from 'lucide-react'

interface RoleCardProps {
  value: 'internship' | 'donor' | 'volunteer'
  label: string
  description: string
  icon: React.ReactNode
  isSelected: boolean
  onSelect: () => void
  disabled?: boolean
}

export function RoleCard({
  label,
  description,
  icon,
  isSelected,
  onSelect,
  disabled = false,
}: RoleCardProps) {
  return (
    <div
      role="radio"
      aria-checked={isSelected}
      tabIndex={0}
      onClick={() => !disabled && onSelect()}
      onKeyDown={(e) => {
        if (!disabled && (e.key === ' ' || e.key === 'Enter')) {
          e.preventDefault()
          onSelect()
        }
      }}
      className={`group relative p-4 rounded-xl border transition-all duration-200 cursor-pointer select-none flex items-start gap-3.5
        ${
          isSelected
            ? 'bg-[#e6f4ec] border-[#1a5c3c] shadow-[0_0_0_2px_rgba(26,92,60,0.18)] scale-[1.01]'
            : 'bg-[#f4f9f6] border-[#b7d9c8] hover:border-[#1a5c3c] hover:bg-[#edf6f1] hover:scale-[1.01]'
        }
        focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1a5c3c]
        ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
      `}
    >
      {/* Icon pill */}
      <div
        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
          isSelected
            ? 'bg-[#1a5c3c] text-white'
            : 'bg-[#dceee4] text-[#1a5c3c] group-hover:bg-[#cde6d8]'
        }`}
      >
        {icon}
      </div>

      {/* Content */}
      <div className="flex-1 pr-6">
        <h3 className="font-heading font-bold text-sm sm:text-base text-[#0f2419] leading-tight">
          {label}
        </h3>
        <p className="text-xs text-[#4b6a5b] mt-1 leading-snug">
          {description}
        </p>
      </div>

      {/* Selection indicator badge */}
      <div
        className={`absolute top-4 right-4 w-5 h-5 rounded-full flex items-center justify-center transition-all ${
          isSelected
            ? 'bg-[#1a5c3c] text-white scale-100'
            : 'border border-[#8eb8a3] bg-white scale-95 opacity-75 group-hover:opacity-100'
        }`}
      >
        {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
      </div>
    </div>
  )
}
