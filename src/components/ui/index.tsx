import React from 'react';
import { X } from 'lucide-react';
import { cn } from '../../utils/cn';

/* ---------- Button ---------- */
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg' | 'icon';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', type = 'button', ...props }, ref) => {
    const variantStyles: Record<NonNullable<ButtonProps['variant']>, string> = {
      primary: 'bg-[#15803D] text-white hover:bg-[#166534] border border-transparent',
      secondary: 'bg-[#F1F5F9] text-[#111827] hover:bg-[#E2E8F0] border border-[#E2E8F0]',
      outline: 'bg-white text-[#111827] hover:bg-[#F8FAFC] border border-[#CBD5E1]',
      danger: 'bg-[#DC2626] text-white hover:bg-[#B91C1C] border border-transparent',
      ghost: 'bg-transparent text-[#334155] hover:bg-[#F1F5F9] border border-transparent',
    };
    const sizeStyles: Record<NonNullable<ButtonProps['size']>, string> = {
      sm: 'min-h-[38px] px-3 text-[14px] rounded-md',
      md: 'min-h-[44px] px-4 text-[16px] rounded-lg',
      lg: 'min-h-[52px] px-6 text-[16px] rounded-lg',
      icon: 'min-h-[44px] min-w-[44px] p-2 rounded-lg',
    };
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'inline-flex items-center justify-center gap-2 font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed select-none whitespace-nowrap',
          variantStyles[variant],
          sizeStyles[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

/* ---------- Input ---------- */
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'w-full min-h-[44px] px-3.5 rounded-lg border border-[#CBD5E1] bg-white text-[16px] text-[#111827] placeholder:text-[#94A3B8] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/15 disabled:bg-[#F1F5F9] disabled:text-[#64748B]',
        className
      )}
      {...props}
    />
  )
);
Input.displayName = 'Input';

/* ---------- Select ---------- */
export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        'w-full min-h-[44px] px-3 rounded-lg border border-[#CBD5E1] bg-white text-[16px] text-[#111827] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/15 disabled:bg-[#F1F5F9]',
        className
      )}
      {...props}
    >
      {children}
    </select>
  )
);
Select.displayName = 'Select';

/* ---------- Textarea ---------- */
export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        'w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-[16px] text-[#111827] placeholder:text-[#94A3B8] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/15',
        className
      )}
      {...props}
    />
  )
);
Textarea.displayName = 'Textarea';

/* ---------- Label ---------- */
export function Label({ className, children, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label className={cn('block text-[14px] font-medium text-[#334155] mb-1.5', className)} {...props}>
      {children}
    </label>
  );
}

/* ---------- Card ---------- */
export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={cn('bg-white border border-[#E2E8F0] rounded-lg', className)}>
      {children}
    </div>
  );
}

/* ---------- Badge ---------- */
export function Badge({
  variant = 'neutral',
  className,
  children,
}: {
  variant?: 'neutral' | 'success' | 'warning' | 'danger' | 'info';
  className?: string;
  children: React.ReactNode;
}) {
  const styles = {
    neutral: 'bg-[#F1F5F9] text-[#334155] border-[#E2E8F0]',
    success: 'bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]',
    warning: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
    danger: 'bg-[#FEE2E2] text-[#B91C1C] border-[#FECACA]',
    info: 'bg-[#E0F2FE] text-[#075985] border-[#BAE6FD]',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-[13px] font-medium border whitespace-nowrap',
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

/* ---------- Switch ---------- */
export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-3 min-h-[44px] cursor-pointer"
    >
      <span
        className={cn(
          'relative inline-flex h-6 w-11 items-center rounded-full transition-colors border',
          checked ? 'bg-[#15803D] border-[#15803D]' : 'bg-[#E2E8F0] border-[#CBD5E1]'
        )}
      >
        <span
          className={cn(
            'inline-block h-4 w-4 transform rounded-full bg-white transition-transform',
            checked ? 'translate-x-6' : 'translate-x-1'
          )}
        />
      </span>
      {label && <span className="text-[15px] text-[#111827]">{label}</span>}
    </button>
  );
}

/* ---------- Modal / Dialog ---------- */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  maxWidth = 'max-w-xl',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={cn(
          'w-full bg-white border border-[#E2E8F0] rounded-lg max-h-[92vh] flex flex-col',
          maxWidth
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[#E2E8F0]">
          <div>
            <h2 className="text-[20px] font-semibold text-[#111827] leading-snug">{title}</h2>
            {description && <p className="text-[14px] text-[#64748B] mt-0.5">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#111827]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto pos-scroll">{children}</div>
      </div>
    </div>
  );
}

/* ---------- Confirm Dialog ---------- */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary';
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal open={open} onClose={onCancel} title={title} maxWidth="max-w-md">
      <p className="text-[16px] text-[#334155] mb-6">{message}</p>
      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
        <Button variant="outline" onClick={onCancel}>
          {cancelLabel}
        </Button>
        <Button variant={variant === 'danger' ? 'danger' : 'primary'} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

/* ---------- Empty State ---------- */
export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <div className="w-12 h-12 rounded-lg bg-[#F1F5F9] text-[#64748B] flex items-center justify-center mb-3">
        {icon}
      </div>
      <h3 className="text-[18px] font-semibold text-[#111827]">{title}</h3>
      <p className="text-[15px] text-[#64748B] mt-1 max-w-md">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/* ---------- Page Header ---------- */
export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
      <div>
        <h1 className="text-[24px] md:text-[26px] font-semibold text-[#111827] leading-tight">
          {title}
        </h1>
        {subtitle && <p className="text-[15px] text-[#64748B] mt-0.5">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
