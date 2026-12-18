import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isDestructive?: boolean;
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  isDestructive = false,
  isLoading = false,
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          onClick={onCancel}
        />

        {/* Modal Dialog */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.15 }}
          className="relative w-full max-w-md overflow-hidden rounded-xl border border-[#263D38] bg-[#122526] p-6 shadow-2xl z-10 text-[#CFCAC0]"
        >
          <button
            type="button"
            onClick={onCancel}
            className="absolute top-4 right-4 rounded-lg p-1 text-[#8EA39D] hover:text-[#CFCAC0] hover:bg-[#1B3633] transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="flex items-start gap-4">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${
                isDestructive
                  ? 'bg-[#D97870]/15 text-[#D97870] border-[#D97870]/35'
                  : 'bg-[#D8C3A5]/15 text-[#E9DDCA] border-[#D8C3A5]/35'
              }`}
            >
              <AlertTriangle className="h-5 w-5" />
            </div>

            <div className="flex-1">
              <h3
                className="text-base font-semibold text-[#E9DDCA]"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                {title}
              </h3>
              <p className="mt-2 text-xs sm:text-sm text-[#8EA39D] leading-relaxed">
                {message}
              </p>
            </div>
          </div>

          <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-[#263D38]">
            <button
              type="button"
              onClick={onCancel}
              disabled={isLoading}
              className="rounded-lg border border-[#263D38] bg-[#0B1D1F] px-4 py-2 text-xs sm:text-sm font-medium text-[#8EA39D] hover:bg-[#1B3633] hover:text-[#CFCAC0] transition-colors disabled:opacity-50 cursor-pointer"
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={isLoading}
              className={`rounded-lg px-4 py-2 text-xs sm:text-sm font-bold transition-colors disabled:opacity-50 cursor-pointer ${
                isDestructive
                  ? 'bg-[#D97870] text-[#091719] hover:bg-[#e38c85]'
                  : 'bg-[#D8C3A5] text-[#091719] hover:bg-[#E9DDCA]'
              }`}
            >
              {isLoading ? 'Processing...' : confirmLabel}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
