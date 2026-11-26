import { useEffect, useState, type ReactNode } from 'react';
import { AlertCircle, ArrowLeft, ChevronRight, Loader2, Mail, MessageCircle, Share2, Tag, Users } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import { Modal } from '@/components/Modal';
import { useLanguage } from '@/i18n/useLanguage';
import type { AlertKey } from '@/i18n/useAlert';
import type { ActivityRecorder } from '@/lib/activity';
import { localDateString, type MissingItem } from '@/lib/missingItems';
import { fetchStocks, type StockBrand } from '@/lib/stocks';
import { fetchSuppliers, type Supplier } from '@/lib/suppliers';

interface ShareListModalProps {
  token: string;
  items: MissingItem[];
  variant?: 'missing' | 'return';
  onActivity: ActivityRecorder;
  onClose: () => void;
}

type ShareView = 'options' | 'suppliers' | 'brands';

type DirectoryState<T> =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; items: T[] };

interface SupplierContact {
  kind: 'whatsapp' | 'email';
  href: string;
}

function whatsappNumber(phone: string): string | null {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return null;
  // Local Turkish numbers start with 0; wa.me needs the country code instead.
  return digits.startsWith('0') ? `90${digits.slice(1)}` : digits;
}

function openExternal(url: string) {
  window.open(url, '_blank', 'noopener,noreferrer');
}

function isAbortError(error: unknown): boolean {
  if (error instanceof DOMException && error.name === 'AbortError') return true;
  const message = error instanceof Error ? error.message : '';
  return /cancel|abort/i.test(message);
}

export function ShareListModal({ token, items, variant = 'missing', onActivity, onClose }: ShareListModalProps) {
  const { t } = useLanguage();
  const [view, setView] = useState<ShareView>('options');
  const [suppliers, setSuppliers] = useState<DirectoryState<Supplier>>({ status: 'loading' });
  const [brands, setBrands] = useState<DirectoryState<StockBrand>>({ status: 'loading' });
  const [noticeKey, setNoticeKey] = useState<AlertKey | null>(null);
  const notice = noticeKey ? t[noticeKey] : null;

  const header = variant === 'return' ? t.shareReturnHeader(localDateString()) : t.shareHeader(localDateString());
  const lines = items.map((item) => `- ${item.name}: ${item.quantity} ${t.units[item.unit]}`);
  const text = [header, '', ...lines].join('\n');

  useEffect(() => {
    if (view !== 'suppliers' && view !== 'brands') return;
    let active = true;
    if (view === 'suppliers') {
      setSuppliers({ status: 'loading' });
      fetchSuppliers(token)
        .then((list) => {
          if (active) setSuppliers({ status: 'ready', items: list });
        })
        .catch(() => {
          if (active) setSuppliers({ status: 'error' });
        });
    } else {
      setBrands({ status: 'loading' });
      fetchStocks(token)
        .then((list) => {
          if (active) setBrands({ status: 'ready', items: list });
        })
        .catch(() => {
          if (active) setBrands({ status: 'error' });
        });
    }
    return () => {
      active = false;
    };
  }, [view, token]);

  const shareNative = async () => {
    try {
      if (Capacitor.isNativePlatform()) {
        await Share.share({ title: header, text, dialogTitle: header });
        onActivity({ action: 'list_shared' });
        onClose();
        return;
      }
      if (navigator.share) {
        await navigator.share({ title: header, text });
        onActivity({ action: 'list_shared' });
        onClose();
        return;
      }
      await navigator.clipboard.writeText(text);
      onActivity({ action: 'list_shared' });
      setNoticeKey('shareCopied');
    } catch (error) {
      if (!isAbortError(error)) setNoticeKey('shareFailed');
    }
  };

  const sendWhatsapp = () => {
    onActivity({ action: 'list_shared' });
    openExternal(`https://wa.me/?text=${encodeURIComponent(text)}`);
    onClose();
  };

  const contactFor = (person: { phone: string | null; email: string | null }): SupplierContact | null => {
    const number = person.phone ? whatsappNumber(person.phone) : null;
    if (number) return { kind: 'whatsapp', href: `https://wa.me/${number}?text=${encodeURIComponent(text)}` };
    if (person.email) {
      const query = `subject=${encodeURIComponent(header)}&body=${encodeURIComponent(text)}`;
      return { kind: 'email', href: `mailto:${person.email}?${query}` };
    }
    return null;
  };

  const sendToSupplier = (supplier: Supplier, contact: SupplierContact) => {
    onActivity({ action: 'list_shared', subject: supplier.name });
    if (contact.kind === 'whatsapp') openExternal(contact.href);
    else window.location.href = contact.href;
    onClose();
  };

  const renderOptions = () => (
    <div className="space-y-3">
      <ShareOption
        icon={<Share2 className="h-5 w-5" aria-hidden="true" />}
        title={t.shareNative}
        hint={t.shareNativeHint}
        onClick={() => void shareNative()}
      />
      <ShareOption
        icon={<MessageCircle className="h-5 w-5" aria-hidden="true" />}
        title={t.shareWhatsapp}
        hint={t.shareWhatsappHint}
        onClick={sendWhatsapp}
      />
      <ShareOption
        icon={<Users className="h-5 w-5" aria-hidden="true" />}
        title={t.shareSupplier}
        hint={t.shareSupplierHint}
        onClick={() => setView('suppliers')}
      />
      <ShareOption
        icon={<Tag className="h-5 w-5" aria-hidden="true" />}
        title={t.shareBrand}
        hint={t.shareBrandHint}
        onClick={() => setView('brands')}
      />
    </div>
  );

  const sendToBrand = (brand: StockBrand, contact: SupplierContact) => {
    onActivity({ action: 'list_shared', subject: brand.contact_name?.trim() || brand.name });
    if (contact.kind === 'whatsapp') openExternal(contact.href);
    else window.location.href = contact.href;
    onClose();
  };

  const renderDirectory = <T extends { id: string }>(
    state: DirectoryState<T>,
    empty: string,
    renderItem: (item: T) => ReactNode,
  ) => {
    if (state.status === 'loading') {
      return (
        <div className="flex items-center justify-center gap-3 py-10 text-sm text-muted">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          {t.loading}
        </div>
      );
    }
    if (state.status === 'error') {
      return (
        <p role="alert" className="flex items-start gap-2 text-sm text-danger">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {t.loadError}
        </p>
      );
    }
    if (state.items.length === 0) {
      return <p className="py-6 text-center text-sm leading-relaxed text-muted">{empty}</p>;
    }
    return <ul className="space-y-2">{state.items.map(renderItem)}</ul>;
  };

  const renderSuppliers = () =>
    renderDirectory(suppliers, t.shareSupplierEmpty, (supplier) => {
          const contact = contactFor(supplier);
          return (
            <li key={supplier.id}>
              <button
                type="button"
                onClick={() => contact && sendToSupplier(supplier, contact)}
                disabled={!contact}
                className="flex w-full items-center gap-3 rounded-2xl border border-line/60 bg-surface/60 px-4 py-3 text-left transition-all duration-200 ease-out hover:bg-ink/5 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">{supplier.name}</p>
                  <p className="mt-0.5 truncate text-xs text-muted">
                    {contact ? (contact.kind === 'whatsapp' ? supplier.phone : supplier.email) : t.shareSupplierNoContact}
                  </p>
                </div>
                {contact?.kind === 'whatsapp' && <MessageCircle className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />}
                {contact?.kind === 'email' && <Mail className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />}
                {contact && <ChevronRight className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />}
              </button>
            </li>
      );
    });

  const renderBrands = () =>
    renderDirectory(brands, t.shareBrandEmpty, (brand) => {
      const contact = contactFor(brand);
      const person = brand.contact_name?.trim() || brand.name;
      return (
        <li key={brand.id}>
          <button
            type="button"
            onClick={() => contact && sendToBrand(brand, contact)}
            disabled={!contact}
            className="flex w-full items-center gap-3 rounded-2xl border border-line/60 bg-surface/60 px-4 py-3 text-left transition-all duration-200 ease-out hover:bg-ink/5 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">{person}</p>
              <p className="mt-0.5 truncate text-xs text-muted">
                {contact
                  ? [brand.contact_name ? brand.name : null, contact.kind === 'whatsapp' ? brand.phone : brand.email].filter(Boolean).join(' · ')
                  : t.shareBrandNoContact}
              </p>
            </div>
            {contact?.kind === 'whatsapp' && <MessageCircle className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />}
            {contact?.kind === 'email' && <Mail className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />}
            {contact && <ChevronRight className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />}
          </button>
        </li>
      );
    });

  const directoryTitle = view === 'brands' ? t.shareBrandPick : t.shareSupplierPick;
  const directoryHint = view === 'brands' ? t.shareBrandHint : t.shareSupplierHint;

  return (
    <Modal title={variant === 'return' ? t.shareReturnTitle : t.shareTitle} onClose={onClose}>
      {view === 'options' ? (
        renderOptions()
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setView('options')} aria-label={t.back} className="btn-icon h-8 w-8">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink">{directoryTitle}</p>
              <p className="text-xs text-muted">{directoryHint}</p>
            </div>
          </div>
          {view === 'brands' ? renderBrands() : renderSuppliers()}
        </div>
      )}

      {notice && (
        <p role="status" className="animate-fade-in-up mt-4 text-center text-sm font-medium text-accent">
          {notice}
        </p>
      )}
    </Modal>
  );
}

interface ShareOptionProps {
  icon: ReactNode;
  title: string;
  hint: string;
  onClick: () => void;
}

function ShareOption({ icon, title, hint, onClick }: ShareOptionProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-4 rounded-2xl border border-line/60 bg-surface/60 p-4 text-left transition-all duration-200 ease-out hover:bg-ink/5 active:scale-[0.99]"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-accent/15 text-accent">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-ink">{title}</span>
        <span className="mt-0.5 block text-xs leading-relaxed text-muted">{hint}</span>
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
    </button>
  );
}
