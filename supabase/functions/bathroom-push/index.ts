import { createClient } from "npm:@supabase/supabase-js@2";
import { importPKCS8, SignJWT } from "npm:jose@5";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS", 
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
    const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const supabase = createClient(
      SUPABASE_URL,
      SUPABASE_ANON_KEY,
      {
        global: {
          headers: {
            Authorization: req.headers.get("Authorization") ?? "",
          },
        },
      }
    );

    const token = (req.headers.get("Authorization") || "")
      .replace("Bearer ", "");

    if (!token) {
      throw new Error("Authentication required");
    }

    const { data: userData, error: userError } =
      await supabase.auth.getUser(token);

    if (userError || !userData.user) {
      throw new Error("Invalid user session");
    }

    const body = await req.json();

    const title = String(body.title || "Smart PG TimeMate");
    const message = String(body.body || "Bathroom status updated");

    const PROJECT_ID = Deno.env.get("FIREBASE_PROJECT_ID")!;
    const CLIENT_EMAIL = Deno.env.get("FIREBASE_CLIENT_EMAIL")!;
    const PRIVATE_KEY = Deno.env.get("FIREBASE_PRIVATE_KEY")!
      .replace(/\\n/g, "\n");

    if (!PROJECT_ID || !CLIENT_EMAIL || !PRIVATE_KEY) {
      throw new Error("Firebase secrets are not configured");
    }

    const adminClient = createClient(
      SUPABASE_URL,
      SERVICE_ROLE_KEY
    );

    const { data: subscriptions, error: dbError } =
      await adminClient
        .from("push_subscriptions")
        .select("fcm_token");

    if (dbError) {
      throw dbError;
    }

    const tokens = (subscriptions || [])
      .map((item) => item.fcm_token)
      .filter((value) => typeof value === "string" && value.length > 0);

    if (tokens.length === 0) {
      return new Response(
        JSON.stringify({
          success: true,
          message: "No registered devices found",
        }),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    const privateKey = await importPKCS8(
      PRIVATE_KEY,
      "RS256"
    );

    const jwt = await new SignJWT({
      scope: "https://www.googleapis.com/auth/firebase.messaging",
    })
      .setProtectedHeader({ alg: "RS256", typ: "JWT" })
      .setIssuer(CLIENT_EMAIL)
      .setAudience("https://oauth2.googleapis.com/token")
      .setIssuedAt()
      .setExpirationTime("1h")
      .sign(privateKey);

    const oauthResponse = await fetch(
      "https://oauth2.googleapis.com/token",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
          assertion: jwt,
        }),
      }
    );

    const oauthData = await oauthResponse.json();

    if (!oauthResponse.ok) {
      throw new Error(
        oauthData.error_description || "Firebase authentication failed"
      );
    }

    const results = await Promise.all(
      tokens.map(async (fcmToken: string) => {
        const response = await fetch(
          `https://fcm.googleapis.com/v1/projects/${PROJECT_ID}/messages:send`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${oauthData.access_token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              message: {
                token: fcmToken,
                data: {
                  title: title,
                  body: message,
                },
                android: {
                  priority: "high",
                },
              },
            }),
          }
        );

        return {
          success: response.ok,
          result: await response.json(),
        };
      })
    );

    return new Response(
      JSON.stringify({
        success: true,
        sent: results.filter((item) => item.success).length,
        total: tokens.length,
        results,
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
      }),
      {
        status: 400,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});
