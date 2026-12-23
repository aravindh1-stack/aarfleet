import { QueryClient } from '@tanstack/react-query';

/**
 * Shared TanStack Query client for AarFleet.
 * Keeps cached workspace data warm across tab/route switches while avoiding noisy refetches.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000, // 1 minute fresh window
      gcTime: 5 * 60_000, // 5 minutes cache retention
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export const queryKeys = {
  workspace: (userId: string, companyId: string) =>
    ['workspace', userId, companyId] as const,
  dashboardKpis: (companyId: string) =>
    ['dashboard-kpis', companyId] as const,
};
