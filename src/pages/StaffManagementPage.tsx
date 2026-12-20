import React, { useState } from 'react';
import { Plus, UserCheck, Power } from 'lucide-react';
import type { StaffRole } from '../types';
import { useAppStore } from '../store/useAppStore';
import { useToastStore } from '../store/useToastStore';
import { Badge, Button, Card, Input, Label, Modal, PageHeader, Select } from '../components/ui';
import { toDateInputValue } from '../utils/date';

export function StaffManagementPage() {
  const staff = useAppStore((s) => s.staff);
  const settings = useAppStore((s) => s.settings);
  const addStaff = useAppStore((s) => s.addStaff);
  const toggleStaffActive = useAppStore((s) => s.toggleStaffActive);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const showToast = useToastStore((s) => s.showToast);

  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [role, setRole] = useState<StaffRole>('cashier');
  const [phone, setPhone] = useState('');
  const [pinCode, setPinCode] = useState('0000');
  const [err, setErr] = useState('');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      setErr('Name and phone number are required.');
      return;
    }
    addStaff({
      name: name.trim(),
      role,
      phone: phone.trim(),
      pinCode: pinCode.trim() || '0000',
      isActive: true,
      joinedAt: toDateInputValue(),
    });
    showToast({ title: `${name.trim()} added to staff`, type: 'success' });
    setOpen(false);
    setName('');
    setPhone('');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Staff Management"
        subtitle="Demo staff roster and active billing cashier selection (no real auth yet)"
        actions={
          <Button variant="primary" onClick={() => { setErr(''); setOpen(true); }}>
            <Plus className="w-4 h-4" />
            Add Staff
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {staff.map((member) => {
          const isActiveCashier = settings.activeCashierId === member.id;
          return (
            <Card key={member.id} className="p-4 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-[18px] font-semibold text-[#111827]">{member.name}</h2>
                    <p className="text-[14px] text-[#64748B] capitalize">{member.role}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <Badge variant={member.isActive ? 'success' : 'neutral'}>
                      {member.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                    {isActiveCashier && <Badge variant="info">Billing Now</Badge>}
                  </div>
                </div>
                <div className="mt-3 text-[14px] text-[#475569] space-y-1">
                  <div>Phone: {member.phone}</div>
                  <div>Joined: {member.joinedAt}</div>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant={isActiveCashier ? 'secondary' : 'outline'}
                  disabled={!member.isActive || isActiveCashier}
                  onClick={() => {
                    updateSettings({ activeCashierId: member.id });
                    showToast({ title: `Active cashier set to ${member.name}`, type: 'success' });
                  }}
                >
                  <UserCheck className="w-4 h-4" />
                  {isActiveCashier ? 'Active Cashier' : 'Set Active'}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => toggleStaffActive(member.id)}
                  aria-label="Toggle active status"
                >
                  <Power className="w-4 h-4" />
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Add Staff Member" maxWidth="max-w-md">
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <Label htmlFor="st-name">Full Name *</Label>
            <Input id="st-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="st-role">Role</Label>
            <Select id="st-role" value={role} onChange={(e) => setRole(e.target.value as StaffRole)}>
              <option value="cashier">Cashier</option>
              <option value="manager">Manager</option>
              <option value="owner">Owner</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="st-phone">Phone *</Label>
            <Input id="st-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="st-pin">Demo PIN Code</Label>
            <Input id="st-pin" value={pinCode} onChange={(e) => setPinCode(e.target.value)} maxLength={6} />
          </div>
          {err && <p className="text-[14px] text-[#DC2626]">{err}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Add Member
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
