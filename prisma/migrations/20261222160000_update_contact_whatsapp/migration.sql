-- Ensure contact_whatsapp setting uses the live business WhatsApp number
INSERT INTO "business_settings" ("id", "key", "value", "group", "updated_at")
VALUES ('bs_contact_whatsapp', 'contact_whatsapp', '917338877619', 'whatsapp', CURRENT_TIMESTAMP)
ON CONFLICT ("key") DO UPDATE
SET "value" = '917338877619',
    "updated_at" = CURRENT_TIMESTAMP;
