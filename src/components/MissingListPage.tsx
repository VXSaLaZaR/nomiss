import { useState } from 'react';
import { AlertCircle, Loader2, RadioTower, X } from 'lucide-react';
import { AddItemForm } from '@/components/AddItemForm';
import { MissingList } from '@/components/MissingList';
import { PlaceOrderButton } from '@/components/PlaceOrderButton';
import { ProductPicker } from '@/components/ProductPicker';
import { ShareListModal } from '@/components/ShareListModal';
import type { SharedItems } from '@/hooks/useSharedItems';
import { useLanguage } from '@/i18n/useLanguage';
import type { ActivityRecorder } from '@/lib/activity';

interface MissingListPageProps {
  token: string;
  shared: SharedItems;
  onActivity: ActivityRecorder;
  canManage: boolean;
}

export function MissingListPage({ token, shared, onActivity, canManage }: MissingListPageProps) {
  const { t } = useLanguage();
  const [shareOpen, setShareOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const {
    items,
    loading,
    loadError,
    actionError,
    busyIds,
    leavingIds,
    addItem,
    changeQuantity,
    removeItem,
    dismissActionError,
    submitOrder,
  } = shared;

  if (loadError === 'invite') {
    return (
      <div role="alert" className="glass-card animate-fade-in-up px-6 py-10 text-center text-sm leading-relaxed text-danger">
        {t.inviteInvalid}
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <div className="shrink-0 space-y-2">
      {canManage && (
        <AddItemForm title={t.addTitle} subtitle={t.addSubtitle} onAdd={addItem} />
      )}

      <div className="flex items-center gap-2 px-1 text-xs text-muted">
        <span className="relative flex h-2 w-2" aria-hidden="true">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
        </span>
        <RadioTower className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{t.liveNote}</span>
      </div>

      {actionError && (
        <div role="alert" className="animate-fade-in-up flex items-start gap-3 rounded-2xl border border-danger/30 bg-danger-bg/70 px-4 py-3 text-sm text-danger">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p className="flex-1 leading-relaxed">{actionError === 'delete' ? t.deleteError : t.saveError}</p>
          <button
            type="button"
            onClick={dismissActionError}
            aria-label={t.dismiss}
            className="rounded-lg p-0.5 transition-colors duration-500 hover:bg-ink/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
      </div>

      {loading ? (
        <div className="glass-card flex items-center justify-center gap-3 px-6 py-12 text-sm text-muted">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          {t.loading}
        </div>
      ) : loadError === 'load' && items.length === 0 ? (
        <div role="alert" className="glass-card animate-fade-in-up flex flex-col items-center gap-4 px-6 py-10 text-center">
          <p className="text-sm text-danger">{t.loadError}</p>
        </div>
      ) : (
        <div className="mt-2 flex min-h-0 flex-1 flex-col overflow-hidden">
          <MissingList
            token={token}
            items={items}
            busyIds={busyIds}
            leavingIds={leavingIds}
            onQuantityChange={changeQuantity}
            onDelete={removeItem}
            onShare={() => setShareOpen(true)}
            onPickFromCatalog={() => setPickerOpen(true)}
            canManage={canManage}
          />
          {canManage && (
            <div className="shrink-0 pt-2">
              <PlaceOrderButton count={items.length} onPlaceOrder={submitOrder} />
            </div>
          )}
        </div>
      )}

      {canManage && pickerOpen && (
        <ProductPicker token={token} onPick={addItem} onClose={() => setPickerOpen(false)} />
      )}

      {shareOpen && (
        <ShareListModal
          token={token}
          items={items}
          onActivity={onActivity}
          onClose={() => setShareOpen(false)}
        />
      )}
    </div>
  );
}
