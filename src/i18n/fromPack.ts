import { AUTH_ALERT_PACK } from '@/i18n/authAlertPack';
import { RESET_COPY, RESET_NOTICE } from '@/i18n/resetCopy';
import type { Language } from '@/i18n/languages';
import { PLAN_COPY } from '@/i18n/planCopy';
import { localePacks } from '@/i18n/localePacks';
import { translations, type Translations } from '@/i18n/translations';

type Pack = Record<string, string>;

const cache = new Map<Language, Translations>();

function fill(template: string, values: object): string {
  const record = values as Record<string, string | number>;
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(record[key] ?? ''));
}

function template(pack: Pack, key: string, fallback: string): string {
  const value = pack[key];
  if (!value) return fallback;
  const tokens = fallback.match(/\{[a-z]+\}/g) ?? [];
  return tokens.every((token) => value.includes(token)) ? value : fallback;
}

function apply(source: unknown, path: string, pack: Pack): unknown {
  if (typeof source === 'string') return pack[path] || source;
  if (typeof source === 'function') return source;
  if (source && typeof source === 'object') {
    const next: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(source)) {
      next[key] = apply(value, path ? `${path}.${key}` : key, pack);
    }
    return next;
  }
  return source;
}

function build(pack: Pack, language: Language): Translations {
  const next = apply(translations.en, '', pack) as Translations;
  const pinCopy = translations.en;
  next.employeeAccessTitle = pinCopy.employeeAccessTitle;
  next.inviteTitle = pinCopy.inviteTitle;
  next.inviteSubtitle = pinCopy.inviteSubtitle;
  next.inviteLoadError = pinCopy.inviteLoadError;
  next.copyLink = pinCopy.copyLink;
  next.regenerateLink = pinCopy.regenerateLink;
  next.regenerateHint = pinCopy.regenerateHint;
  next.connectTitle = pinCopy.connectTitle;
  next.connectSubtitle = pinCopy.connectSubtitle;
  next.connectPlaceholder = pinCopy.connectPlaceholder;
  next.connectButton = pinCopy.connectButton;
  next.disconnect = pinCopy.disconnect;
  next.invalidLink = pinCopy.invalidLink;
  next.inviteInvalid = pinCopy.inviteInvalid;
  next.inviteRateLimited = pinCopy.inviteRateLimited;
  next.employeesCardText = pinCopy.employeesCardText;
  next.employeesEmptyText = pinCopy.employeesEmptyText;
  next.noAccessText = pinCopy.noAccessText;
  const extra = AUTH_ALERT_PACK[language];
  if (extra) {
    const target = next as unknown as Record<string, string>;
    for (const [key, value] of Object.entries(extra)) {
      if (value) target[key] = value;
    }
  }
  const reset = RESET_COPY[language];
  if (reset) {
    const target = next as unknown as Record<string, string>;
    for (const [key, value] of Object.entries(reset)) {
      if (value) target[key] = value;
    }
  }
  const notice = RESET_NOTICE[language];
  if (notice) {
    const target = next as unknown as Record<string, string>;
    target.forgotPasswordSent = notice.forgotPasswordSent;
    target.resetLinkFailed = notice.resetLinkFailed;
  }
  next.appName = 'Nomiss';
  next.orderTitle = (date) => fill(template(pack, 'tpl.orderTitle', 'Order of {date}'), { date });
  next.orderCopied = (count) => fill(template(pack, 'tpl.orderCopied', '{count} items added to today\'s list.'), { count });
  next.itemCount = (count) => fill(template(pack, 'tpl.itemCount', '{count} items'), { count });
  next.placeOrderSuccess = (count) => fill(template(pack, 'tpl.placeOrderSuccess', 'Order created with {count} items.'), { count });
  next.copyConflictText = (count) =>
    fill(template(pack, 'tpl.copyConflictText', '{count} products are already on the list. How should the amounts be updated?'), { count });
  next.returnSubmit = (count) =>
    count > 0
      ? fill(template(pack, 'tpl.returnSubmit', 'Send selected to missing list ({count})'), { count })
      : template(pack, 'tpl.returnSubmitEmpty', 'Send selected to missing list');
  next.returnSuccess = (count) => fill(template(pack, 'tpl.returnSuccess', '{count} items added to the missing list.'), { count });
  next.shareHeader = (date) => fill(template(pack, 'tpl.shareHeader', 'Missing list - {date}'), { date });
  next.shareReturnHeader = (date) => fill(template(pack, 'tpl.shareReturnHeader', 'Return list - {date}'), { date });
  next.employeeLastSeen = (time) => fill(template(pack, 'tpl.employeeLastSeen', 'Last seen: {time}'), { time });
  next.itemLastAdded = (actor, time) => fill(template(pack, 'tpl.itemLastAdded', 'Added by {actor} · {time}'), { actor, time });
  next.itemLastChanged = (actor, time) => fill(template(pack, 'tpl.itemLastChanged', 'Quantity changed by {actor} · {time}'), { actor, time });
  next.orderStatusStamp = (actor, time) => fill(template(pack, 'tpl.orderStatusStamp', '{actor} updated the status · {time}'), { actor, time });
  const english = translations.en.activityMessages;
  next.activityMessages = {
    item_added: (entry) => fill(template(pack, 'tpl.item_added', '{actor} added "{subject}" ({quantity}).'), entry),
    item_removed: (entry) => fill(template(pack, 'tpl.item_removed', '{actor} deleted "{subject}".'), entry),
    item_quantity_changed: (entry) => fill(template(pack, 'tpl.item_quantity_changed', '{actor} changed "{subject}" to {quantity}.'), entry),
    list_shared: (entry) =>
      entry.subject
        ? fill(template(pack, 'tpl.list_shared', '{actor} shared the missing list with {subject}.'), entry)
        : fill(template(pack, 'tpl.list_shared_empty', '{actor} exported the missing list.'), entry),
    order_placed: (entry) => fill(template(pack, 'tpl.order_placed', '{actor} placed an order with {quantity} items.'), entry),
    order_received: (entry) => fill(template(pack, 'tpl.order_received', '{actor} marked the order as received.'), entry),
    order_deleted: (entry) => fill(template(pack, 'tpl.order_deleted', '{actor} deleted the order of {subject}.'), entry),
    order_returned: (entry) => fill(template(pack, 'tpl.order_returned', '{actor} marked {quantity} items as missing on delivery.'), entry),
    return_added: (entry) => fill(template(pack, 'tpl.return_added', '{actor} added "{subject}" ({quantity}) to the return list.'), entry),
    return_removed: (entry) => fill(template(pack, 'tpl.return_removed', '{actor} removed "{subject}" from the return list.'), entry),
    supplier_saved: (entry) => fill(template(pack, 'tpl.supplier_saved', '{actor} saved the supplier "{subject}".'), entry),
    supplier_removed: (entry) => fill(template(pack, 'tpl.supplier_removed', '{actor} deleted the supplier "{subject}".'), entry),
    stock_saved: (entry) => fill(template(pack, 'tpl.stock_saved', '{actor} saved the stock item "{subject}" with quantity {quantity}.'), entry),
    stock_removed: (entry) => fill(template(pack, 'tpl.stock_removed', '{actor} deleted the stock item "{subject}".'), entry),
    brand_saved: (entry) => fill(template(pack, 'tpl.brand_saved', '{actor} saved the brand "{subject}".'), entry),
    brand_removed: (entry) => fill(template(pack, 'tpl.brand_removed', '{actor} deleted the brand "{subject}".'), entry),
  };
  if (!pack['tpl.item_added']) next.activityMessages = english;
  return next;
}

function withPlanCopy(language: Language, source: Translations): Translations {
  if (language === 'tr' || language === 'en') return source;
  const copy = PLAN_COPY[language];
  return {
    ...source,
    planSection: copy.section,
    planNames: copy.names,
    planDetails: copy.details,
  };
}

export function translationsFor(language: Language): Translations {
  if (language === 'tr' || language === 'en') return translations[language];
  const hit = cache.get(language);
  if (hit) return hit;
  const pack = localePacks[language];
  const built = withPlanCopy(language, pack && Object.keys(pack).length > 0 ? build(pack, language) : translations.en);
  cache.set(language, built);
  return built;
}
