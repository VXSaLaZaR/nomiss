import { useLanguage } from '@/i18n/useLanguage';
import { formatDateTime } from '@/lib/formatTime';
import type { LastItemAction } from '@/lib/missingItems';

interface ItemStampProps {
  actor: string | null;
  action: LastItemAction | null;
  at: string | null;
}

export function ItemStamp({ actor, action, at }: ItemStampProps) {
  const { t, language } = useLanguage();
  if (!actor || !action || !at) return null;

  const time = formatDateTime(at, language);
  const text = action === 'added' ? t.itemLastAdded(actor, time) : t.itemLastChanged(actor, time);

  return <p className="mt-1 text-[11px] leading-relaxed text-muted">{text}</p>;
}
