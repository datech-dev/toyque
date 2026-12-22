# Delhivery B2C Webhook (Scan Push) Integration Specification — Toyque

Please configure the **Scan Push / Tracking Webhook** for our Delhivery B2C account using the details below.

---

## 1. Account & Pickup Details
* **Brand / Channel Name**: Toyque
* **Pickup Warehouse Name**: `Toyque`
* **Environment**: Production

---

## 2. Webhook Endpoint Configuration
* **Webhook URL**: `https://toyque.com/api/webhooks/delhivery`
* **HTTP Method**: `POST`
* **Content-Type**: `application/json`
* **Response Time SLA**: `<= 500 ms`
* **Trigger Events**: All shipment scan updates (Manifested, Picked Up, In Transit, Dispatched, Out for Delivery, Delivered, Pending / Undelivered, RTO Initiated, RTO In Transit, RTO Delivered, Cancelled)

---

## 3. Request Headers
Please include the following headers on every webhook `POST` request:

```json
{
  "Content-Type": "application/json",
  "Accept": "application/json",
  "Authorization": "Bearer <REPLACE_WITH_SHARED_SECRET>"
}
```

> *Note: We can alternatively accept the shared secret in `x-delhivery-signature`, `x-webhook-signature`, or `token` headers, or an HMAC-SHA256 hex signature of the raw request body in `x-delhivery-signature`.*

---

## 4. Expected Request Payload (Default Delhivery Format)
```json
{
  "Shipment": {
    "Status": {
      "Status": "In Transit",
      "StatusDateTime": "2026-12-22T10:00:00.000",
      "StatusType": "UD",
      "StatusLocation": "Salem Hub",
      "Instructions": "Departed hub"
    },
    "PickUpDate": "2026-12-22T08:30:00.000",
    "NSLCode": "X-PIOM",
    "Sortcode": "MAA/CHE",
    "ReferenceNo": "TQ-ORD-00001",
    "AWB": "1234567890123"
  }
}
```

*No customer PII (phone number, name, or address) is required in the payload.*

---

## 5. Expected Responses from Our Server

| Scenario | HTTP Status | Response Body |
| :--- | :--- | :--- |
| Valid event processed | `200 OK` | `{"status":"ok","orderNumber":"TQ-ORD-00001","updatedStatus":"DISPATCHED"}` |
| Duplicate event (idempotent retry) | `200 OK` | `{"status":"ok","duplicate":true}` |
| Unknown AWB / ReferenceNo | `200 OK` | `{"status":"ok","ignored":true,"reason":"Order not found"}` |
| Invalid or missing auth header (when secret is configured) | `401 Unauthorized` | `{"error":"Invalid Delhivery webhook signature"}` |
| Malformed JSON body | `400 Bad Request` | `{"status":"error","message":"..."}` |

---

## 6. Sample cURL for Verification
```bash
curl -X POST "https://toyque.com/api/webhooks/delhivery" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -H "Authorization: Bearer <REPLACE_WITH_SHARED_SECRET>" \
  -d '{
    "Shipment": {
      "Status": {
        "Status": "In Transit",
        "StatusDateTime": "2026-12-22T10:00:00.000",
        "StatusType": "UD",
        "StatusLocation": "Salem Hub",
        "Instructions": "Departed hub"
      },
      "ReferenceNo": "TQ-ORD-00001",
      "AWB": "1234567890123"
    }
  }'
```

---

## 7. Before Sending to Delhivery
1. Generate a shared secret and set it as `DELHIVERY_WEBHOOK_SECRET` in `/var/www/toyque/.env` (or in **Dashboard → Settings → Integrations → Delhivery → Webhook Secret**), then restart `toyque-web`.
2. Replace `<REPLACE_WITH_SHARED_SECRET>` above with that secret before emailing/sharing securely with the Delhivery integration team.
3. Include **1–2 live AWB numbers** from your account so Delhivery can send a test scan push.
