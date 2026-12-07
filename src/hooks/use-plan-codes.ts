import { useEffect, useState } from 'react';

export type DefaultPlanCodes = {
  developer: string | null;
  business: string | null;
};

export type PlanCodesState = {
  codes: Record<string, string>;
  defaults: DefaultPlanCodes;
  loading: boolean;
  error: string | null;
};

const emptyDefaults: DefaultPlanCodes = { developer: null, business: null };

export function usePlanCodes() {
  const [state, setState] = useState<PlanCodesState>({
    codes: {},
    defaults: emptyDefaults,
    loading: true,
    error: null,
  });

  useEffect(() => {
    const controller = new AbortController();

    const fetchPlanCodes = async () => {
      try {
        const response = await fetch('/api/pricing/plan-codes', {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Failed to fetch plan codes: ${response.status}`);
        }

        const data = await response.json();

        if (data.success) {
          const codes = data.data?.planCodes || data.planCodes || {};
          const rawDefaults = data.data?.defaultPlanCodes || data.defaultPlanCodes || {};
          setState({
            codes,
            defaults: {
              developer: rawDefaults.developer || null,
              business: rawDefaults.business || null,
            },
            loading: false,
            error: null,
          });
        } else {
          throw new Error(data.error || 'Failed to load plan codes');
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setState(prev => ({
            ...prev,
            loading: false,
            error: err instanceof Error ? err.message : 'Failed to load plan codes',
          }));
        }
      }
    };

    fetchPlanCodes();

    return () => controller.abort();
  }, []);

  return state;
}
