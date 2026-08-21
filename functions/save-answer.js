// Cloudflare Pages Function — POST /save-answer
// Receives one questionnaire answer and writes it to the subscriber's
// beehiiv custom field immediately, so partial completion still saves
// whatever was answered so far.

const PUBLICATION_ID = "pub_b4e5b3e3-e20b-42b9-b8f4-44da1b8298a6";

export async function onRequestPost(context) {
  const { request, env } = context;

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ success: false, error: "Invalid JSON body" }, 400);
  }

  const { sid, fieldName, value } = body;
  if (!sid || !fieldName || value === undefined) {
    return json(
      { success: false, error: "Missing required fields: sid, fieldName, value" },
      400
    );
  }

  const subscriptionId = sid.startsWith("sub_") ? sid : `sub_${sid}`;

  const beehiivResponse = await fetch(
    `https://api.beehiiv.com/v2/publications/${PUBLICATION_ID}/subscriptions/${subscriptionId}`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${env.BEEHIIV_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        custom_fields: [{ name: fieldName, value }],
      }),
    }
  );

  if (!beehiivResponse.ok) {
    const errorText = await beehiivResponse.text();
    return json(
      { success: false, error: `beehiiv API error: ${beehiivResponse.status} ${errorText}` },
      502
    );
  }

  return json({ success: true });
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
