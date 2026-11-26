import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, AlertCircle, Check, Loader2, Search, Trash2, UserRound, Users, X } from 'lucide-react';
import { InviteCard } from '@/components/InviteCard';
import { useMembers } from '@/hooks/useMembers';
import { removeMember } from '@/lib/members';
import { useLanguage } from '@/i18n/useLanguage';
import type { AlertKey } from '@/i18n/useAlert';
import { decidePendingJoin, listPendingJoins } from '@/lib/localBackend';
import type { JoinRequestRow } from '@/lib/cloudWorkspace';
import { ACCESS_MODULES, fetchAccessList, openViewGrant, saveAccess, type AccessGrant, type AccessModule } from '@/lib/access';
import { permissionsLocked, usePlan } from '@/lib/plan';
import { formatTime } from '@/lib/formatTime';

interface EmployeesPanelProps {
  token: string;
  onBack: () => void;
  onInviteRotated: (token: string) => void;
}

export function EmployeesPanel({ token, onBack, onInviteRotated }: EmployeesPanelProps) {
  const { t, language } = useLanguage();
  const planLocked = permissionsLocked(usePlan());
  const { items, status, reload } = useMembers(token);
  const [query, setQuery] = useState('');
  const [requests, setRequests] = useState<JoinRequestRow[]>([]);
  const [decidingId, setDecidingId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [grants, setGrants] = useState<Record<string, AccessGrant>>({});
  const [accessErrorKey, setAccessErrorKey] = useState<AlertKey | null>(null);
  const accessError = accessErrorKey ? t[accessErrorKey] : null;

  useEffect(() => {
    let active = true;
    const load = () => {
      void listPendingJoins(token)
        .then((rows) => {
          if (active) setRequests(rows);
        })
        .catch(() => undefined);
    };
    load();
    const timer = window.setInterval(load, 5000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [token]);

  const decide = (requestId: string, decision: 'approve' | 'reject') => {
    setDecidingId(requestId);
    setAccessErrorKey(null);
    void decidePendingJoin(token, requestId, decision)
      .then(() => {
        setRequests((current) => current.filter((row) => row.id !== requestId));
        if (decision === 'approve') void reload();
      })
      .catch((caught: unknown) => {
        const message = caught instanceof Error ? caught.message : '';
        setAccessErrorKey(message === 'plan_limit' ? 'planUpgrade' : 'saveError');
      })
      .finally(() => setDecidingId(null));
  };
  const moduleLabel: Record<AccessModule, string> = {
    products: t.productsCardTitle,
    suppliers: t.suppliersCardTitle,
    stocks: t.stockCardTitle,
    brands: t.brandCardTitle,
    purchases: t.purchasesCardTitle,
    list: t.pageList,
    returns: t.returnListTitle,
    orders: t.pageOrders,
  };

  useEffect(() => {
    let stopped = false;
    fetchAccessList(token)
      .then((rows) => {
        if (stopped) return;
        setGrants(Object.fromEntries(rows.map((row) => [row.member_id, row])));
      })
      .catch(() => {
        if (!stopped) setAccessErrorKey('loadError');
      });
    return () => {
      stopped = true;
    };
  }, [token, setAccessErrorKey]);

  const grantFor = (memberId: string): AccessGrant => grants[memberId] ?? { ...openViewGrant(), member_id: memberId };

  const refusePlan = () => setAccessErrorKey('planUpgrade');

  const changeGrant = (memberId: string, next: AccessGrant) => {
    if (planLocked) {
      refusePlan();
      return;
    }
    const previous = grantFor(memberId);
    setGrants((current) => ({ ...current, [memberId]: next }));
    setAccessErrorKey(null);
    saveAccess(token, next).catch(() => {
      setGrants((current) => ({ ...current, [memberId]: previous }));
      setAccessErrorKey('saveError');
    });
  };
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return items;
    return items.filter((member) => member.display_name.toLowerCase().includes(needle));
  }, [items, query]);

  return (
    <div className="animate-fade-in space-y-5">
      <button type="button" onClick={onBack} className="btn-secondary">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t.backAction}
      </button>

      <InviteCard token={token} onRotated={onInviteRotated} />

      {requests.length > 0 && (
        <section className="space-y-3">
          <h3 className="px-1 text-sm font-semibold text-ink">{t.joinRequestsTitle}</h3>
          <ul className="space-y-3">
            {requests.map((request) => (
              <li key={request.id} className="rounded-2xl border border-line/60 bg-ink/5 px-4 py-3">
                <p className="text-sm font-semibold text-ink">{request.name}</p>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    disabled={decidingId === request.id}
                    onClick={() => decide(request.id, 'approve')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.joinApprove}
                  </button>
                  <button
                    type="button"
                    disabled={decidingId === request.id}
                    onClick={() => decide(request.id, 'reject')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.joinReject}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-3">
        <h3 className="px-1 text-sm font-semibold text-ink">{t.employeesListTitle}</h3>

        {status === 'loading' && (
          <div className="flex items-center justify-center gap-3 py-8 text-sm text-muted">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            {t.loading}
          </div>
        )}

        {status === 'error' && (
          <div role="alert" className="flex flex-col items-center gap-4 py-8 text-center">
            <p className="flex items-center gap-2 text-sm text-danger">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              {t.loadError}
            </p>
            <button type="button" onClick={() => void reload()} className="btn-secondary">
              {t.retry}
            </button>
          </div>
        )}

        {status === 'ready' && items.length === 0 && (
          <div className="animate-fade-in flex flex-col items-center px-4 py-8 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-accent/15 text-accent">
              <Users className="h-7 w-7" aria-hidden="true" />
            </div>
            <h4 className="text-base font-semibold text-ink">{t.employeesEmptyTitle}</h4>
            <p className="mt-1 max-w-xs text-sm leading-relaxed text-muted">{t.employeesEmptyText}</p>
          </div>
        )}

        {status === 'ready' && items.length > 0 && (
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t.employeesSearch}
              className="field pl-10"
            />
          </div>
        )}

        {status === 'ready' && items.length > 0 && filtered.length === 0 && (
          <p className="px-1 py-6 text-center text-sm text-muted">{t.employeesNoMatch}</p>
        )}

        {accessError && (
          <p role="alert" className="flex items-center gap-2 text-sm text-danger">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {accessError}
          </p>
        )}

        {status === 'ready' && filtered.length > 0 && (
          <ul className="divide-y divide-line/60 overflow-hidden rounded-2xl border border-line/60">
            {filtered.map((member) => {
              const grant = grantFor(member.id);
              const viewOnly = planLocked || grant.view_only;
              return (
                <li key={member.id} className="animate-row-in px-4 py-4">
                  {confirmId === member.id ? (
                    <div className="animate-fade-in flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-sm font-medium text-ink">{t.employeeRemoveConfirm}</p>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => setConfirmId(null)} disabled={removingId === member.id} className="btn-secondary">
                          {t.supplierCancel}
                        </button>
                        <button
                          type="button"
                          disabled={removingId === member.id}
                          onClick={() => {
                            setRemovingId(member.id);
                            setAccessErrorKey(null);
                            void removeMember(token, member.id)
                              .then(() => {
                                setConfirmId(null);
                                setGrants((current) => {
                                  const next = { ...current };
                                  delete next[member.id];
                                  return next;
                                });
                                void reload();
                              })
                              .catch(() => setAccessErrorKey('saveError'))
                              .finally(() => setRemovingId(null));
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          {t.employeeRemoveAction}
                        </button>
                      </div>
                    </div>
                  ) : (
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent">
                      <UserRound className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{member.display_name}</p>
                      <p className="mt-0.5 text-xs text-muted">
                        {t.employeeLastSeen(formatTime(member.last_seen_at, language))}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setConfirmId(member.id)}
                      aria-label={t.employeeRemoveAction}
                      title={t.employeeRemoveAction}
                      className="btn-icon h-8 w-8 hover:bg-danger-bg/60 hover:text-danger"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  )}
                  {confirmId !== member.id && (
                  <>
                  <label
                    className="mt-3 flex items-start gap-2 text-sm text-ink"
                    onClick={(event) => {
                      if (!planLocked) return;
                      event.preventDefault();
                      refusePlan();
                    }}
                  >
                    <input
                      type="checkbox"
                      className="mt-1"
                      checked={viewOnly}
                      onClick={(event) => {
                        if (!planLocked) return;
                        event.preventDefault();
                        refusePlan();
                      }}
                      onChange={(event) => changeGrant(member.id, { ...grant, view_only: event.target.checked })}
                    />
                    <span>
                      <span className="block">{t.accessViewOnly}</span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-muted">{t.accessViewOnlyHint}</span>
                    </span>
                  </label>
                  <div className={`mt-2 flex flex-wrap gap-x-3 gap-y-1 ${viewOnly ? `opacity-60 ${planLocked ? '' : 'pointer-events-none'}` : ''}`}>
                    {ACCESS_MODULES.map((module) => (
                      <label
                        key={module}
                        className="flex items-center gap-1.5 text-xs text-ink"
                        onClick={(event) => {
                          if (!planLocked) return;
                          event.preventDefault();
                          refusePlan();
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={grant.modules[module]}
                          disabled={grant.view_only && !planLocked}
                          onClick={(event) => {
                            if (!planLocked) return;
                            event.preventDefault();
                            refusePlan();
                          }}
                          onChange={(event) =>
                            changeGrant(member.id, {
                              ...grant,
                              modules: { ...grant.modules, [module]: event.target.checked },
                            })
                          }
                        />
                        {moduleLabel[module]}
                      </label>
                    ))}
                  </div>
                  </>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
