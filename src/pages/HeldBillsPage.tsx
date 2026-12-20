import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PauseCircle, PlayCircle, Trash2 } from 'lucide-react';
import type { HeldBill } from '../types';
import { useAppStore } from '../store/useAppStore';
import { usePosStore } from '../store/usePosStore';
import { useToastStore } from '../store/useToastStore';
import { Button, Card, ConfirmDialog, EmptyState, PageHeader } from '../components/ui';
import { formatDateTime } from '../utils/date';
import { formatINR, formatQty } from '../utils/money';

export function HeldBillsPage() {
  const heldBills = useAppStore((s) => s.heldBills);
  const deleteHeldBill = useAppStore((s) => s.deleteHeldBill);
  const settings = useAppStore((s) => s.settings);
  const resumeHeldBill = usePosStore((s) => s.resumeHeldBill);
  const currentCartLength = usePosStore((s) => s.cart.length);
  const showToast = useToastStore((s) => s.showToast);
  const navigate = useNavigate();

  const [deleteTarget, setDeleteTarget] = useState<HeldBill | null>(null);
  const [resumeTarget, setResumeTarget] = useState<HeldBill | null>(null);
  const sym = settings.currencySymbol || '₹';

  const doResume = (bill: HeldBill) => {
    resumeHeldBill(bill);
    deleteHeldBill(bill.id);
    showToast({ title: `Resumed "${bill.label}"`, type: 'success' });
    navigate('/');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Held Bills"
        subtitle="Temporarily parked bills waiting for customer checkout"
        actions={
          <Button variant="primary" onClick={() => navigate('/')}>
            Go to New Bill
          </Button>
        }
      />

      {heldBills.length === 0 ? (
        <Card>
          <EmptyState
            icon={<PauseCircle className="w-6 h-6" />}
            title="No held bills"
            description="Press F4 on the POS billing screen to park an active bill while serving another customer."
            action={
              <Button variant="outline" onClick={() => navigate('/')}>
                Open POS Billing
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {heldBills.map((bill) => (
            <Card key={bill.id} className="p-4 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-[18px] font-semibold text-[#111827]">{bill.label}</h2>
                    <p className="text-[13px] text-[#64748B] mt-0.5">
                      {formatDateTime(bill.heldAt)} • {bill.cashierName}
                    </p>
                  </div>
                  <div className="text-[20px] font-bold text-[#15803D] tabular-nums">
                    {formatINR(bill.totalPaise, { symbol: sym })}
                  </div>
                </div>

                <div className="mt-3 border-t border-[#E2E8F0] pt-2.5 space-y-1 text-[14px]">
                  {bill.items.map((item) => (
                    <div key={item.productId} className="flex justify-between text-[#334155]">
                      <span className="truncate pr-2">
                        {item.productName}{' '}
                        <span className="text-[#64748B] tabular-nums">
                          ({formatQty(item.quantity)} {item.unit})
                        </span>
                      </span>
                      <span className="tabular-nums font-medium shrink-0">
                        {formatINR(item.lineTotalPaise, { symbol: sym })}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  variant="primary"
                  className="flex-1"
                  onClick={() => {
                    if (currentCartLength > 0) setResumeTarget(bill);
                    else doResume(bill);
                  }}
                >
                  <PlayCircle className="w-4 h-4" />
                  Resume Bill
                </Button>
                <Button
                  variant="outline"
                  className="text-[#DC2626] hover:bg-[#FEE2E2]"
                  onClick={() => setDeleteTarget(bill)}
                  aria-label={`Delete ${bill.label}`}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Held Bill?"
        message={`Discard "${deleteTarget?.label ?? ''}" permanently?`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteHeldBill(deleteTarget.id);
            showToast({ title: 'Held bill deleted', type: 'info' });
          }
          setDeleteTarget(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(resumeTarget)}
        title="Replace Current Bill?"
        message="You already have items in the active POS cart. Resuming this held bill will replace the current cart."
        confirmLabel="Replace & Resume"
        variant="primary"
        onCancel={() => setResumeTarget(null)}
        onConfirm={() => {
          if (resumeTarget) doResume(resumeTarget);
          setResumeTarget(null);
        }}
      />
    </div>
  );
}
