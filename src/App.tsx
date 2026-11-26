import { useCallback, useEffect, useState } from 'react';
import { ShoppingBasket } from 'lucide-react';
import { AccessPlaceholder } from '@/components/AccessPlaceholder';
import { FeedbackPage } from '@/components/FeedbackPage';
import { MissingListPage } from '@/components/MissingListPage';
import { OrdersPage } from '@/components/OrdersPage';
import { PageCarousel, type CarouselPage } from '@/components/PageCarousel';
import { QuickAccessMenu } from '@/components/QuickAccessMenu';
import { ReturnItemsPage } from '@/components/ReturnItemsPage';
import { SettingsMenu, SettingsPage } from '@/components/SettingsMenu';
import type { ViewMode } from '@/components/ModeSwitch';
import { useAuthSession } from '@/hooks/useAuthSession';
import { useMemberPresence } from '@/hooks/useMembers';
import { EMPLOYEE_REMOVED_EVENT } from '@/lib/members';
import { useOwnerWorkspace } from '@/hooks/useOwnerWorkspace';
import { useSharedItems } from '@/hooks/useSharedItems';
import { LanguageProvider } from '@/i18n/LanguageProvider';
import { useLanguage } from '@/i18n/useLanguage';
import { useMyAccess, type AccessModule } from '@/lib/access';
import { getDeviceId, readEmployeeName, type ActivityRecorder } from '@/lib/activity';
import { bannerOnPage, pageTransitionAnimated, PLAN_BADGE, usePlan } from '@/lib/plan';
import { Capacitor } from '@capacitor/core';
import { setBannerPage, startAdMob } from '@/services/admob';
import { startSubscriptions } from '@/services/revenuecat';
import { usePushNotifications } from '@/lib/pushNotifications';
import { ConnectionGate } from '@/components/ConnectionGate';
import { ThemeProvider } from '@/theme/ThemeProvider';

const EMPLOYEE_KEY = 'nomiss:employee-access';

function readInviteToken(): string | null {
  try {
    const token = localStorage.getItem(EMPLOYEE_KEY);
    return token && /^[0-9a-f]{64}$/.test(token) ? token : null;
  } catch {
    return null;
  }
}

function AppContent() {
  const { t } = useLanguage();
  const plan = usePlan();
  useEffect(() => {
    startAdMob();
  }, []);
  const { session, ready } = useAuthSession();
  useEffect(() => {
    if (!ready) return;
    void startSubscriptions(session?.user.id ?? null);
  }, [ready, session?.user.id]);
  const owner = useOwnerWorkspace(session?.user.id ?? null);
  const [inviteToken, setInviteToken] = useState<string | null>(readInviteToken);
  const [mode, setMode] = useState<ViewMode>(inviteToken ? 'employee' : 'boss');
  const [pageIndex, setPageIndex] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const bannerIndex = settingsOpen ? 4 : pageIndex;
  const showWebBanner = bannerOnPage(plan, bannerIndex) && !Capacitor.isNativePlatform();

  useEffect(() => {
    setBannerPage(bannerIndex);
  }, [bannerIndex]);

  const activeToken =
    mode === 'boss' ? (owner.state.status === 'ready' ? owner.state.token : null) : inviteToken;
  usePushNotifications(activeToken);
  const [deviceId] = useState(getDeviceId);

  const resolveActor = useCallback(() => {
    return mode === 'boss' ? t.actorOwner : readEmployeeName().trim() || t.actorEmployee;
  }, [mode, t.actorOwner, t.actorEmployee]);

  const record = useCallback<ActivityRecorder>(() => {}, []);

  const shared = useSharedItems(activeToken, record, resolveActor);
  useMemberPresence(mode === 'employee' ? activeToken : null, deviceId, resolveActor);

  const ownerLoading = mode === 'boss' && owner.state.status === 'loading';
  const isOwner = mode === 'boss' && owner.state.status === 'ready';
  const hasAccess = activeToken !== null;
  const employeeAccess = useMyAccess(activeToken, deviceId, !isOwner && activeToken !== null);
  const canManageModule = (module: AccessModule) =>
    isOwner || (employeeAccess.ready && !employeeAccess.grant.view_only && employeeAccess.grant.modules[module]);

  useEffect(() => {
    const drop = () => {
      try {
        localStorage.removeItem(EMPLOYEE_KEY);
      } catch {
        // The open session still leaves the shared workspace.
      }
      setInviteToken(null);
      setMode('employee');
    };
    window.addEventListener(EMPLOYEE_REMOVED_EVENT, drop);
    return () => window.removeEventListener(EMPLOYEE_REMOVED_EVENT, drop);
  }, []);

  const handleInviteTokenChange = (token: string | null) => {
    try {
      if (token) localStorage.setItem(EMPLOYEE_KEY, token);
      else localStorage.removeItem(EMPLOYEE_KEY);
    } catch {
      // The connection still applies for this open session.
    }
    setInviteToken(token);
  };

  const openSettings = () => setSettingsOpen(true);
  const closeSettings = () => setSettingsOpen(false);
  const placeholder = <AccessPlaceholder loading={ownerLoading} onOpenSettings={openSettings} />;

  const pages: CarouselPage[] = [
    {
      id: 'list',
      label: t.pageList,
      content: hasAccess ? (
        <MissingListPage
          key={activeToken}
          token={activeToken}
          shared={shared}
          onActivity={record}
          canManage={canManageModule('list')}
        />
      ) : (
        placeholder
      ),
    },
    {
      id: 'orders',
      label: t.pageOrders,
      content: hasAccess ? (
        <OrdersPage
          key={activeToken}
          token={activeToken}
          active={pageIndex === 1}
          liveItems={shared.items}
          onListChanged={shared.reload}
          onActivity={record}
          resolveActor={resolveActor}
          canManage={canManageModule('orders')}
        />
      ) : (
        placeholder
      ),
    },
    {
      id: 'returns',
      label: t.pageReturns,
      content: hasAccess ? (
        <ReturnItemsPage
          key={activeToken}
          token={activeToken}
          onActivity={record}
          resolveActor={resolveActor}
          canManage={canManageModule('returns')}
        />
      ) : (
        placeholder
      ),
    },
    {
      id: 'feedback',
      label: t.pageFeedback,
      content: hasAccess ? <FeedbackPage key={activeToken} token={activeToken} /> : placeholder,
    },
  ];

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden pl-[var(--safe-left)] pr-[var(--safe-right)]">
      <header className="z-40 shrink-0 border-b border-line/40 bg-surface/50 pt-[var(--safe-top)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-3 py-2 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-accent text-accent-ink shadow-lg shadow-accent/25">
              <ShoppingBasket className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex min-w-0 items-center gap-2">
                <h1 className="truncate text-lg font-bold leading-tight text-ink">{t.appName}</h1>
                <span className={`shrink-0 rounded-full border border-white/25 !bg-[rgb(7_16_36/0.82)] px-2 py-0.5 text-[10px] font-semibold leading-none shadow-[inset_0_1px_0_rgb(255_255_255/0.28),0_8px_16px_rgb(0_0_0/0.35)] backdrop-blur-md ${PLAN_BADGE[plan]}`}>
                  {t.planNames[plan]}
                </span>
              </div>
              <p className="hidden truncate text-xs text-muted md:block">{t.tagline}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <QuickAccessMenu
              token={activeToken}
              isOwner={isOwner}
              canManageModule={canManageModule}
              onActivity={record}
              onInviteRotated={owner.setToken}
            />
            <SettingsMenu
              active={settingsOpen}
              onOpen={openSettings}
              onClose={closeSettings}
            />
          </div>
        </div>
      </header>

      <main className={`mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col overflow-hidden px-3 pt-2 sm:px-6 sm:pt-6 ${showWebBanner ? 'pb-[calc(7.5rem+var(--safe-bottom))] sm:pb-[calc(8.5rem+var(--safe-bottom))]' : 'pb-[calc(4rem+var(--safe-bottom))] sm:pb-[calc(5rem+var(--safe-bottom))]'}`}>
        {ready && (
          <div className="relative flex min-h-0 w-full flex-1 flex-col">
            <PageCarousel
              pages={pages}
              index={pageIndex}
              onIndexChange={(index) => {
                setSettingsOpen(false);
                setPageIndex(index);
              }}
              dotsLabel={t.dotsLabel}
              animated={pageTransitionAnimated(plan)}
              contentHidden={settingsOpen}
            />
            {settingsOpen && (
              <div
                className="absolute inset-0 z-20 animate-fade-in overflow-hidden"
                style={{ backgroundImage: 'var(--app-bg)', backgroundSize: '100% 100%', animationDuration: '0.28s' }}
              >
                <SettingsPage
                  mode={mode}
                  onModeChange={setMode}
                  session={session}
                  owner={owner}
                  inviteToken={inviteToken}
                  onInviteTokenChange={handleInviteTokenChange}
                />
              </div>
            )}
          </div>
        )}
        {showWebBanner && (
          <aside
            role="complementary"
            aria-label={t.adBanner}
            data-ad-banner="visible"
            className="pointer-events-none fixed inset-x-3 bottom-[calc(3.35rem+var(--safe-bottom))] z-20 mx-auto flex h-12 max-w-3xl items-center justify-center rounded-2xl border border-line/70 bg-surface/90 text-xs font-semibold tracking-wide text-muted shadow-lg sm:inset-x-6"
          >
            {t.adBanner}
          </aside>
        )}
      </main>
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <ConnectionGate>
          <AppContent />
        </ConnectionGate>
      </LanguageProvider>
    </ThemeProvider>
  );
}

export default App;
