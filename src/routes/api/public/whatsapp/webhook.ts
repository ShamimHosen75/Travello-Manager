import { createFileRoute } from "@tanstack/react-router";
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

export const Route = createFileRoute("/api/public/whatsapp/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env["WHATSAPP_API_KEY"];
        if (!secret) return new Response("WhatsApp is not connected", { status: 503 });

        let payload: WhatsAppPayload;
        try {
          ({ payload } = (await verifyWebhookRequest({
            req: request,
            secret,
            maxBodyBytes: 4 * 1024 * 1024,
          })) as { payload: WhatsAppPayload });
        } catch (error) {
          if (error instanceof WebhookError) return new Response("Unauthorized", { status: 401 });
          throw error;
        }

        const { recordDelivery, resolveOrgForProvider, upsertLead } = await import(
          "@/lib/marketing.server"
        );

        const deliveryId = request.headers.get("X-Lovable-Delivery");
        const event = request.headers.get("X-Lovable-Event");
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
