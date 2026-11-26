import { useState, type ReactNode } from 'react';
import { ChevronRight, LayoutGrid, Package, Receipt, Tag, Truck, Users, Warehouse } from 'lucide-react';
import { BrandsPanel } from '@/components/StocksPanel';
import { PurchasesPanel } from '@/components/PurchasesPanel';
import { EmployeesPanel } from '@/components/EmployeesPanel';
import { Modal } from '@/components/Modal';
import { ProductsPanel } from '@/components/ProductsPanel';
import { StockItemsPanel } from '@/components/StockItemsPanel';
import { SuppliersPanel } from '@/components/SuppliersPanel';
import type { Translations } from '@/i18n/translations';
import { useLanguage } from '@/i18n/useLanguage';
import type { AccessModule } from '@/lib/access';
import type { ActivityRecorder } from '@/lib/activity';

type QuickView = 'home' | 'suppliers' | 'products' | 'employees' | 'stocks' | 'brands' | 'purchases';

interface QuickAccessMenuProps {
  token: string | null;
  isOwner: boolean;
  canManageModule: (module: AccessModule) => boolean;
  onActivity: ActivityRecorder;
  onInviteRotated: (token: string) => void;
}

interface MenuCardProps {
  icon: ReactNode;
  title: string;
  text: string;
  onClick: () => void;
}

function MenuCard({ icon, title, text, onClick }: MenuCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full items-center gap-4 rounded-2xl border border-line/60 bg-surface/60 p-4 text-left transition-all duration-300 ease-out hover:-translate-y-0.5 hover:border-accent/50 hover:shadow-lg focus:outline-none focus-visible:ring-4 focus-visible:ring-accent/30"
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-accent/15 text-accent transition-transform duration-300 group-hover:scale-105">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-semibold text-ink">{title}</span>
        <span className="mt-1 block text-sm leading-relaxed text-muted">{text}</span>
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden="true" />
    </button>
  );
}

const VIEW_TITLE_KEYS = {
  home: 'quickAccessTitle',
  suppliers: 'suppliersTitle',
  products: 'productsTitle',
  employees: 'employeesTitle',
  stocks: 'stocksTitle',
  brands: 'brandsTitle',
  purchases: 'purchasesTitle',
} as const satisfies Record<QuickView, keyof Translations>;

export function QuickAccessMenu({ token, isOwner, canManageModule, onActivity, onInviteRotated }: QuickAccessMenuProps) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<QuickView>('home');

  const close = () => {
    setOpen(false);
    setView('home');
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={!token}
        aria-label={t.quickAccess}
        aria-haspopup="dialog"
        className="btn-icon border border-line/60 bg-surface/60 backdrop-blur-md transition-colors duration-500 hover:text-ink"
      >
        <LayoutGrid className="h-5 w-5" aria-hidden="true" />
      </button>

      {open && token && (
        <Modal title={t[VIEW_TITLE_KEYS[view]]} onClose={close}>
          {view === 'home' && (
            <div className="animate-fade-in grid gap-3">
              <MenuCard
                icon={<Package className="h-5 w-5" aria-hidden="true" />}
                title={t.productsCardTitle}
                text={t.productsCardText}
                onClick={() => setView('products')}
              />
              <MenuCard
                icon={<Truck className="h-5 w-5" aria-hidden="true" />}
                title={t.suppliersCardTitle}
                text={t.suppliersCardText}
                onClick={() => setView('suppliers')}
              />
              <MenuCard
                icon={<Warehouse className="h-5 w-5" aria-hidden="true" />}
                title={t.stockCardTitle}
                text={t.stockCardText}
                onClick={() => setView('stocks')}
              />
              <MenuCard
                icon={<Tag className="h-5 w-5" aria-hidden="true" />}
                title={t.brandCardTitle}
                text={t.brandCardText}
                onClick={() => setView('brands')}
              />
              <MenuCard
                icon={<Receipt className="h-5 w-5" aria-hidden="true" />}
                title={t.purchasesCardTitle}
                text={t.purchasesCardText}
                onClick={() => setView('purchases')}
              />
              {isOwner && (
                <MenuCard
                  icon={<Users className="h-5 w-5" aria-hidden="true" />}
                  title={t.employeesCardTitle}
                  text={t.employeesCardText}
                  onClick={() => setView('employees')}
                />
              )}
            </div>
          )}
          {view === 'suppliers' && (
            <SuppliersPanel token={token} canManage={canManageModule('suppliers')} onBack={() => setView('home')} onActivity={onActivity} />
          )}
          {view === 'products' && (
            <ProductsPanel token={token} canManage={canManageModule('products')} onBack={() => setView('home')} />
          )}
          {view === 'stocks' && (
            <StockItemsPanel token={token} canManage={canManageModule('stocks')} onBack={() => setView('home')} onActivity={onActivity} />
          )}
          {view === 'brands' && (
            <BrandsPanel token={token} canManage={canManageModule('brands')} onBack={() => setView('home')} onActivity={onActivity} />
          )}
          {view === 'purchases' && (
            <PurchasesPanel token={token} canManage={canManageModule('purchases')} onBack={() => setView('home')} />
          )}
          {view === 'employees' && isOwner && (
            <EmployeesPanel token={token} onBack={() => setView('home')} onInviteRotated={onInviteRotated} />
          )}
        </Modal>
      )}
    </>
  );
}
