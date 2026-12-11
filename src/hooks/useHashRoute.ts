import { useCallback, useEffect, useState } from 'react';
import type { AppRoute } from '../types/campaign';

export function normalizeCampaignCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

export function parseHashRoute(hash: string): AppRoute {
  const cleaned = (hash || '').replace(/^#\/?/, '').trim();
  if (!cleaned) {
    return { kind: 'portal' };
  }

  const parts = cleaned.split('/').filter(Boolean);
  const head = (parts[0] || '').toLowerCase();

  if (head === 'jogador' || head === 'player') {
    const code = parts[1] ? normalizeCampaignCode(parts[1]) : undefined;
    return { kind: 'player', inviteCode: code || undefined };
  }

  if (head === 'entrar' || head === 'join') {
    const code = parts[1] ? normalizeCampaignCode(parts[1]) : undefined;
    return { kind: 'player', inviteCode: code || undefined };
  }

  if (head === 'mestre' || head === 'dm') {
    const code = parts[1] ? normalizeCampaignCode(parts[1]) : undefined;
    return { kind: 'dm', campaignCode: code || undefined };
  }

  return { kind: 'portal' };
}

export function serializeHashRoute(route: AppRoute): string {
  if (route.kind === 'portal') return '#/';
  if (route.kind === 'player') {
    return route.inviteCode
      ? `#/entrar/${encodeURIComponent(normalizeCampaignCode(route.inviteCode))}`
      : '#/jogador';
  }
  return route.campaignCode
    ? `#/mestre/${encodeURIComponent(normalizeCampaignCode(route.campaignCode))}`
    : '#/mestre';
}

export function buildCampaignInviteUrl(code: string): string {
  if (typeof window === 'undefined') return `#/entrar/${normalizeCampaignCode(code)}`;
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#/entrar/${normalizeCampaignCode(code)}`;
}

export function useHashRoute() {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? parseHashRoute(window.location.hash) : { kind: 'portal' }
  );

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    const targetHash = serializeHashRoute(next);
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setRoute(next);
  }, []);

  return { route, navigate };
}
