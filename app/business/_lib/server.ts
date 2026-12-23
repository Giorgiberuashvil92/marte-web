export const SESSION_COOKIE = "marte_business_session";

export const BACKEND_URL = (
  process.env.MARTE_BACKEND_URL ||
  "https://marte-backend-production-90ea2225.up.railway.app"
).replace(/\/+$/, "");
