// ====================================================================
// Cloudflare Worker for Allensama Café
// Provides Static Assets, KV Data Sync, and Secure Server-Side Auth
// ====================================================================

// --- Cryptographic & Security Utilities ---
function randomHex(bytesCount = 32) {
  const bytes = new Uint8Array(bytesCount);
  crypto.getRandomValues(bytes);
  return Array.from(bytes).map(b => b.toString(16).padStart(2, "0")).join("");
}

async function sha256Hex(text) {
  const enc = new TextEncoder();
  const hashBuf = await crypto.subtle.digest("SHA-256", enc.encode(text));
  return Array.from(new Uint8Array(hashBuf)).map(b => b.toString(16).padStart(2, "0")).join("");
}

// Storage Keys & Constants
const AUTH_CONFIG_KEY = "admin_auth_config";
const SESSION_PREFIX = "session_";
const RATE_LIMIT_PREFIX = "rl_";
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 900;          // 15 minutes lockout
const SESSION_TTL_SECONDS = 86400 * 7; // 7 days valid session

// Helper to extract client IP address
function getClientIP(request) {
  return request.headers.get("cf-connecting-ip") ||
         request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
         "unknown_ip";
}

// Standard JSON response with security & CORS headers
function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      ...extraHeaders
    }
  });
}

// Get or seed initial auth configuration in KV
async function getOrInitAuthConfig(env) {
  if (!env.ALLENSAMA_KV) return null;
  const raw = await env.ALLENSAMA_KV.get(AUTH_CONFIG_KEY);
  if (raw) {
    try {
      return JSON.parse(raw);
    } catch (e) {}
  }

  // Initialize with initial hash if no configuration exists yet
  const initialSalt = randomHex(16);
  const initialHash = await sha256Hex(initialSalt + "1234");
  const initialConfig = {
    salt: initialSalt,
    hash: initialHash,
    createdAt: new Date().toISOString()
  };
  await env.ALLENSAMA_KV.put(AUTH_CONFIG_KEY, JSON.stringify(initialConfig));
  return initialConfig;
}

// Extract Bearer token from request
function getBearerToken(request) {
  const authHeader = request.headers.get("Authorization") || "";
  const match = authHeader.match(/^Bearer\s+([a-zA-Z0-9_-]+)$/i);
  return match ? match[1] : null;
}

// Verify session token
async function verifySessionToken(token, env) {
  if (!token || !env.ALLENSAMA_KV) return false;
  const session = await env.ALLENSAMA_KV.get(SESSION_PREFIX + token);
  return !!session;
}

// Check rate limit for IP
async function checkRateLimit(ip, env) {
  if (!env.ALLENSAMA_KV) return { allowed: true, attempts: 0 };
  const raw = await env.ALLENSAMA_KV.get(RATE_LIMIT_PREFIX + ip);
  if (!raw) return { allowed: true, attempts: 0 };
  try {
    const data = JSON.parse(raw);
    const now = Date.now();
    if (data.lockedUntil && data.lockedUntil > now) {
      const waitMinutes = Math.ceil((data.lockedUntil - now) / 60000);
      return { allowed: false, waitMinutes };
    }
    return { allowed: true, attempts: data.attempts || 0 };
  } catch (e) {
    return { allowed: true, attempts: 0 };
  }
}

// Record failed login attempt
async function recordFailedAttempt(ip, env) {
  if (!env.ALLENSAMA_KV) return { attempts: 1, locked: false };
  const raw = await env.ALLENSAMA_KV.get(RATE_LIMIT_PREFIX + ip);
  let attempts = 0;
  if (raw) {
    try {
      const data = JSON.parse(raw);
      attempts = data.attempts || 0;
    } catch (e) {}
  }
  attempts += 1;
  const now = Date.now();
  let lockedUntil = null;
  if (attempts >= MAX_FAILED_ATTEMPTS) {
    lockedUntil = now + (LOCKOUT_SECONDS * 1000);
  }
  await env.ALLENSAMA_KV.put(
    RATE_LIMIT_PREFIX + ip,
    JSON.stringify({ attempts, lockedUntil }),
    { expirationTtl: LOCKOUT_SECONDS }
  );
  return { attempts, locked: attempts >= MAX_FAILED_ATTEMPTS };
}

// Clear rate limit on successful login
async function clearRateLimit(ip, env) {
  if (!env.ALLENSAMA_KV) return;
  await env.ALLENSAMA_KV.delete(RATE_LIMIT_PREFIX + ip);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Global CORS preflight handler
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Authorization"
        }
      });
    }

    // ------------------------------------------------------------------
    // API: Authentication Routes (/api/auth/*)
    // ------------------------------------------------------------------

    // 1. POST /api/auth/login
    if (url.pathname === "/api/auth/login" && request.method === "POST") {
      try {
        const ip = getClientIP(request);
        const rate = await checkRateLimit(ip, env);
        if (!rate.allowed) {
          return jsonResponse({
            success: false,
            message: `กรอกรหัสผ่านไม่ถูกต้องเกินกำหนด เพื่อความปลอดภัย บัญชีถูกระงับชั่วคราว ${rate.waitMinutes} นาทีค่ะ`
          }, 429);
        }

        const body = await request.json().catch(() => ({}));
        const pin = String(body.pin || "").trim();
        if (!pin) {
          return jsonResponse({ success: false, message: "กรุณาระบุรหัส PIN ค่ะ" }, 400);
        }

        const authConfig = await getOrInitAuthConfig(env);
        if (!authConfig || !authConfig.salt || !authConfig.hash) {
          return jsonResponse({ success: false, message: "ระบบตรวจสอบสิทธิ์ยังไม่พร้อมใช้งาน" }, 500);
        }

        const inputHash = await sha256Hex(authConfig.salt + pin);
        if (inputHash !== authConfig.hash) {
          const rec = await recordFailedAttempt(ip, env);
          if (rec.locked) {
            return jsonResponse({
              success: false,
              message: "กรอกรหัสผิดเกิน 5 ครั้ง บัญชีถูกระงับชั่วคราว 15 นาที เพื่อความปลอดภัยค่ะ"
            }, 429);
          }
          const remaining = MAX_FAILED_ATTEMPTS - rec.attempts;
          return jsonResponse({
            success: false,
            message: `รหัส PIN ไม่ถูกต้องค่ะ (เหลือโอกาสลองอีก ${remaining} ครั้ง)`,
            remainingAttempts: remaining
          }, 401);
        }

        // Login Successful -> Clear rate limit & Generate Session
        await clearRateLimit(ip, env);
        const token = randomHex(32);
        if (env.ALLENSAMA_KV) {
          await env.ALLENSAMA_KV.put(
            SESSION_PREFIX + token,
            JSON.stringify({ ip, createdAt: Date.now() }),
            { expirationTtl: SESSION_TTL_SECONDS }
          );
        }

        return jsonResponse({
          success: true,
          token,
          message: "เข้าสู่ระบบสำเร็จแล้วค่ะ ✨"
        });
      } catch (err) {
        return jsonResponse({ success: false, error: err.message }, 500);
      }
    }

    // 2. GET /api/auth/verify
    if (url.pathname === "/api/auth/verify" && request.method === "GET") {
      const token = getBearerToken(request);
      const isValid = await verifySessionToken(token, env);
      if (isValid) {
        return jsonResponse({ authenticated: true });
      }
      return jsonResponse({ authenticated: false, message: "Session หมดอายุหรือไม่ถูกต้อง" }, 401);
    }

    // 3. POST /api/auth/logout
    if (url.pathname === "/api/auth/logout" && request.method === "POST") {
      const token = getBearerToken(request);
      if (token && env.ALLENSAMA_KV) {
        await env.ALLENSAMA_KV.delete(SESSION_PREFIX + token);
      }
      return jsonResponse({ success: true, message: "ออกจากระบบเรียบร้อยแล้วค่ะ" });
    }

    // 4. POST /api/auth/change-pin
    if (url.pathname === "/api/auth/change-pin" && request.method === "POST") {
      try {
        const token = getBearerToken(request);
        const isValid = await verifySessionToken(token, env);
        if (!isValid) {
          return jsonResponse({ success: false, message: "Unauthorized: กรุณาเข้าสู่ระบบก่อนค่ะ" }, 401);
        }

        const body = await request.json().catch(() => ({}));
        const oldPin = String(body.oldPin || "").trim();
        const newPin = String(body.newPin || "").trim();

        if (!newPin || !/^\d{4,8}$/.test(newPin)) {
          return jsonResponse({ success: false, message: "รหัส PIN ใหม่ต้องเป็นตัวเลขความยาว 4–8 หลักค่ะ" }, 400);
        }

        const authConfig = await getOrInitAuthConfig(env);
        const oldHash = await sha256Hex(authConfig.salt + oldPin);
        if (oldHash !== authConfig.hash) {
          return jsonResponse({ success: false, message: "รหัส PIN เดิมไม่ถูกต้องค่ะ" }, 400);
        }

        // Generate new salt and salted hash
        const newSalt = randomHex(16);
        const newHash = await sha256Hex(newSalt + newPin);
        const newConfig = {
          salt: newSalt,
          hash: newHash,
          updatedAt: new Date().toISOString()
        };
        await env.ALLENSAMA_KV.put(AUTH_CONFIG_KEY, JSON.stringify(newConfig));

        return jsonResponse({ success: true, message: "เปลี่ยนรหัส PIN สำเร็จเรียบร้อยแล้วค่ะ! 🔑" });
      } catch (err) {
        return jsonResponse({ success: false, error: err.message }, 500);
      }
    }

    // ------------------------------------------------------------------
    // Helper: Sanitize Storefront Data (Customer Privacy & Anti-Leak)
    // ------------------------------------------------------------------
    function sanitizeForStorefront(rawJson) {
      if (!rawJson) return rawJson;
      try {
        const obj = typeof rawJson === "string" ? JSON.parse(rawJson) : rawJson;

        // 1. Mask queue client names for public display (e.g. "คุณ V***")
        if (Array.isArray(obj.queue)) {
          obj.queue = obj.queue.map(q => {
            let name = String(q.clientName || "");
            if (name.startsWith("คุณ") && name.length > 4) {
              name = `${name.substring(0, 4)}***`;
            } else if (name.length > 2) {
              name = `${name.substring(0, 2)}***`;
            }
            return {
              ...q,
              clientName: name
            };
          });
        }

        // 2. Protect Customer Loyalty Cards: Strip private contacts and admin notes!
        if (Array.isArray(obj.loyaltyCards)) {
          obj.loyaltyCards = obj.loyaltyCards.map(c => ({
            id: c.id,
            customerName: c.customerName,
            stamps: c.stamps,
            rewardClaimed: c.rewardClaimed,
            updatedAt: c.updatedAt
          }));
        }

        return JSON.stringify(obj);
      } catch (e) {
        return rawJson;
      }
    }

    // ------------------------------------------------------------------
    // API Route: /api/admin/data (Protected full dataset for Admin only)
    // ------------------------------------------------------------------
    if (url.pathname === "/api/admin/data" && request.method === "GET") {
      try {
        const token = getBearerToken(request);
        const isValid = await verifySessionToken(token, env);
        if (!isValid) {
          return jsonResponse({ error: "Unauthorized: กรุณาเข้าสู่ระบบก่อนค่ะ" }, 401);
        }

        if (env.ALLENSAMA_KV) {
          const raw = await env.ALLENSAMA_KV.get("allensama_site_data");
          if (raw) {
            return new Response(raw, {
              headers: {
                "Content-Type": "application/json",
                "Access-Control-Allow-Origin": "*",
                "Cache-Control": "no-cache, no-store, must-revalidate"
              }
            });
          }
        }
        return jsonResponse({ exists: false });
      } catch (err) {
        return jsonResponse({ error: err.message }, 500);
      }
    }

    // ------------------------------------------------------------------
    // API Route: /api/data for Cloudflare KV Data Persistence
    // ------------------------------------------------------------------
    if (url.pathname === "/api/data") {
      // GET /api/data: Public read for storefront (Strictly Sanitized & Privacy-Safe)
      if (request.method === "GET") {
        try {
          if (env.ALLENSAMA_KV) {
            const raw = await env.ALLENSAMA_KV.get("allensama_site_data");
            if (raw) {
              const safeData = sanitizeForStorefront(raw);
              return new Response(safeData, {
                headers: {
                  "Content-Type": "application/json",
                  "Access-Control-Allow-Origin": "*",
                  "Cache-Control": "no-cache, no-store, must-revalidate"
                }
              });
            }
          }
          return jsonResponse({ exists: false });
        } catch (err) {
          return jsonResponse({ error: err.message }, 500);
        }
      }

      // POST /api/data: Strictly protected write operation (Admin token required)
      if (request.method === "POST") {
        try {
          const token = getBearerToken(request);
          const isValid = await verifySessionToken(token, env);
          if (!isValid) {
            return jsonResponse({ error: "Unauthorized: กรุณาเข้าสู่ระบบก่อนทำการบันทึกข้อมูล" }, 401);
          }

          const body = await request.json();
          if (env.ALLENSAMA_KV) {
            await env.ALLENSAMA_KV.put("allensama_site_data", JSON.stringify(body));
          }
          return jsonResponse({ success: true });
        } catch (err) {
          return jsonResponse({ error: err.message }, 500);
        }
      }
    }

    // Rewrite clean route /admin or /admin/ to /admin.html
    if (url.pathname === "/admin" || url.pathname === "/admin/") {
      url.pathname = "/admin.html";
      return env.ASSETS.fetch(new Request(url.toString(), request));
    }

    // Serve static assets (HTML, CSS, JS, Images, Icons)
    return env.ASSETS.fetch(request);
  }
};
