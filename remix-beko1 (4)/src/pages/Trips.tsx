import { useState } from 'react';
import { Truck, Plus, Search, X, Trash2, Package, Pencil, MapPin, Calendar, Boxes, Info } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { Badge } from '@/components/ui/Badge';
import { Button, Input, EmptyState } from '@/components/ui/Form';
import { Modal } from '@/components/ui/Modal';
import { formatAed, formatDate, todayISO } from '@/lib/format';
import type { Trip, TripItem } from '@/types';

export function Trips() {
  const { role, currentUser, data, createTrip, deleteTrip } = useApp();
  const isAdmin = role === 'admin';
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [viewTripId, setViewTripId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const baseTrips = isAdmin
    ? data.trips
    : data.trips.filter(
        (t) =>
          t.createdBy === currentUser.id ||
          t.driverName.toLowerCase().includes(currentUser.name.toLowerCase()) ||
          t.createdByName === currentUser.name
      );

  const filtered = baseTrips.filter((t) => {
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      t.driverName.toLowerCase().includes(q) ||
      t.city.toLowerCase().includes(q) ||
      t.area.toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    return matchesQuery && matchesStatus;
  });

  const statusTone: Record<Trip['status'], 'primary' | 'success' | 'warning' | 'error'> = {
    loading: 'warning',
    active: 'primary',
    completed: 'success',
    cancelled: 'error',
  };
  const statusLabel: Record<Trip['status'], string> = {
    loading: 'قيد التحميل',
    active: 'جارية',
    completed: 'مكتملة',
    cancelled: 'ملغاة',
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="rounded-2xl bg-white ring-1 ring-secondary-100 shadow-sm p-4 space-y-3">
        <div className="relative">
          <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث بالسائق، المدينة..."
            className="w-full rounded-xl border-0 bg-secondary-50 pr-11 pl-4 py-3 text-secondary-900 placeholder:text-secondary-400 ring-1 ring-inset ring-secondary-200 focus:ring-2 focus:ring-primary-500 focus:bg-white transition-all outline-none"
          />
          {query && (
            <button onClick={() => setQuery('')} className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary-400 hover:text-secondary-600">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="flex gap-2 flex-wrap">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl bg-secondary-50 px-3 py-2 text-sm text-secondary-700 ring-1 ring-inset ring-secondary-200 focus:ring-2 focus:ring-primary-500 outline-none"
          >
            <option value="all">كل الحالات</option>
            <option value="loading">قيد التحميل</option>
            <option value="active">جارية</option>
            <option value="completed">مكتملة</option>
            <option value="cancelled">ملغاة</option>
          </select>
          {isAdmin && (
            <Button icon={<Plus className="w-4 h-4" />} onClick={() => setCreateOpen(true)} className="mr-auto" size="sm">
              جولة جديدة
            </Button>
          )}
        </div>
      </div>

      <p className="text-sm text-secondary-500 px-1">
        {filtered.length} جولة {query && `لـ "${query}"`}
      </p>

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white ring-1 ring-secondary-100">
          <EmptyState
            icon={<Truck className="w-8 h-8" />}
            title="لا توجد جولات"
            description={isAdmin ? 'أنشئ جولة جديدة لبدء التحميل' : 'لا توجد جولات حالياً'}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((trip) => {
            const totalItems = trip.items.length;
            const totalLoaded = trip.items.reduce((s, i) => s + i.loadedQty, 0);
            const totalSold = trip.items.reduce((s, i) => s + i.soldQty, 0);
            return (
              <div
                key={trip.id}
                className="rounded-2xl bg-white ring-1 ring-secondary-100 shadow-sm p-4 hover:shadow-md transition-all cursor-pointer"
                onClick={() => setViewTripId(trip.id)}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-secondary-900 text-sm leading-tight truncate">{trip.driverName}</h3>
                  </div>
                  <Badge tone={statusTone[trip.status]}>{statusLabel[trip.status]}</Badge>
                </div>

                <div className="flex items-center gap-2 text-xs text-secondary-500 mb-3">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {trip.city}{trip.area ? ` - ${trip.area}` : ''}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-xs text-secondary-500 mb-3">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {formatDate(trip.departureAt)}
                  </span>
                  <span className="text-secondary-300">|</span>
                  <span className="inline-flex items-center gap-1">
                    <Boxes className="w-3.5 h-3.5" />
                    {totalItems} قطعة ({totalLoaded} وحدة)
                  </span>
                </div>

                <div className="flex items-end justify-between pt-3 border-t border-secondary-50">
                  <div>
                    <p className="text-[10px] text-secondary-400">إجمالي المبيعات</p>
                    <p className="text-base font-bold text-success-600 tabular-nums">{formatAed(trip.totalSales)}</p>
                  </div>
                  <div className="text-left">
                    <p className="text-[10px] text-secondary-400">مباع</p>
                    <p className="text-sm font-semibold text-secondary-700 tabular-nums">{totalSold} وحدة</p>
                  </div>
                </div>

                {isAdmin && (
                  <div className="flex gap-2 mt-3">
                    <Button variant="secondary" size="sm" fullWidth onClick={(e) => { e.stopPropagation(); setViewTripId(trip.id); }}>
                      التفاصيل
                    </Button>
                    <Button variant="ghost" size="sm" className="text-error-600 hover:bg-error-50" onClick={(e) => { e.stopPropagation(); setDeleteId(trip.id); }}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {createOpen && (
        <CreateTripModal
          onClose={() => setCreateOpen(false)}
          onCreate={async (payload) => {
            await createTrip(payload);
            setCreateOpen(false);
          }}
        />
      )}

      {viewTripId && (() => {
        const liveTrip = data.trips.find((t) => t.id === viewTripId);
        if (!liveTrip) return null;
        return (
          <TripDetailModal
            trip={liveTrip}
            onClose={() => setViewTripId(null)}
            onDelete={(id) => { setViewTripId(null); setDeleteId(id); }}
            isAdmin={isAdmin}
          />
        );
      })()}

      {deleteId && (
        <Modal
          open
          onClose={() => setDeleteId(null)}
          title="تأكيد حذف الجولة"
          size="sm"
          footer={
            <div className="flex gap-2">
              <Button variant="secondary" fullWidth onClick={() => setDeleteId(null)}>إلغاء</Button>
              <Button variant="danger" fullWidth onClick={() => { deleteTrip(deleteId); setDeleteId(null); }}>
                حذف
              </Button>
            </div>
          }
        >
          <p className="text-sm text-secondary-600">هل أنت متأكد من حذف هذه الجولة؟ سيتم إرجاع القطع المحملة إلى المخزون.</p>
        </Modal>
      )}
    </div>
  );
}

function CreateTripModal({ onClose, onCreate }: {
  onClose: () => void;
  onCreate: (payload: {
    driverName: string;
    vehicle: string;
    departureAt: string;
    status: Trip['status'];
    city: string;
    area: string;
    notes: string;
    createdBy: string;
    createdByName: string;
  }) => Promise<void>;
}) {
  const { currentUser } = useApp();
  const [form, setForm] = useState({
    driverName: currentUser.name,
    departureAt: todayISO(),
    city: '',
    area: '',
    notes: '',
  });
  const [saving, setSaving] = useState(false);

  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const valid = form.driverName && form.departureAt;

  const handleCreate = async () => {
    setSaving(true);
    try {
      await onCreate({
        driverName: form.driverName,
        vehicle: '',
        departureAt: form.departureAt,
        status: 'loading',
        city: form.city,
        area: form.area,
        notes: form.notes,
        createdBy: currentUser.id,
        createdByName: currentUser.name,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="جولة جديدة"
      size="lg"
      footer={
        <div className="flex gap-2">
          <Button variant="secondary" fullWidth onClick={onClose}>إلغاء</Button>
          <Button fullWidth disabled={!valid || saving} onClick={handleCreate}>إنشاء</Button>
        </div>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input label="اسم السائق" value={form.driverName} onChange={(e) => set('driverName', e.target.value)} placeholder="اسم السائق" />
        <Input label="تاريخ المغادرة" type="date" value={form.departureAt} onChange={(e) => set('departureAt', e.target.value)} />
        <Input label="المدينة" value={form.city} onChange={(e) => set('city', e.target.value)} placeholder="طرابلس" />
        <Input label="المنطقة" value={form.area} onChange={(e) => set('area', e.target.value)} placeholder="حي الأندلس" />
        <Input label="ملاحظات" value={form.notes} onChange={(e) => set('notes', e.target.value)} placeholder="ملاحظات الجولة" />
      </div>
    </Modal>
  );
}

function TripDetailModal({ trip, onClose, onDelete, isAdmin }: {
  trip: Trip;
  onClose: () => void;
  onDelete: (id: string) => void;
  isAdmin: boolean;
}) {
  const { data, addTripItem, updateTripItem, deleteTripItem, updateTrip } = useApp();
  const [showAddItem, setShowAddItem] = useState(false);
  const [editLoadItem, setEditLoadItem] = useState<TripItem | null>(null);
  const [deleteItemId, setDeleteItemId] = useState<string | null>(null);

  const statusOptions: { value: Trip['status']; label: string }[] = [
    { value: 'loading', label: 'قيد التحميل' },
    { value: 'active', label: 'جارية' },
    { value: 'completed', label: 'مكتملة' },
    { value: 'cancelled', label: 'ملغاة' },
  ];

  const isOpen = trip.status === 'loading' || trip.status === 'active';
  const totalLoaded = trip.items.reduce((s, i) => s + i.loadedQty, 0);
  const totalSold = trip.items.reduce((s, i) => s + i.soldQty, 0);
  const totalRemaining = trip.items.reduce((s, i) => s + (i.loadedQty - i.soldQty - i.returnedQty), 0);

  return (
    <Modal
      open
      onClose={onClose}
      title={`جولة: ${trip.driverName}`}
      size="xl"
      footer={
        <div className="flex items-center justify-between gap-2">
          <div className="text-sm text-secondary-500">
            <span className="font-semibold text-success-600">{formatAed(trip.totalSales)}</span> إجمالي المبيعات بالفواتير
          </div>
          {isOpen && (
            <Button size="sm" icon={<Plus className="w-4 h-4" />} onClick={() => setShowAddItem(true)}>
              إضافة قطعة للسيارة
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        {/* Trip info */}
        <div className="rounded-xl bg-secondary-50 p-3 space-y-2">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
            <div>
              <p className="text-xs text-secondary-400">المغادرة</p>
              <p className="font-semibold text-secondary-800">{formatDate(trip.departureAt)}</p>
            </div>
            <div>
              <p className="text-xs text-secondary-400">المدينة / المنطقة</p>
              <p className="font-semibold text-secondary-800">{trip.city}{trip.area ? ` - ${trip.area}` : ''}</p>
            </div>
            <div>
              <p className="text-xs text-secondary-400">الحالة</p>
              {isAdmin ? (
                <select
                  value={trip.status}
                  onChange={(e) => updateTrip(trip.id, { status: e.target.value as Trip['status'] })}
                  className="rounded-lg bg-white px-2 py-1 text-sm ring-1 ring-secondary-200 outline-none focus:ring-primary-500"
                >
                  {statusOptions.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              ) : (
                <Badge tone={trip.status === 'active' ? 'primary' : trip.status === 'completed' ? 'success' : trip.status === 'cancelled' ? 'error' : 'warning'}>
                  {statusOptions.find((o) => o.value === trip.status)?.label}
                </Badge>
              )}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3 pt-2 border-t border-secondary-200">
            <div className="text-center">
              <p className="text-xs text-secondary-400">إجمالي المحمل بالسيارة</p>
              <p className="text-lg font-bold text-secondary-800 tabular-nums">{totalLoaded}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-secondary-400">المباع (بالفواتير)</p>
              <p className="text-lg font-bold text-success-600 tabular-nums">{totalSold}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-secondary-400">المتبقي بالسيارة</p>
              <p className="text-lg font-bold text-primary-600 tabular-nums">{totalRemaining}</p>
            </div>
          </div>
          {trip.notes && (
            <div className="pt-2 border-t border-secondary-200">
              <p className="text-xs text-secondary-400 mb-1">ملاحظات</p>
              <p className="text-sm text-secondary-700">{trip.notes}</p>
            </div>
          )}
        </div>

        {/* Tip */}
        <div className="flex items-center gap-2 p-2.5 rounded-xl bg-primary-50 text-primary-800 text-xs">
          <Info className="w-4 h-4 shrink-0 text-primary-600" />
          <span>البيع يتم عبر إنشاء فاتورة للمحل من قسم الفواتير مع تحديد سيارة الجولة لتنقص الكميات تلقائياً.</span>
        </div>

        {/* Items */}
        {trip.items.length > 0 ? (
          <div className="rounded-xl ring-1 ring-secondary-100 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-secondary-50 text-xs text-secondary-500">
                <tr>
                  <th className="text-right px-3 py-2.5">القطعة</th>
                  <th className="text-center px-2 py-2.5">المحمل بالسيارة</th>
                  <th className="text-center px-2 py-2.5">المباع بالفواتير</th>
                  <th className="text-center px-2 py-2.5">المتبقي بالسيارة</th>
                  <th className="text-center px-2 py-2.5">السعر</th>
                  {isOpen && <th className="text-center px-2 py-2.5 w-24">إجراءات</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-secondary-50">
                {trip.items.map((item) => {
                  const remaining = item.loadedQty - item.soldQty - item.returnedQty;
                  return (
                    <tr key={item.id} className="hover:bg-secondary-50/50 transition-colors">
                      <td className="px-3 py-2.5">
                        <p className="font-medium text-secondary-800 text-xs truncate max-w-[170px]">{item.description}</p>
                        <p className="text-[10px] font-mono text-secondary-400">{item.oem}</p>
                      </td>
                      <td className="text-center tabular-nums font-semibold text-secondary-800">{item.loadedQty}</td>
                      <td className="text-center tabular-nums text-success-600 font-semibold">{item.soldQty}</td>
                      <td className="text-center tabular-nums font-bold text-primary-700">{remaining}</td>
                      <td className="text-center tabular-nums">{formatAed(item.unitPrice)}</td>
                      {isOpen && (
                        <td className="px-2 py-2.5 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => setEditLoadItem(item)}
                              className="p-1.5 rounded-lg text-secondary-600 hover:bg-secondary-100 hover:text-primary-600 transition-colors"
                              title="تعديل الكمية المحملة أو السعر"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setDeleteItemId(item.id)}
                              className="p-1.5 rounded-lg text-error-500 hover:bg-error-50 hover:text-error-700 transition-colors"
                              title="حذف القطعة من الجولة"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rounded-xl bg-secondary-50 p-6 text-center text-secondary-400 text-sm flex flex-col items-center gap-2">
            <Package className="w-8 h-8" />
            لا توجد قطع محملة في هذه الجولة
          </div>
        )}

        {isAdmin && (
          <Button variant="danger" size="sm" icon={<Trash2 className="w-3.5 h-3.5" />} onClick={() => onDelete(trip.id)}>
            حذف الجولة بالكامل
          </Button>
        )}
      </div>

      {showAddItem && (
        <AddItemModal
          inventory={data.inventory}
          onClose={() => setShowAddItem(false)}
          onAdd={async (itemId, qty, unitPrice) => {
            await addTripItem(trip.id, itemId, qty, unitPrice);
            setShowAddItem(false);
          }}
        />
      )}

      {editLoadItem && (
        <EditLoadModal
          item={editLoadItem}
          inventoryStock={data.inventory.find((i) => i.id === editLoadItem.itemId)?.stock ?? 0}
          onClose={() => setEditLoadItem(null)}
          onSave={async (qty, unitPrice) => {
            const diff = qty - editLoadItem.loadedQty;
            if (diff !== 0) {
              const inv = data.inventory.find((i) => i.id === editLoadItem.itemId);
              if (inv && diff > 0 && inv.stock < diff) {
                alert(`الكمية المطلوبة (${diff}) أكبر من المخزون المتوفر في المخزن (${inv.stock})`);
                return;
              }
            }
            await updateTripItem(editLoadItem.id, { loadedQty: qty, unitPrice });
            setEditLoadItem(null);
          }}
        />
      )}

      {deleteItemId && (
        <Modal
          open
          onClose={() => setDeleteItemId(null)}
          title="حذف القطعة من الجولة"
          size="sm"
          footer={
            <div className="flex gap-2">
              <Button variant="secondary" fullWidth onClick={() => setDeleteItemId(null)}>إلغاء</Button>
              <Button variant="danger" fullWidth onClick={() => { deleteTripItem(deleteItemId); setDeleteItemId(null); }}>
                تأكيد الحذف
              </Button>
            </div>
          }
        >
          <p className="text-sm text-secondary-600">
            سيتم إزالة القطعة من الجولة وإرجاع الكمية غير المباعة إلى رصيد المخزن الرئيسي تلقائياً.
          </p>
        </Modal>
      )}
    </Modal>
  );
}

function AddItemModal({ inventory, onClose, onAdd }: {
  inventory: { id: string; oem: string; description: string; stock: number; sellPrice: number; purchasePrice: number }[];
  onClose: () => void;
  onAdd: (itemId: string, qty: number, unitPrice?: number) => Promise<void>;
}) {
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [qty, setQty] = useState(1);
  const [unitPrice, setUnitPrice] = useState(0);
  const [adding, setAdding] = useState(false);

  const filtered = inventory.filter((i) => {
    const q = query.trim().toLowerCase();
    return !q || i.oem.toLowerCase().includes(q) || i.description.toLowerCase().includes(q);
  });

  const selected = inventory.find((i) => i.id === selectedId);

  const handleAdd = async () => {
    if (!selectedId || qty < 1) return;
    setAdding(true);
    try {
      await onAdd(selectedId, qty, unitPrice || undefined);
    } finally {
      setAdding(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="إضافة قطعة للجولة (تحميل في السيارة)"
      size="lg"
      footer={
        <div className="flex gap-2">
          <Button variant="secondary" fullWidth onClick={onClose}>إلغاء</Button>
          <Button fullWidth disabled={!selectedId || qty < 1 || (selected ? qty > selected.stock : false) || adding} onClick={handleAdd}>
            تحميل في السيارة
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        <div className="relative">
          <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث برقم القطعة (OEM) أو الوصف في المخزن..."
            className="w-full rounded-xl border-0 bg-secondary-50 pr-11 pl-4 py-3 text-secondary-900 placeholder:text-secondary-400 ring-1 ring-inset ring-secondary-200 focus:ring-2 focus:ring-primary-500 focus:bg-white transition-all outline-none"
          />
        </div>

        <div className="max-h-64 overflow-y-auto scrollbar-thin rounded-xl ring-1 ring-secondary-100 divide-y divide-secondary-50">
          {filtered.length === 0 ? (
            <p className="p-4 text-center text-sm text-secondary-400">لا توجد نتائج</p>
          ) : (
            filtered.map((item) => (
              <button
                key={item.id}
                onClick={() => { setSelectedId(item.id); setUnitPrice(item.sellPrice); }}
                className={`w-full px-3 py-2.5 flex items-center gap-3 text-right transition-colors ${selectedId === item.id ? 'bg-primary-50' : 'hover:bg-secondary-50'}`}
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-secondary-800 truncate">{item.description}</p>
                  <p className="text-xs font-mono text-secondary-400">{item.oem} • متوفر بالمخزن: {item.stock}</p>
                </div>
                <span className="text-sm font-semibold text-primary-600 tabular-nums">{formatAed(item.sellPrice)}</span>
              </button>
            ))
          )}
        </div>

        {selected && (
          <div className="grid grid-cols-2 gap-3 pt-2">
            <Input
              label={`الكمية المراد تحميلها (المتاح بالمخزن: ${selected.stock})`}
              type="number"
              min={1}
              max={selected.stock}
              value={qty}
              onChange={(e) => setQty(Math.min(Number(e.target.value), selected.stock) || 1)}
            />
            <Input
              label="سعر الوحدة (د.ل)"
              type="number"
              min={0}
              step="0.5"
              value={unitPrice}
              onChange={(e) => setUnitPrice(Number(e.target.value) || 0)}
            />
          </div>
        )}
      </div>
    </Modal>
  );
}

function EditLoadModal({ item, inventoryStock, onClose, onSave }: {
  item: TripItem;
  inventoryStock: number;
  onClose: () => void;
  onSave: (qty: number, unitPrice: number) => Promise<void>;
}) {
  const [qty, setQty] = useState(item.loadedQty);
  const [unitPrice, setUnitPrice] = useState(item.unitPrice);
  const [saving, setSaving] = useState(false);

  const minAllowed = item.soldQty + item.returnedQty;
  const maxAddition = inventoryStock;
  const maxAllowed = item.loadedQty + maxAddition;

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(qty, unitPrice);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="تعديل الكمية المحملة في السيارة"
      size="sm"
      footer={
        <div className="flex gap-2">
          <Button variant="secondary" fullWidth onClick={onClose}>إلغاء</Button>
          <Button fullWidth disabled={saving || qty < minAllowed} onClick={handleSave}>
            حفظ التعديلات
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        <div>
          <p className="text-sm font-semibold text-secondary-800">{item.description}</p>
          <p className="text-xs font-mono text-secondary-400">{item.oem}</p>
        </div>
        <div className="rounded-xl bg-secondary-50 p-3 space-y-1.5 text-xs">
          <div className="flex justify-between">
            <span className="text-secondary-500">تم بيعه مسبقاً بالفواتير</span>
            <span className="font-semibold tabular-nums text-success-600">{item.soldQty}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-secondary-500">متاح إضافته من المخزن الرئيسي</span>
            <span className="font-semibold tabular-nums text-primary-600">+{maxAddition}</span>
          </div>
        </div>
        <Input
          label="إجمالي الكمية المحملة بالسيارة"
          type="number"
          min={minAllowed}
          max={maxAllowed}
          value={qty}
          onChange={(e) => setQty(Number(e.target.value) || 0)}
        />
        <Input
          label="سعر بيع الوحدة (د.ل)"
          type="number"
          min={0}
          step="0.5"
          value={unitPrice}
          onChange={(e) => setUnitPrice(Number(e.target.value) || 0)}
        />
      </div>
    </Modal>
  );
}
