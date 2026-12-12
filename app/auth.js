const domain = process.env.NEXT_PUBLIC_COGNITO_DOMAIN;
const client = process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID;
const encode = (bytes) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
export async function login() {
  if (!domain?.startsWith("https://") || !client)
    throw Error("Cognito is not configured for this preview.");
  const verifier = encode(crypto.getRandomValues(new Uint8Array(48)));
  const state = crypto.randomUUID();
  sessionStorage.setItem("pkce", JSON.stringify({ verifier, state }));
  const code_challenge = encode(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)),
    ),
  );
  location.assign(
    domain +
      "/oauth2/authorize?" +
      new URLSearchParams({
        client_id: client,
        redirect_uri: location.origin + "/",
        response_type: "code",
        scope: "openid email profile",
        state,
        code_challenge,
        code_challenge_method: "S256",
      }),
  );
}
export async function callback() {
  const params = new URLSearchParams(location.search);
  const code = params.get("code");
  if (!code && !params.has("error")) return "";
  history.replaceState(null, "", "/");
  const stored = JSON.parse(sessionStorage.getItem("pkce") || "{}");
  sessionStorage.removeItem("pkce");
  if (!code || !stored.state || stored.state !== params.get("state"))
    throw Error("Login cancelled or expired.");
  const response = await fetch(domain + "/oauth2/token", {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: client,
      code,
      redirect_uri: location.origin + "/",
      code_verifier: stored.verifier,
    }),
  });
  if (!response.ok) throw Error("Please sign in again.");
  return (await response.json()).access_token;
}
export function logout() {
  location.assign(
    domain +
      "/logout?" +
      new URLSearchParams({
        client_id: client,
        logout_uri: location.origin + "/",
      }),
  );
}
export function staff(token) {
  if (!token) return false;
  const claims = JSON.parse(
    atob(token.split(".")[1].replaceAll("-", "+").replaceAll("_", "/")),
  );
  return [claims.roles, claims["cognito:groups"]]
    .flat()
    .some((x) => /^(ROLE_)?(ADMIN|STAFF)$/i.test(x));
}
