import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';
import { useToastStore } from '../../store/useToastStore';

export function ToastContainer() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] no-print">
      {toasts.map((t) => {
        const icon =
          t.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-[#15803D] shrink-0" />
          ) : t.type === 'warning' ? (
            <AlertTriangle className="w-5 h-5 text-[#D97706] shrink-0" />
          ) : t.type === 'error' ? (
            <XCircle className="w-5 h-5 text-[#DC2626] shrink-0" />
          ) : (
            <Info className="w-5 h-5 text-[#0284C7] shrink-0" />
          );

        const border =
          t.type === 'success'
            ? 'border-l-[#15803D]'
            : t.type === 'warning'
            ? 'border-l-[#D97706]'
            : t.type === 'error'
            ? 'border-l-[#DC2626]'
            : 'border-l-[#0284C7]';

        return (
          <div
            key={t.id}
            role="status"
            className={`flex items-start gap-3 bg-white border border-[#E2E8F0] border-l-4 ${border} rounded-lg px-4 py-3 shadow-sm`}
          >
            <div className="mt-0.5">{icon}</div>
            <div className="flex-1 min-w-0">
              <p className="text-[15px] font-medium text-[#111827]">{t.title}</p>
              {t.description && (
                <p className="text-[14px] text-[#64748B] mt-0.5 break-words">{t.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              className="text-[#64748B] hover:text-[#111827] p-1"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
