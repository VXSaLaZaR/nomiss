import { useState } from 'react';
import { AlertCircle, Loader2, X } from 'lucide-react';
import { AddItemForm } from '@/components/AddItemForm';
import { ReturnItemsList } from '@/components/ReturnItemsList';
import { ShareListModal } from '@/components/ShareListModal';
import { useReturnItems } from '@/hooks/useReturnItems';
import { useLanguage } from '@/i18n/useLanguage';
import type { ActivityRecorder } from '@/lib/activity';

interface ReturnItemsPageProps {
  token: string;
  onActivity: ActivityRecorder;
  resolveActor: () => string;
  canManage: boolean;
}

export function ReturnItemsPage({ token, onActivity, resolveActor, canManage }: ReturnItemsPageProps) {
  const { t } = useLanguage();
  const [shareOpen, setShareOpen] = useState(false);
  const { items, status, deleteFailed, busyIds, addItem, removeItem, dismissDeleteError } =
    useReturnItems(token, onActivity, resolveActor);

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <div className="shrink-0 space-y-2">
      {canManage && (
        <AddItemForm title={t.returnPageTitle} subtitle={t.returnPageSubtitle} onAdd={addItem} />
      )}

      {deleteFailed && (
        <div role="alert" className="animate-fade-in-up flex items-start gap-3 rounded-2xl border border-danger/30 bg-danger-bg/70 px-4 py-3 text-sm text-danger">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p className="flex-1 leading-relaxed">{t.deleteError}</p>
          <button
            type="button"
            onClick={dismissDeleteError}
            aria-label={t.dismiss}
            className="rounded-lg p-0.5 transition-colors duration-500 hover:bg-ink/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
      </div>

      {status === 'loading' && (
        <div className="glass-card flex items-center justify-center gap-3 px-6 py-12 text-sm text-muted">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          {t.loading}
        </div>
      )}

      {status === 'error' && (
        <div role="alert" className="glass-card animate-fade-in-up flex flex-col items-center gap-4 px-6 py-10 text-center">
          <p className="text-sm text-danger">{t.loadError}</p>
        </div>
      )}

      {status === 'ready' && (
        <div className="mt-2 flex min-h-0 flex-1 flex-col overflow-hidden">
          <ReturnItemsList
            token={token}
            items={items}
            busyIds={busyIds}
            onDelete={removeItem}
            onShare={() => setShareOpen(true)}
            canManage={canManage}
          />
        </div>
      )}

      {shareOpen && (
        <ShareListModal
          token={token}
          items={items}
          variant="return"
          onActivity={onActivity}
          onClose={() => setShareOpen(false)}
        />
      )}
    </div>
  );
}
