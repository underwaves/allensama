export async function onRequestGet(context) {
  try {
    if (context.env && context.env.ALLENSAMA_KV) {
      const stored = await context.env.ALLENSAMA_KV.get("allensama_site_data");
      if (stored) {
        return new Response(stored, {
          headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
            "Cache-Control": "no-cache, no-store, must-revalidate"
          }
        });
      }
    }
    return new Response(JSON.stringify({ exists: false }), {
      headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" }
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
}

export async function onRequestPost(context) {
  try {
    const body = await context.request.json();
    if (!context.env || !context.env.ALLENSAMA_KV) {
      return new Response(JSON.stringify({ error: "KV not bound" }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
    await context.env.ALLENSAMA_KV.put("allensama_site_data", JSON.stringify(body));
    return new Response(JSON.stringify({ success: true }), {
      headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" }
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    }
  });
}
