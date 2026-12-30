import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { useTranslation } from '../../../app/context/useTranslation';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'warning' | 'info';
  onConfirm: () => void;
  onCancel: () => void;
}

const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  message,
  confirmText,
  cancelText,
  variant = 'danger',
  onConfirm,
  onCancel,
}) => {
  const { t } = useTranslation();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040813]/80 backdrop-blur-md p-4">
      <div className="w-full max-w-sm glass-bezel rounded-[22px]">
        <div className="glass-obsidian rounded-[21px] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
                  variant === 'danger'
                    ? 'bg-[#F43F5E]/14 border-[#F43F5E]/35 text-[#FDA4AF]'
                    : 'bg-[#188AC2]/14 border-[#38BDF8]/30 text-[#7DD3FC]'
                }`}
              >
                <AlertTriangle className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-sm text-[#F8FAFC]">{title}</h3>
            </div>
            <button
              type="button"
              onClick={onCancel}
              className="h-8 w-8 rounded-lg flex items-center justify-center text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[rgba(255,255,255,0.06)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className="text-xs text-[#CBD5E1] leading-relaxed">{message}</p>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[rgba(255,255,255,0.08)]">
            <button
              type="button"
              onClick={onCancel}
              className="btn-secondary min-h-[38px] rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
            >
              {cancelText || t('common.cancel')}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className={`min-h-[38px] rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${
                variant === 'danger' ? 'btn-danger' : 'btn-primary'
              }`}
            >
              {confirmText || t('common.confirm')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDialog;
