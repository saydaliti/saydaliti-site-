// صيدليتي — الموقع التسويقي: public settings only (no secret). The trial form posts to the Edge Function `lead`.
export const SUPABASE_URL = "https://jdyjgwotsayajmvnrqip.supabase.co";
export const FUNCTIONS_URL = `${SUPABASE_URL}/functions/v1`;
/** public by design: it only opens what the database lets anyone read (here: saydaliti_site_content()) */
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_DFN7Q8cV2__1ZmhULUN7BA_0A0o3YIp";
/** the videos the developer uploads (bucket «site») */
export const MEDIA_URL = `${SUPABASE_URL}/storage/v1/object/public/site`;
/** the only page that may show a preview of this one with unpublished text */
export const DEV_APP_ORIGIN = "https://dev.saydaliti.site";
/** sales / support number (WhatsApp + calls) */
export const SALES_PHONE = "01006986920";
