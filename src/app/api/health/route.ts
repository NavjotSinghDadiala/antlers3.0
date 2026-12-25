import { apiSuccess } from "@/lib/api/response";
import { isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { isBrevoConfigured } from "@/lib/integrations/brevo";
import { isCloudinaryConfigured } from "@/lib/integrations/cloudinary";
import { isRedisConfigured } from "@/lib/integrations/redis";

export async function GET() {
  return apiSuccess(
    {
      status: "ok",
      app: "Antlers 3.0",
      timestamp: new Date().toISOString(),
      services: {
        firebaseAdmin: isFirebaseAdminConfigured(),
        cloudinary: isCloudinaryConfigured(),
        brevo: isBrevoConfigured(),
        upstashRedis: isRedisConfigured(),
      },
    },
    "Service healthy"
  );
}
