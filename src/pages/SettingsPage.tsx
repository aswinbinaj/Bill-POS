import React, { useState } from 'react';
import { Save, RotateCcw } from 'lucide-react';
import type { ReceiptSize, VoiceLanguage } from '../types';
import { useAppStore } from '../store/useAppStore';
import { usePosStore } from '../store/usePosStore';
import { useToastStore } from '../store/useToastStore';
import { Button, Card, ConfirmDialog, Input, Label, PageHeader, Select, Switch, Textarea } from '../components/ui';

export function SettingsPage() {
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const resetDemoData = useAppStore((s) => s.resetDemoData);
  const setVoiceLanguage = usePosStore((s) => s.setVoiceLanguage);
  const showToast = useToastStore((s) => s.showToast);

  const [form, setForm] = useState(settings);
  const [resetOpen, setResetOpen] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      ...form,
      taxRatePercent: form.taxEnabled ? Math.max(0, Number(form.taxRatePercent) || 0) : 0,
    });
    setVoiceLanguage(form.defaultVoiceLanguage);
    showToast({ title: 'Settings saved', type: 'success' });
  };

  return (
    <div className="space-y-4 max-w-3xl">
      <PageHeader
        title="Settings"
        subtitle="Configure shop details, thermal receipts, voice language and optional tax"
      />

      <form onSubmit={handleSave} className="space-y-4">
        <Card className="p-5 space-y-4">
          <h2 className="text-[18px] font-semibold text-[#111827]">Shop Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="set-name">Shop Name</Label>
              <Input
                id="set-name"
                value={form.shopName}
                onChange={(e) => setForm({ ...form, shopName: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="set-ml">Shop Name (Malayalam)</Label>
              <Input
                id="set-ml"
                value={form.shopMalayalamName}
                onChange={(e) => setForm({ ...form, shopMalayalamName: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="set-phone">Phone Number</Label>
              <Input
                id="set-phone"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="set-curr">Currency Symbol</Label>
              <Input
                id="set-curr"
                value={form.currencySymbol}
                onChange={(e) => setForm({ ...form, currencySymbol: e.target.value })}
              />
            </div>
          </div>
          <div>
            <Label htmlFor="set-addr">Shop Address</Label>
            <Textarea
              id="set-addr"
              rows={2}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
        </Card>

        <Card className="p-5 space-y-4">
          <h2 className="text-[18px] font-semibold text-[#111827]">Billing & Voice Preferences</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="set-prefix">Invoice Prefix</Label>
              <Input
                id="set-prefix"
                value={form.invoicePrefix}
                onChange={(e) => setForm({ ...form, invoicePrefix: e.target.value.toUpperCase() })}
              />
            </div>
            <div>
              <Label htmlFor="set-size">Thermal Receipt Size</Label>
              <Select
                id="set-size"
                value={form.receiptSize}
                onChange={(e) => setForm({ ...form, receiptSize: e.target.value as ReceiptSize })}
              >
                <option value="58mm">58mm (Compact)</option>
                <option value="80mm">80mm (Standard)</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="set-lang">Default Voice Language</Label>
              <Select
                id="set-lang"
                value={form.defaultVoiceLanguage}
                onChange={(e) => setForm({ ...form, defaultVoiceLanguage: e.target.value as VoiceLanguage })}
              >
                <option value="en-IN">English (India)</option>
                <option value="ml-IN">Malayalam (India)</option>
              </Select>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <Switch
              checked={form.roundOffEnabled}
              onChange={(v) => setForm({ ...form, roundOffEnabled: v })}
              label="Round off grand total to nearest rupee"
            />
            <Switch
              checked={form.lowStockAlertsEnabled}
              onChange={(v) => setForm({ ...form, lowStockAlertsEnabled: v })}
              label="Show low-stock alerts on dashboard and sidebar"
            />
            <Switch
              checked={form.confirmBeforePrint}
              onChange={(v) => setForm({ ...form, confirmBeforePrint: v })}
              label="Ask for confirmation before opening print dialog"
            />
          </div>

          <div>
            <Label htmlFor="set-footer">Receipt Footer Message</Label>
            <Input
              id="set-footer"
              value={form.receiptFooterMessage}
              onChange={(e) => setForm({ ...form, receiptFooterMessage: e.target.value })}
            />
          </div>
        </Card>

        <Card className="p-5 space-y-4">
          <h2 className="text-[18px] font-semibold text-[#111827]">Optional Tax Configuration</h2>
          <p className="text-[14px] text-[#64748B]">
            Tax is disabled by default. Configure your applicable business tax rate only if required for your shop.
          </p>
          <Switch
            checked={form.taxEnabled}
            onChange={(v) => setForm({ ...form, taxEnabled: v })}
            label="Enable tax calculation on bills"
          />
          {form.taxEnabled && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="set-taxlabel">Tax Label</Label>
                <Input
                  id="set-taxlabel"
                  value={form.taxLabel}
                  onChange={(e) => setForm({ ...form, taxLabel: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="set-taxrate">Tax Rate (%)</Label>
                <Input
                  id="set-taxrate"
                  type="number"
                  step="0.1"
                  min="0"
                  max="50"
                  value={form.taxRatePercent}
                  onChange={(e) =>
                    setForm({ ...form, taxRatePercent: parseFloat(e.target.value) || 0 })
                  }
                  className="tabular-nums"
                />
              </div>
              <div>
                <Label htmlFor="set-gstin">GSTIN (Optional)</Label>
                <Input
                  id="set-gstin"
                  value={form.gstNumber ?? ''}
                  onChange={(e) => setForm({ ...form, gstNumber: e.target.value })}
                />
              </div>
            </div>
          )}
        </Card>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="outline" className="text-[#DC2626]" onClick={() => setResetOpen(true)}>
            <RotateCcw className="w-4 h-4" />
            Reset Demo Data
          </Button>
          <Button type="submit" variant="primary" size="lg">
            <Save className="w-4 h-4" />
            Save Settings
          </Button>
        </div>
      </form>

      <ConfirmDialog
        open={resetOpen}
        title="Reset All Demo Data?"
        message="This will clear local changes and restore the original dummy products, invoices, purchases and settings."
        confirmLabel="Reset Data"
        onCancel={() => setResetOpen(false)}
        onConfirm={() => {
          resetDemoData();
          setResetOpen(false);
          showToast({ title: 'Demo data restored', type: 'info' });
        }}
      />
    </div>
  );
}
