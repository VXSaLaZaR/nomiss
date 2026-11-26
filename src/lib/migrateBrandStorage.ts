const MOVES: ReadonlyArray<readonly [string, string]> = [
  ['eksik-yok:local-db', 'nomiss:local-db'],
  ['eksik-yok:local-session', 'nomiss:local-session'],
  ['eksik-yok:owner-cloud-keys', 'nomiss:owner-cloud-keys'],
  ['eksik-yok:join-request', 'nomiss:join-request'],
  ['eksik-yok:employee-access', 'nomiss:employee-access'],
  ['eksik-yok:plan', 'nomiss:plan'],
  ['eksik-yok:device-id', 'nomiss:device-id'],
  ['eksik-yok:employee-name', 'nomiss:employee-name'],
  ['eksik-yok:activity-seen-at', 'nomiss:activity-seen-at'],
];

try {
  for (const [from, to] of MOVES) {
    if (localStorage.getItem(to) == null) {
      const value = localStorage.getItem(from);
      if (value != null) localStorage.setItem(to, value);
    }
    localStorage.removeItem(from);
  }
} catch {
  // Private browsing can block storage. The app still starts.
}
