import React from 'react';
import { Search } from 'lucide-react';

interface FilterOption {
  label: string;
  value: string;
}

interface FilterDropdown {
  key: string;
  label: string;
  options: FilterOption[];
  value: string;
  onChange: (val: string) => void;
}

interface FilterBarProps {
  searchValue?: string;
  onSearchChange?: (val: string) => void;
  searchPlaceholder?: string;
  dropdowns?: FilterDropdown[];
  extraFilters?: React.ReactNode;
  actions?: React.ReactNode;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search records...',
  dropdowns = [],
  extraFilters,
  actions,
}) => {
  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4">
      {/* Search & Filters */}
      <div className="flex flex-1 flex-wrap items-center gap-3">
        {onSearchChange && (
          <div className="relative w-full sm:w-auto sm:min-w-[220px] sm:max-w-sm flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8EA39D]" />
            <input
              type="text"
              value={searchValue || ''}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full rounded-lg border border-[#263D38] bg-[#122526] py-2 pl-9 pr-3 text-xs sm:text-sm text-[#CFCAC0] placeholder-[#BDA98C] focus:border-[#D8C3A5] focus:outline-none focus:ring-1 focus:ring-[#D8C3A5]/30 transition-colors"
            />
          </div>
        )}

        {extraFilters}

        {dropdowns.map((dd) => (
          <div key={dd.key} className="flex items-center gap-1.5">
            <select
              value={dd.value}
              onChange={(e) => dd.onChange(e.target.value)}
              aria-label={dd.label}
              className="rounded-lg border border-[#263D38] bg-[#122526] px-3 py-2 text-xs sm:text-sm text-[#CFCAC0] focus:border-[#D8C3A5] focus:outline-none focus:ring-1 focus:ring-[#D8C3A5]/30 transition-colors cursor-pointer"
            >
              <option value="" className="bg-[#122526] text-[#8EA39D]">
                {dd.label}: All
              </option>
              {dd.options.map((opt) => (
                <option key={opt.value} value={opt.value} className="bg-[#122526] text-[#CFCAC0]">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>

      {/* Action buttons */}
      {actions && <div className="flex items-center gap-2 self-start lg:self-auto">{actions}</div>}
    </div>
  );
};
