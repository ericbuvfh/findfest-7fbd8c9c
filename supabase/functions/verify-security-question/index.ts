import { createClient } from "https://esm.sh/@supabase/supabase-js@2.98.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

async function hashAnswer(userId: string, answer: string): Promise<string> {
  const normalized = answer.toLowerCase().trim();
  const data = new TextEncoder().encode(`${userId}:${normalized}`);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { action, email, user_id, new_password, answer, question } = await req.json();

    if (action === "setup") {
      // Authenticated user setting up their own security question
      const authHeader = req.headers.get("Authorization") ?? "";
      const token = authHeader.replace(/^Bearer\s+/i, "");
      if (!token) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const { data: userRes, error: userErr } = await supabaseAdmin.auth.getUser(token);
      if (userErr || !userRes?.user) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const uid = userRes.user.id;
      if (!question || !answer) {
        return new Response(JSON.stringify({ error: "Missing question or answer" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const hashed = await hashAnswer(uid, answer);
      const { error: upErr } = await supabaseAdmin.from("security_questions").upsert({
        user_id: uid, question, answer_hash: hashed,
      }, { onConflict: "user_id" });
      if (upErr) throw upErr;
      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "lookup") {
      // Find user by email
      const { data: userData, error: userError } = await supabaseAdmin.auth.admin.listUsers();
      if (userError) throw userError;

      const user = userData.users.find((u: any) => u.email === email);
      if (!user) {
        // Don't leak whether the email exists
        return new Response(JSON.stringify({ question: null }), {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: sq, error: sqError } = await supabaseAdmin
        .from("security_questions")
        .select("question, user_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (sqError || !sq) {
        return new Response(JSON.stringify({ question: null }), {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Never return the answer or its hash to the client
      return new Response(JSON.stringify({
        question: sq.question,
        user_id: sq.user_id,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "reset") {
      if (!user_id || !answer || !new_password) {
        return new Response(JSON.stringify({ error: "Missing fields" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (typeof new_password !== "string" || new_password.length < 6) {
        return new Response(JSON.stringify({ error: "Password too short" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      // Verify answer server-side
      const { data: sq } = await supabaseAdmin
        .from("security_questions")
        .select("answer_hash")
        .eq("user_id", user_id)
        .maybeSingle();

      if (!sq) {
        return new Response(JSON.stringify({ error: "Invalid security answer" }), {
          status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const provided = await hashAnswer(user_id, answer);
      const legacy = (answer as string).toLowerCase().trim();
      const ok = timingSafeEqual(sq.answer_hash, provided) || timingSafeEqual(sq.answer_hash, legacy);
      if (!ok) {
        return new Response(JSON.stringify({ error: "Invalid security answer" }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { error: resetError } = await supabaseAdmin.auth.admin.updateUserById(user_id, {
        password: new_password,
      });

      if (resetError) throw resetError;

      // Upgrade legacy plaintext to hashed
      await supabaseAdmin.from("security_questions").update({ answer_hash: provided }).eq("user_id", user_id);

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Invalid action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
