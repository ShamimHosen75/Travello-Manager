import { supabase } from "@/integrations/supabase/client";

export type AccountType =
  "asset" | "liability" | "equity" | "revenue" | "cost_of_sales" | "expense";
export type FinancialAccountKind = "cash" | "bank" | "mobile";

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  asset: "Asset",
  liability: "Liability",
  equity: "Equity",
  revenue: "Sales",
  cost_of_sales: "Cost of sales",
  expense: "Expense",
};

export const FINANCIAL_KIND_LABELS: Record<FinancialAccountKind, string> = {
  cash: "Cash",
  bank: "Bank",
  mobile: "Mobile banking",
};

export type ChartAccountRow = {
  id: string;
  code: string;
  name: string;
  type: AccountType;
  parent_id: string | null;
  is_system: boolean;
  is_active: boolean;
};

export type FinancialAccountRow = {
  id: string;
  name: string;
  kind: FinancialAccountKind;
  account_id: string;
  bank_name: string | null;
  account_no: string | null;
  is_active: boolean;
  accounts?: { code: string; name: string } | null;
};

export type MappingRow = { mapping_key: string; account_id: string };

export type MappingKey =
  | "ar"
  | "customer_advance"
  | "ap"
  | "supplier_advance"
  | "tax"
  | "revenue_ticket"
  | "revenue_visa"
  | "revenue_package"
  | "revenue_other"
  | "cos_ticket"
  | "cos_visa"
  | "cos_package"
  | "cos_other";

type MappingSpec = {
  key: MappingKey;
  label: string;
  help: string;
  types: AccountType[];
  fallbackCode: string;
};

export const MAPPING_GROUPS: { title: string; description: string; items: MappingSpec[] }[] = [
  {
    title: "Sales accounts",
    description: "Where an invoice puts the money it earns, by kind of line.",
    items: [
      {
        key: "revenue_ticket",
        label: "Air ticket sales",
        help: "Used for ticket lines on invoices.",
        types: ["revenue"],
        fallbackCode: "4100",
      },
      {
        key: "revenue_visa",
        label: "Visa sales",
        help: "Used for visa lines on invoices.",
        types: ["revenue"],
        fallbackCode: "4200",
      },
      {
        key: "revenue_package",
        label: "Package sales",
        help: "Used for tour package lines on invoices.",
        types: ["revenue"],
        fallbackCode: "4300",
      },
      {
        key: "revenue_other",
        label: "Other sales",
        help: "Used for any other invoice line.",
        types: ["revenue"],
        fallbackCode: "4900",
      },
    ],
  },
  {
    title: "Cost accounts",
    description: "Where a supplier bill puts the cost, by kind of line.",
    items: [
      {
        key: "cos_ticket",
        label: "Ticket cost",
        help: "Used for ticket lines on supplier bills.",
        types: ["cost_of_sales", "expense"],
        fallbackCode: "5100",
      },
      {
        key: "cos_visa",
        label: "Visa cost",
        help: "Used for visa lines on supplier bills.",
        types: ["cost_of_sales", "expense"],
        fallbackCode: "5200",
      },
      {
        key: "cos_package",
        label: "Package cost",
        help: "Used for package lines on supplier bills.",
        types: ["cost_of_sales", "expense"],
        fallbackCode: "5300",
      },
      {
        key: "cos_other",
        label: "Other cost",
        help: "Used for any other supplier bill line.",
        types: ["cost_of_sales", "expense"],
        fallbackCode: "6990",
      },
    ],
  },
  {
    title: "Client and supplier balances",
    description: "Where unpaid amounts and advances are kept.",
    items: [
      {
        key: "ar",
        label: "Client dues",
        help: "Debited when an invoice is posted, cleared when a receipt is allocated.",
        types: ["asset"],
        fallbackCode: "1400",
      },
      {
        key: "customer_advance",
        label: "Client advances",
        help: "Holds money received that is not yet applied to an invoice.",
        types: ["liability"],
        fallbackCode: "2300",
      },
      {
        key: "ap",
        label: "Supplier payable",
        help: "Credited when a supplier bill is posted, cleared when you pay.",
        types: ["liability"],
        fallbackCode: "2100",
      },
      {
        key: "supplier_advance",
        label: "Supplier advances",
        help: "Holds money paid to a supplier before a bill exists.",
        types: ["asset"],
        fallbackCode: "1500",
      },
      {
        key: "tax",
        label: "Tax payable",
        help: "Used for tax collected on invoices.",
        types: ["liability"],
        fallbackCode: "2200",
      },
    ],
  },
];

export const MAPPING_SPECS: MappingSpec[] = MAPPING_GROUPS.flatMap((g) => g.items);

export function chartAccountsQuery(orgId: string | undefined) {
  return {
    queryKey: ["chart-accounts", orgId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<ChartAccountRow[]> => {
      const { data, error } = await supabase
        .from("accounts")
        .select("id, code, name, type, parent_id, is_system, is_active")
        .eq("organization_id", orgId!)
        .order("code");
      if (error) throw error;
      return data as ChartAccountRow[];
    },
  };
}

export function accountMappingsQuery(orgId: string | undefined) {
  return {
    queryKey: ["account-mappings", orgId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<MappingRow[]> => {
      const { data, error } = await supabase
        .from("account_mappings")
        .select("mapping_key, account_id")
        .eq("organization_id", orgId!);
      if (error) throw error;
      return data as MappingRow[];
    },
  };
}

export function orgFinancialAccountsQuery(orgId: string | undefined) {
  return {
    queryKey: ["org-financial-accounts", orgId] as const,
    enabled: !!orgId,
    queryFn: async (): Promise<FinancialAccountRow[]> => {
      const { data, error } = await supabase
        .from("financial_accounts")
        .select(
          "id, name, kind, account_id, bank_name, account_no, is_active, accounts(code, name)",
        )
        .eq("organization_id", orgId!)
        .order("name");
      if (error) throw error;
      return data as unknown as FinancialAccountRow[];
    },
  };
}

export async function createAccount(input: {
  orgId: string;
  code: string;
  name: string;
  type: AccountType;
  parentId?: string;
}) {
  const { data, error } = await supabase.rpc("create_account", {
    _org: input.orgId,
    _code: input.code,
    _name: input.name,
    _type: input.type,
    ...(input.parentId ? { _parent_id: input.parentId } : {}),
  });
  if (error) throw error;
  return data as string;
}

export async function updateAccount(input: {
  orgId: string;
  accountId: string;
  name?: string;
  code?: string;
  parentId?: string;
  isActive?: boolean;
}) {
  const { data, error } = await supabase.rpc("update_account", {
    _org: input.orgId,
    _account_id: input.accountId,
    ...(input.name !== undefined ? { _name: input.name } : {}),
    ...(input.code !== undefined ? { _code: input.code } : {}),
    ...(input.parentId !== undefined ? { _parent_id: input.parentId } : {}),
    ...(input.isActive !== undefined ? { _is_active: input.isActive } : {}),
  });
  if (error) throw error;
  return data as string;
}

export async function setAccountMapping(input: {
  orgId: string;
  key: MappingKey;
  accountId: string;
}) {
  const { data, error } = await supabase.rpc("set_account_mapping", {
    _org: input.orgId,
    _key: input.key,
    _account_id: input.accountId,
  });
  if (error) throw error;
  return data as string;
}

export async function createFinancialAccount(input: {
  orgId: string;
  name: string;
  kind: FinancialAccountKind;
  accountId: string;
  bankName?: string;
  accountNo?: string;
}) {
  const { data, error } = await supabase.rpc("create_financial_account", {
    _org: input.orgId,
    _name: input.name,
    _kind: input.kind,
    _account_id: input.accountId,
    ...(input.bankName ? { _bank_name: input.bankName } : {}),
    ...(input.accountNo ? { _account_no: input.accountNo } : {}),
  });
  if (error) throw error;
  return data as string;
}

export async function updateFinancialAccount(input: {
  orgId: string;
  financialAccountId: string;
  name?: string;
  accountId?: string;
  bankName?: string;
  accountNo?: string;
  isActive?: boolean;
}) {
  const { data, error } = await supabase.rpc("update_financial_account", {
    _org: input.orgId,
    _financial_account_id: input.financialAccountId,
    ...(input.name !== undefined ? { _name: input.name } : {}),
    ...(input.accountId !== undefined ? { _account_id: input.accountId } : {}),
    ...(input.bankName !== undefined ? { _bank_name: input.bankName } : {}),
    ...(input.accountNo !== undefined ? { _account_no: input.accountNo } : {}),
    ...(input.isActive !== undefined ? { _is_active: input.isActive } : {}),
  });
  if (error) throw error;
  return data as string;
}
