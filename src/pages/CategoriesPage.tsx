import React, { useState } from 'react';
import { Plus, Edit2, Power } from 'lucide-react';
import type { Category } from '../types';
import { useAppStore } from '../store/useAppStore';
import { useToastStore } from '../store/useToastStore';
import { Badge, Button, Card, Input, Label, Modal, PageHeader } from '../components/ui';

export function CategoriesPage() {
  const categories = useAppStore((s) => s.categories);
  const products = useAppStore((s) => s.products);
  const addCategory = useAppStore((s) => s.addCategory);
  const updateCategory = useAppStore((s) => s.updateCategory);
  const toggleCategoryActive = useAppStore((s) => s.toggleCategoryActive);
  const showToast = useToastStore((s) => s.showToast);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [mlName, setMlName] = useState('');
  const [description, setDescription] = useState('');
  const [err, setErr] = useState('');

  const openAdd = () => {
    setEditing(null);
    setName('');
    setMlName('');
    setDescription('');
    setErr('');
    setOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setMlName(cat.malayalamName);
    setDescription(cat.description);
    setErr('');
    setOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErr('Category name is required.');
      return;
    }
    if (editing) {
      updateCategory(editing.id, {
        name: name.trim(),
        malayalamName: mlName.trim() || name.trim(),
        description: description.trim(),
      });
      showToast({ title: 'Category updated', type: 'success' });
    } else {
      addCategory({
        name: name.trim(),
        malayalamName: mlName.trim() || name.trim(),
        description: description.trim(),
        isActive: true,
        sortOrder: categories.length + 1,
      });
      showToast({ title: 'Category created', type: 'success' });
    }
    setOpen(false);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Categories"
        subtitle="Organise fruits, vegetables and essentials for quick POS filtering"
        actions={
          <Button variant="primary" onClick={openAdd}>
            <Plus className="w-4 h-4" />
            Add Category
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((cat) => {
          const count = products.filter((p) => p.categoryId === cat.id).length;
          return (
            <Card key={cat.id} className="p-4 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-[18px] font-semibold text-[#111827]">{cat.name}</h2>
                    <div className="text-[15px] text-[#64748B]">{cat.malayalamName}</div>
                  </div>
                  <Badge variant={cat.isActive ? 'success' : 'neutral'}>
                    {cat.isActive ? 'Active' : 'Hidden'}
                  </Badge>
                </div>
                <p className="text-[14px] text-[#475569] mt-2">
                  {cat.description || 'No description'}
                </p>
                <div className="text-[14px] font-medium text-[#15803D] mt-2 tabular-nums">
                  {count} product{count === 1 ? '' : 's'}
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => openEdit(cat)}>
                  <Edit2 className="w-4 h-4" />
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    toggleCategoryActive(cat.id);
                    showToast({ title: `${cat.name} updated`, type: 'info' });
                  }}
                >
                  <Power className="w-4 h-4" />
                  {cat.isActive ? 'Disable' : 'Enable'}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Edit Category' : 'Add Category'}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <Label htmlFor="cat-name">Category Name *</Label>
            <Input id="cat-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="cat-ml">Malayalam Name</Label>
            <Input id="cat-ml" value={mlName} onChange={(e) => setMlName(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="cat-desc">Description</Label>
            <Input id="cat-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          {err && <p className="text-[14px] text-[#DC2626]">{err}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
