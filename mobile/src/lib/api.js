import { Platform } from "react-native";
import { authClient } from "./auth-client";
import { API_URL } from "./config";

/** Calls the expenses API as the signed-in user. */
export async function apiRequest(method, path, body) {
  const headers = {};
  if (body) headers["Content-Type"] = "application/json";
  // Phones have no cookie jar we can rely on, so the session is sent by hand.
  if (Platform.OS !== "web") headers.Cookie = await authClient.getCookie();

  let response;
  try {
    response = await fetch(`${API_URL}/api${path}`, {
      method,
      headers,
      credentials: Platform.OS === "web" ? "include" : "omit",
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Can't reach the server. Check your connection and try again");
  }

  const data = await response.json().catch(() => null);
  if (response.status === 401) await authClient.signOut().catch(() => {}); // the session ended
  if (!response.ok) throw new Error(data?.message || "Something went wrong. Try again");
  return data;
}
