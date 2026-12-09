exports.handler = async (event) => {
  const reply = (statusCode, data) => ({
    statusCode,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    },
    body: JSON.stringify(data)
  });

  if (event.httpMethod !== "POST") {
    return reply(405, { error: "Method not allowed" });
  }

  try {
    const raw = event.isBase64Encoded
      ? Buffer.from(event.body || "", "base64").toString("utf8")
      : (event.body || "");

    if (!raw || Buffer.byteLength(raw, "utf8") > 16384) {
      return reply(400, { error: "Invalid request size" });
    }

    const payload = JSON.parse(raw);

    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return reply(400, { error: "Invalid JSON object" });
    }

    const token = payload.accessToken;

    if (typeof token !== "string" || !token.trim()) {
      return reply(400, { error: "Missing access token" });
    }

    const response = await fetch("https://api.minepi.com/v2/me", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token.trim()}`,
        Accept: "application/json"
      },
      signal: AbortSignal.timeout(12000)
    });

    if (response.status === 401 || response.status === 403) {
      return reply(401, {
        error: "Invalid or expired Pi access token"
      });
    }

    if (!response.ok) {
      return reply(502, {
        error: "Pi identity verification failed"
      });
    }

    const user = await response.json();
    const identity = user?.user || user;

    if (!identity || typeof identity !== "object") {
      return reply(502, { error: "Invalid Pi identity response" });
    }

    if (typeof identity.uid !== "string" || !identity.uid.trim()) {
      return reply(502, { error: "Invalid Pi identity response" });
    }

    return reply(200, {
      verified: true,
      uid: identity.uid,
      username: typeof identity.username === "string"
        ? identity.username
        : null
    });

  } catch (error) {
    if (error.name === "TimeoutError" || error.name === "AbortError") {
      return reply(504, { error: "Pi verification timed out" });
    }

    if (error instanceof SyntaxError) {
      return reply(400, { error: "Invalid verification request" });
    }

    return reply(503, {
      error: "Cannot connect to Pi verification service"
    });
  }
};
