import { supabase } from "@/integrations/supabase/client";

export type MonthPoint = {
  month: string;
  label: string;
  ticket_sales: number;
  visa_sales: number;
  package_sales: number;
  sales: number;
  ticket_profit: number | null;
  visa_profit: number | null;
  package_profit: number | null;
  profit: number | null;
  income: number;
  expense: number;
  net: number;
};

export type DashboardCharts = {
  from: string;
  months: MonthPoint[];
  expense_breakdown: { name: string; code: string; amount: number }[];
  sales_mix: { ticket: number; visa: number; package: number };
  show_profit: boolean;
};

export function dashboardChartsQuery(orgId: string | undefined, months = 6) {
  return {
    queryKey: ["dashboard-charts", orgId, months] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<DashboardCharts> => {
      const { data, error } = await supabase.rpc("dashboard_charts", {
        _org: orgId!,
        _months: months,
      });
      if (error) throw error;
      return data as unknown as DashboardCharts;
    },
  };
}
