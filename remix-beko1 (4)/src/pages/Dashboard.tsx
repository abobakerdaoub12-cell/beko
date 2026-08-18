import { useMemo, useState } from 'react';
import {
  Wallet, TrendingUp, DollarSign, AlertCircle, Package, FileText, Users, Ship,
  ArrowLeft, MapPin, Truck, Award, ShoppingCart, CheckCircle2, Coins, RotateCcw, Trash2, Database, Download, ShieldCheck
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { StatCard } from '@/components/ui/StatCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Form';
import { Modal } from '@/components/ui/Modal';
import { BackupRestoreModal } from '@/components/BackupRestoreModal';
import { formatAed, formatDate } from '@/lib/format';
import { cityLabel } from '@/lib/geo';
import { cleanPersonName } from '@/components/PrintInvoiceModal';
import type { PageKey } from '@/components/Layout';

export function Dashboard({ onNavigate }: { onNavigate: (p: PageKey) => void }) {
  const { role, currentUser, data, totalOutstanding, debtsByCity, clearSalesAndTransactions, clearAllSystemData } = useApp();
  const isAdmin = role === 'admin';
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [backupModalOpen, setBackupModalOpen] = useState(false);

  // For sales rep: show only their own invoices and stats
  const userInvoices = useMemo(
    () => (isAdmin ? data.invoices : data.invoices.filter((i) => i.createdBy === currentUser.id)),
    [data.invoices, currentUser.id, isAdmin]
  );

  const totalRevenue = userInvoices.reduce((s, i) => s + i.total, 0);
  const totalCollected = userInvoices.reduce((s, i) => s + i.paidAmount, 0);
  const totalCost = userInvoices.reduce((s, i) => s + i.totalCost, 0);
  const totalProfit = totalRevenue - totalCost;
  const profitMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;
  const myUnpaid = userInvoices.reduce((s, i) => s + (i.total - i.paidAmount), 0);

  // My active trip if any
  const myActiveTrip = useMemo(
    () => data.trips.find((t) => (t.createdBy === currentUser.id || t.driverName.toLowerCase().includes(currentUser.name.toLowerCase()) || t.createdByName === currentUser.name) && t.status === 'active') ||
          data.trips.find((t) => (t.createdBy === currentUser.id || t.driverName.toLowerCase().includes(currentUser.name.toLowerCase()) || t.createdByName === currentUser.name) && t.status === 'loading'),
    [data.trips, currentUser.id, currentUser.name]
  );

  const totalMyTripUnits = myActiveTrip?.items?.reduce((sum, item) => sum + Math.max(0, item.loadedQty - item.soldQty), 0) || 0;

  const lowStockItems = data.inventory.filter((i) => i.stock <= i.minStock);
  const inventoryValue = data.inventory.reduce((s, i) => s + i.stock * i.purchasePrice, 0);
  const totalStockUnits = data.inventory.reduce((s, i) => s + i.stock, 0);
  const inTransit = data.shipments.filter((s) => s.status === 'in_transit').length;

  const recentInvoices = userInvoices.slice(0, 5);
  const cityDebts = debtsByCity();

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Welcome banner */}
      <div className="rounded-2xl bg-gradient-to-l from-primary-700 via-primary-800 to-primary-900 text-white p-5 sm:p-6 shadow-md relative overflow-hidden">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-primary-200 text-xs font-semibold">
              {isAdmin ? 'نظام إدارة مبيعات وتوزيع قطع غيار السيارات' : 'بوابة المندوب الميداني'}
            </p>
            <h2 className="text-xl sm:text-2xl font-black mt-1">
              {isAdmin ? 'مرحباً بك في لوحة تحكم ' : `أهلاً بك، ${currentUser.name}`}
            </h2>
            <p className="text-primary-100 text-sm mt-1 max-w-md">
              {isAdmin
                ? 'نظرة شاملة على مبيعات الجملة، ديون العملاء، وحركة المخزون  .'
                : 'تابع مبيعاتك الشخصية، تحصيلاتك النقدية والبنكية، وبضاعة سيارتك الحالية.'}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            {isAdmin && (
              <button
                onClick={() => setBackupModalOpen(true)}
                className="px-3.5 py-2.5 rounded-xl bg-primary-600/90 hover:bg-primary-600 text-white font-bold text-xs border border-primary-400/40 transition-all flex items-center gap-1.5 shadow-sm"
                title="تصدير أو استعادة نسخة احتياطية من قاعدة البيانات"
              >
                <Database className="w-3.5 h-3.5" />
                نسخ احتياطي 
              </button>
            )}
            {isAdmin && (userInvoices.length > 0 || data.payments.length > 0) && (
              <button
                onClick={() => setResetModalOpen(true)}
                className="px-3.5 py-2.5 rounded-xl bg-error-600/80 hover:bg-error-600 text-white font-semibold text-xs border border-error-400/30 transition-all flex items-center gap-1.5 shadow-sm"
                title="تصفير أرقام المبيعات والفواتير والتحصيلات"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                تصفير المبيعات
              </button>
            )}
            <button
              onClick={() => onNavigate('invoices')}
              className="px-4 py-2.5 rounded-xl bg-white text-primary-800 hover:bg-primary-50 font-bold text-sm shadow-sm transition-all flex items-center gap-2"
            >
              <FileText className="w-4 h-4" />
              فاتورة جديدة
            </button>
            <button
              onClick={() => onNavigate('inventory')}
              className="px-4 py-2.5 rounded-xl bg-primary-600/60 hover:bg-primary-600 text-white font-semibold text-sm border border-primary-400/30 transition-all flex items-center gap-2"
            >
              <Package className="w-4 h-4" />
              المخزون
            </button>
          </div>
        </div>
      </div>

      {/* Top metric cards */}
      <div className={`grid grid-cols-2 ${isAdmin ? 'sm:grid-cols-3 lg:grid-cols-5' : 'lg:grid-cols-4'} gap-3 sm:gap-4`}>
        <StatCard
          label={isAdmin ? 'إجمالي مبيعات ' : 'إجمالي مبيعاتي'}
          value={formatAed(totalRevenue)}
          icon={<TrendingUp className="w-5 h-5" />}
          tone="primary"
          sub={`${userInvoices.length} فاتورة مسجلة`}
        />
        {isAdmin && (
          <StatCard
            label="رأس المال (تكلفة المبيعات)"
            value={formatAed(totalCost)}
            icon={<Coins className="w-5 h-5" />}
            tone="secondary"
            sub={`رأس مال المخزون: ${formatAed(inventoryValue)}`}
          />
        )}
        <StatCard
          label={isAdmin ? 'المبالغ المحصل' : 'المبالغ المحصلة بعهدتي'}
          value={formatAed(totalCollected)}
          icon={<DollarSign className="w-5 h-5" />}
          tone="success"
          sub={`نسبة التحصيل: ${totalRevenue > 0 ? Math.round((totalCollected / totalRevenue) * 100) : 0}%`}
        />
        <StatCard
          label={isAdmin ? 'إجمالي الديون ' : 'الآجل المتبقي على فواتيري'}
          value={isAdmin ? formatAed(totalOutstanding()) : formatAed(myUnpaid)}
          icon={<Wallet className="w-5 h-5" />}
          tone={isAdmin ? 'error' : 'warning'}
          sub={isAdmin ? `على ${data.shops.length} عميل ومحل` : 'مستحقات مؤجلة قيد التحصيل'}
        />
        {isAdmin ? (
          <StatCard
            label="صافي الأرباح المقدر"
            value={formatAed(totalProfit)}
            icon={<TrendingUp className="w-5 h-5" />}
            tone="accent"
            sub={`هامش ربح ${profitMargin.toFixed(1)}%`}
          />
        ) : (
          <StatCard
            label="حالة الجولة والسيارة"
            value={myActiveTrip ? `${totalMyTripUnits} قطعة` : 'لا توجد جولة'}
            icon={<Truck className="w-5 h-5" />}
            tone={myActiveTrip ? 'primary' : 'warning'}
            sub={myActiveTrip ? `سيارة: ${myActiveTrip.city}` : 'جاهز لبدء جولة جديدة'}
          />
        )}
      </div>

      {/* Second row stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-2xl ring-1 ring-secondary-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs text-secondary-400 font-medium">عدد أصناف المخزون</p>
            <p className="text-lg font-bold text-secondary-900 mt-0.5">{data.inventory.length} صنف</p>
            <p className="text-[11px] text-secondary-400">{totalStockUnits.toLocaleString('en-US')} قطعة متوفرة</p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-secondary-100 flex items-center justify-center text-secondary-600">
            <Package className="w-4 h-4" />
          </div>
        </div>

        {isAdmin ? (
          <div className="bg-white p-4 rounded-2xl ring-1 ring-secondary-100 shadow-md flex items-center justify-between">
            <div>
              <p className="text-xs text-secondary-400 font-medium">قيمة المخزون (شراء)</p>
              <p className="text-lg font-bold text-secondary-900 mt-0.5">{formatAed(inventoryValue)}</p>
              <p className="text-[11px] text-secondary-400">بسعر التكلفة</p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-primary-50 flex items-center justify-center text-primary-600">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
        ) : (
          <div className="bg-white p-4 rounded-2xl ring-1 ring-secondary-100 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs text-secondary-400 font-medium">قطع بضاعتي المباعة</p>
              <p className="text-lg font-bold text-secondary-900 mt-0.5">
                {userInvoices.reduce((sum, inv) => sum + inv.lines.reduce((a, l) => a + l.qty, 0), 0)} قطعة
              </p>
              <p className="text-[11px] text-secondary-400">إجمالي قطع فواتيري</p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-success-50 flex items-center justify-center text-success-600">
              <ShoppingCart className="w-4 h-4" />
            </div>
          </div>
        )}

        <div className="bg-white p-4 rounded-2xl ring-1 ring-secondary-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs text-secondary-400 font-medium">تنبيهات نقص المخزون</p>
            <p className={`text-lg font-bold mt-0.5 ${lowStockItems.length > 0 ? 'text-warning-600' : 'text-success-600'}`}>
              {lowStockItems.length} صنف
            </p>
            <p className="text-[11px] text-secondary-400">وصلت للحد الأدنى</p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-warning-50 flex items-center justify-center text-warning-600">
            <AlertCircle className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl ring-1 ring-secondary-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs text-secondary-400 font-medium">دليل العملاء والمحلات</p>
            <p className="text-lg font-bold text-secondary-900 mt-0.5">{data.shops.length} محل</p>
            <p className="text-[11px] text-secondary-400">في مدن ومناطق مختلفة</p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-success-50 flex items-center justify-center text-success-600">
            <Users className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Grid: Recent invoices & City debts (or Trip Summary for sales rep) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Recent invoices */}
        <div className="lg:col-span-2 bg-white rounded-2xl ring-1 ring-secondary-100 shadow-sm p-4 sm:p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-secondary-900">
                {isAdmin ? 'آخر الفواتير الصادرة' : 'آخر فواتيري الشخصية'}
              </h3>
              <p className="text-xs text-secondary-400">
                {isAdmin ? 'أحدث عمليات البيع وتفاصيل السداد لجميع المناديب' : 'أحدث فواتير البيع المسجلة باسمك'}
              </p>
            </div>
            <button
              onClick={() => onNavigate('invoices')}
              className="text-xs font-semibold text-primary-600 hover:text-primary-700 flex items-center gap-1"
            >
              عرض الكل
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentInvoices.length === 0 ? (
            <div className="py-8 text-center text-sm text-secondary-400">لا توجد فواتير مسجلة بعد</div>
          ) : (
            <div className="divide-y divide-secondary-100">
              {recentInvoices.map((inv) => {
                const remaining = inv.total - inv.paidAmount;
                const statusTone = inv.status === 'paid' ? 'success' : inv.status === 'partial' ? 'warning' : 'error';
                const statusLabel = inv.status === 'paid' ? 'مدفوعة' : inv.status === 'partial' ? 'دفعة جزئية' : 'غير مدفوعة';

                return (
                  <div key={inv.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-secondary-900 truncate">{inv.shopName}</span>
                        <Badge tone={statusTone}>{statusLabel}</Badge>
                      </div>
                      <p className="text-xs text-secondary-400 mt-0.5">
                        رقم {inv.number} • {formatDate(inv.date)} {isAdmin && `• بواسطة ${cleanPersonName(inv.createdByName) || 'أبوبكر دعوب'}`}
                      </p>
                    </div>
                    <div className="text-left shrink-0">
                      <p className="font-bold text-secondary-900 tabular-nums">{formatAed(inv.total)}</p>
                      {remaining > 0 && (
                        <p className="text-xs text-error-600 font-medium tabular-nums">متبقي: {formatAed(remaining)}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Debts by city (Admin only) or Active Trip breakdown (Sales rep) */}
        {isAdmin ? (
          <div className="bg-white rounded-2xl ring-1 ring-secondary-100 shadow-sm p-4 sm:p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-secondary-900">توزيع الديون بالمدن</h3>
                <p className="text-xs text-secondary-400">أعلى المدن في مبالغ الذمم</p>
              </div>
              <button
                onClick={() => onNavigate('shops')}
                className="text-xs font-semibold text-primary-600 hover:text-primary-700 flex items-center gap-1"
              >
                العملاء
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
            </div>

            {cityDebts.length === 0 ? (
              <div className="py-8 text-center text-sm text-secondary-400">لا توجد ديون مستحقة</div>
            ) : (
              <div className="space-y-3">
                {cityDebts.slice(0, 6).map((c) => {
                  const totalD = totalOutstanding() || 1;
                  const pct = Math.min(100, Math.round((c.debt / totalD) * 100));

                  return (
                    <div key={c.city} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-secondary-800 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-secondary-400" />
                          {cityLabel(c.city)}
                          <span className="text-[10px] text-secondary-400">({c.shopCount} محل)</span>
                        </span>
                        <span className="font-bold text-secondary-900 tabular-nums">{formatAed(c.debt)}</span>
                      </div>
                      <div className="h-1.5 w-full bg-secondary-100 rounded-full overflow-hidden">
                        <div className="h-full bg-primary-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-2xl ring-1 ring-secondary-100 shadow-sm p-4 sm:p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-secondary-900">بضاعة سيارة التوزيع</h3>
                <p className="text-xs text-secondary-400">
                  {myActiveTrip ? `جولة: ${myActiveTrip.city}` : 'لا توجد جولة محملة حالياً'}
                </p>
              </div>
              <button
                onClick={() => onNavigate('trips')}
                className="text-xs font-semibold text-primary-600 hover:text-primary-700 flex items-center gap-1"
              >
                الجولات
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
            </div>

            {myActiveTrip && myActiveTrip.items.length > 0 ? (
              <div className="space-y-2.5 max-h-64 overflow-y-auto scrollbar-thin">
                {myActiveTrip.items.slice(0, 5).map((item) => (
                  <div key={item.itemId} className="p-2.5 rounded-xl bg-secondary-50 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-secondary-900 truncate">{item.description}</p>
                      <p className="text-[10px] font-mono text-secondary-400">{item.oem}</p>
                    </div>
                    <span className="px-2 py-1 rounded-lg bg-primary-100 text-primary-800 font-bold tabular-nums">
                      {Math.max(0, item.loadedQty - item.soldQty)} متبقي
                    </span>
                  </div>
                ))}
                {myActiveTrip.items.length > 5 && (
                  <p className="text-[11px] text-center text-secondary-400 pt-1">
                    و {myActiveTrip.items.length - 5} صنف آخر بالسيارة
                  </p>
                )}
              </div>
            ) : (
              <div className="py-8 text-center space-y-2">
                <Truck className="w-8 h-8 text-secondary-300 mx-auto" />
                <p className="text-xs text-secondary-500">لا توجد بضاعة محملة بالسيارة حالياً</p>
                <button
                  onClick={() => onNavigate('trips')}
                  className="text-xs font-bold text-primary-600 hover:underline"
                >
                  فتح قسم الجولات الميدانية
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Admin Quick Backup & Data Safety Card */}
      {isAdmin && (
        <div className="bg-gradient-to-r from-primary-50 to-secondary-50 border border-primary-100/80 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-secondary-900 text-sm flex items-center gap-1.5">
                حماية البيانات والنسخ الاحتياطي الدوري (JSON)
                <ShieldCheck className="w-4 h-4 text-success-600" />
              </h4>
              <p className="text-xs text-secondary-500 mt-0.5 leading-relaxed">
                قم بتنزيل ملف نسخة احتياطية محلية بصيغة JSON بضغطة زر لضمان عدم ضياع فواتيرك وحساباتك وإمكانية استعادتها بأمان في أي وقت.
              </p>
            </div>
          </div>
          <button
            onClick={() => setBackupModalOpen(true)}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-white hover:bg-primary-50 text-primary-700 font-bold text-xs border border-primary-200 shadow-xs transition-all flex items-center justify-center gap-2 shrink-0"
          >
            <Download className="w-4 h-4 text-primary-600" />
            إدارة وتصدير النسخ الاحتياطية
          </button>
        </div>
      )}

      {/* Backup & Restore Database Modal */}
      {isAdmin && (
        <BackupRestoreModal
          open={backupModalOpen}
          onClose={() => setBackupModalOpen(false)}
        />
      )}

      {/* Reset Confirmation Modal */}
      {resetModalOpen && (
        <Modal
          open={resetModalOpen}
          onClose={() => !isResetting && setResetModalOpen(false)}
          title="تصفير وتفريغ بيانات المبيعات التجريبية"
          footer={
            <div className="flex items-center justify-end gap-2">
              <Button variant="secondary" disabled={isResetting} onClick={() => setResetModalOpen(false)}>إلغاء</Button>
              <Button
                variant="danger"
                disabled={isResetting}
                onClick={async () => {
                  setIsResetting(true);
                  try {
                    await clearSalesAndTransactions();
                    setResetModalOpen(false);
                  } finally {
                    setIsResetting(false);
                  }
                }}
              >
                {isResetting ? 'جاري التصفير...' : 'نعم، تصفير كافة المبيعات والفواتير'}
              </Button>
            </div>
          }
        >
          <div className="space-y-3">
            <p className="text-sm text-secondary-800 font-semibold">
              هل أنت متأكد من رغبتك في تصفير كافة سجلات المبيعات، الفواتير، وسندات التحصيل التجريبية؟
            </p>
            <div className="p-3 rounded-xl bg-error-50 border border-error-100 text-xs text-error-700 space-y-1">
              <p className="font-bold">• ستصبح إجمالي المبيعات = 0 د.ل</p>
              <p className="font-bold">• ستصبح المبالغ المحصلة = 0 د.ل</p>
              <p className="font-bold">• سيتم تصفير كافة الفواتير والديون لتتمكن من بدء العمل الفعلي.</p>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

