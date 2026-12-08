import { createSampleRecord } from "@/lib/mock/mock-store";
import { DEFAULT_GATEWAYS } from "@/lib/mock/settings.mock";
import type { ConnectionMode } from "@/lib/connection-mode";

export type GatewayId = "bkash" | "nagad" | "sslcommerz";

export const GATEWAYS: {
  id: GatewayId;
  name: string;
  description: string;
  merchantLabel: string;
  secrets: { id: string; label: string; hint: string }[];
}[] = [
  {
    id: "bkash",
    name: "bKash",
    description: "Clients pay invoices from their bKash wallet through the tokenized checkout.",
    merchantLabel: "Merchant username",
    secrets: [
      { id: "app_key", label: "App key", hint: "bKash merchant portal › Tokenized checkout." },
      { id: "app_secret", label: "App secret", hint: "Shown once when the app is created." },
    ],
  },
  {
    id: "nagad",
    name: "Nagad",
    description: "Nagad wallet payments for invoice links.",
    merchantLabel: "Merchant ID",
    secrets: [
      { id: "public_key", label: "Nagad public key", hint: "From the Nagad merchant panel." },
      {
        id: "private_key",
        label: "Merchant private key",
        hint: "Never share this outside Travello.",
      },
    ],
  },
  {
    id: "sslcommerz",
    name: "SSLCommerz",
    description: "Cards, internet banking and every wallet through one checkout page.",
    merchantLabel: "Store ID",
    secrets: [
      { id: "store_password", label: "Store password", hint: "SSLCommerz merchant panel › API." },
    ],
  },
];

export type GatewayConfig = { enabled: boolean; mode: ConnectionMode; merchantId: string };
export type GatewaySettings = Record<GatewayId, GatewayConfig>;

const store = createSampleRecord<GatewaySettings>("payment-gateways", () => DEFAULT_GATEWAYS);

export function gatewaySettingsQuery(orgId: string | undefined) {
  return {
    queryKey: ["payment-gateways", orgId] as const,
    enabled: !!orgId,
    queryFn: () => store.get(orgId!),
  };
}

export const saveGatewaySettings = (orgId: string, value: GatewaySettings) =>
  store.save(orgId, value);
