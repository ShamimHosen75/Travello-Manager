import { createFileRoute } from "@tanstack/react-router";
import { createHmac, timingSafeEqual } from "crypto";
import { WebhookError, verifyWebhookRequest } from "@lovable.dev/webhooks-js";

type WhatsAppPayload = {
  entry?: {
    changes?: {
      value?: {
        contacts?: { wa_id?: string; profile?: { name?: string } }[];
        messages?: {
          id?: string;
          from?: string;
          timestamp?: string;
          type?: string;
          text?: { body?: string };
        }[];
      };
    }[];
  }[];
};

const MAX_BODY_BYTES = 4 * 1024 * 1024;

/** Meta signs WhatsApp Cloud API deliveries with HMAC-SHA256 of the raw body. */
function validMetaSignature(body: string, header: string, appSecret: string): boolean {
  const expected = `sha256=${createHmac("sha256", appSecret).update(body).digest("hex")}`;
  const got = Buffer.from(header);
  const want = Buffer.from(expected);
  return got.length === want.length && timingSafeEqual(got, want);
}

/**
 * Two delivery modes:
 * - Direct from Meta's WhatsApp Cloud API (self-hosted): needs WHATSAPP_APP_SECRET
 *   and WHATSAPP_VERIFY_TOKEN; requests carry X-Hub-Signature-256.
 * - Through the Lovable WhatsApp connector: needs WHATSAPP_API_KEY.
 */
export const Route = createFileRoute("/api/public/whatsapp/webhook")({
  server: {
    handlers: {
      // Meta calls this once when you save the webhook URL (direct mode only).
      GET: async ({ request }) => {
        const token = process.env["WHATSAPP_VERIFY_TOKEN"];
        if (!token) return new Response("Not configured", { status: 503 });
        const url = new URL(request.url);
        if (
          url.searchParams.get("hub.mode") === "subscribe" &&
          url.searchParams.get("hub.verify_token") === token
        ) {
          return new Response(url.searchParams.get("hub.challenge") ?? "", { status: 200 });
        }
        return new Response("Forbidden", { status: 403 });
      },

      POST: async ({ request }) => {
        const appSecret = process.env["WHATSAPP_APP_SECRET"];
        const lovableSecret = process.env["WHATSAPP_API_KEY"];
        const metaSignature = request.headers.get("x-hub-signature-256");

        let payload: WhatsAppPayload;
        let deliveryId: string | null;
        let event: string | null;

        if (appSecret && metaSignature) {
          const body = await request.text();
          if (body.length > MAX_BODY_BYTES) return new Response("Too large", { status: 413 });
          if (!validMetaSignature(body, metaSignature, appSecret)) {
            return new Response("Invalid signature", { status: 401 });
          }
          payload = JSON.parse(body) as WhatsAppPayload;
          deliveryId = metaSignature;
          event = "messages";
        } else if (lovableSecret) {
          try {
            ({ payload } = (await verifyWebhookRequest({
              req: request,
              secret: lovableSecret,
              maxBodyBytes: MAX_BODY_BYTES,
            })) as { payload: WhatsAppPayload });
          } catch (error) {
            if (error instanceof WebhookError) return new Response("Unauthorized", { status: 401 });
            throw error;
          }
          deliveryId = request.headers.get("X-Lovable-Delivery");
          event = request.headers.get("X-Lovable-Event");
        } else if (appSecret) {
          return new Response("Missing signature", { status: 401 });
        } else {
          return new Response("WhatsApp is not connected", { status: 503 });
        }

        const { recordDelivery, resolveOrgForProvider, upsertLead } =
          await import("@/lib/marketing.server");

        const orgId = await resolveOrgForProvider("whatsapp");

        const stored = await recordDelivery({
          provider: "whatsapp",
          deliveryId,
          event,
          payload,
          organizationId: orgId,
        });
        if (stored === "duplicate") return Response.json({ ok: true });

        if (orgId) {
          const value = payload.entry?.[0]?.changes?.[0]?.value;
          const contacts = value?.contacts ?? [];
          for (const message of value?.messages ?? []) {
            if (!message.from) continue;
            const contact = contacts.find((c) => c.wa_id === message.from);
            await upsertLead({
              organizationId: orgId,
              source: "whatsapp",
              externalId: message.id ?? null,
              fullName: contact?.profile?.name ?? null,
              phone: `+${message.from}`,
              message: message.text?.body ?? `(${message.type ?? "message"})`,
              raw: message,
              ...(message.timestamp
                ? { receivedAt: new Date(Number(message.timestamp) * 1000).toISOString() }
                : {}),
            });
          }
        }

        return Response.json({ ok: true });
      },
    },
  },
});
