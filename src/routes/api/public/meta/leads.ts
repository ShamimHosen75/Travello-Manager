import { createFileRoute } from "@tanstack/react-router";
import { createHmac, timingSafeEqual } from "crypto";

type MetaLeadEntry = {
  id?: string;
  time?: number;
  changes?: {
    field?: string;
    value?: {
      leadgen_id?: string;
      form_id?: string;
      form_name?: string;
      ad_id?: string;
      ad_name?: string;
      campaign_name?: string;
      created_time?: number;
      field_data?: { name?: string; values?: string[] }[];
    };
  }[];
};

function field(
  data: { name?: string; values?: string[] }[] | undefined,
  ...names: string[]
): string | null {
  for (const name of names) {
    const hit = data?.find((f) => f.name === name);
    if (hit?.values?.[0]) return hit.values[0];
  }
  return null;
}

export const Route = createFileRoute("/api/public/meta/leads")({
  server: {
    handlers: {
      // Meta calls this once when you save the webhook URL.
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const token = process.env["META_VERIFY_TOKEN"];
        if (!token) return new Response("Not configured", { status: 503 });
        if (
          url.searchParams.get("hub.mode") === "subscribe" &&
          url.searchParams.get("hub.verify_token") === token
        ) {
          return new Response(url.searchParams.get("hub.challenge") ?? "", { status: 200 });
        }
        return new Response("Forbidden", { status: 403 });
      },

      POST: async ({ request }) => {
        const appSecret = process.env["META_APP_SECRET"];
        if (!appSecret) return new Response("Not configured", { status: 503 });

        const body = await request.text();
        const header = request.headers.get("x-hub-signature-256") ?? "";
        const expected = `sha256=${createHmac("sha256", appSecret).update(body).digest("hex")}`;
        const got = Buffer.from(header);
        const want = Buffer.from(expected);
        if (got.length !== want.length || !timingSafeEqual(got, want)) {
          return new Response("Invalid signature", { status: 401 });
        }

        const payload = JSON.parse(body) as { object?: string; entry?: MetaLeadEntry[] };
        const { recordDelivery, resolveOrgForProvider, upsertLead } = await import(
          "@/lib/marketing.server"
        );

        const orgId =
          (await resolveOrgForProvider("meta_leads")) ?? (await resolveOrgForProvider("meta_ads"));

        const stored = await recordDelivery({
          provider: "meta_leads",
          deliveryId: request.headers.get("x-hub-signature-256"),
          event: payload.object ?? "page",
          payload,
          organizationId: orgId,
        });
        if (stored === "duplicate") return Response.json({ ok: true });

        if (orgId) {
          for (const entry of payload.entry ?? []) {
            for (const change of entry.changes ?? []) {
              const v = change.value;
              if (!v?.leadgen_id) continue;
              await upsertLead({
                organizationId: orgId,
                source: "meta_leads",
                externalId: v.leadgen_id,
                fullName: field(v.field_data, "full_name", "first_name", "name"),
                phone: field(v.field_data, "phone_number", "phone"),
                email: field(v.field_data, "email"),
                campaignName: v.campaign_name ?? null,
                adName: v.ad_name ?? null,
                formName: v.form_name ?? null,
                raw: v,
                ...(v.created_time
                  ? { receivedAt: new Date(v.created_time * 1000).toISOString() }
                  : {}),
              });
            }
          }
        }

        return Response.json({ ok: true });
      },
    },
  },
});
