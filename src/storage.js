// Storage helper: uses Google Sheets (via Apps Script) as the source of
// truth when a Cloud Sync URL is configured, with localStorage as an
// offline cache/fallback so the app still works if the network is down
// or no URL has been set up yet.
//
// Every cloud request includes the current user's Firebase ID token.
// The Apps Script backend verifies this token before touching the Sheet,
// so data can't be read or written by anyone who isn't actually logged in
// — even if they somehow find the Apps Script URL.
import { auth } from "./firebase.js";

const PREFIX = "rpd-invoice:";
const CONFIG_KEY = "rpd-cloud-url";

function getCloudUrl() {
  return localStorage.getItem(CONFIG_KEY) || "";
}

export function setCloudUrl(url) {
  localStorage.setItem(CONFIG_KEY, url.trim());
}

export function getCloudUrlValue() {
  return getCloudUrl();
}

async function getToken() {
  if (!auth.currentUser) return null;
  try {
    return await auth.currentUser.getIdToken();
  } catch {
    return null;
  }
}

export const storage = {
  async get(key) {
    const cloudUrl = getCloudUrl();
    const token = await getToken();
    if (cloudUrl && token) {
      try {
        const res = await fetch(`${cloudUrl}?action=get&key=${encodeURIComponent(key)}&idToken=${encodeURIComponent(token)}`);
        const data = await res.json();
        if (data.found) {
          localStorage.setItem(PREFIX + key, data.value); // keep local cache warm
          return { key, value: data.value };
        }
        return null;
      } catch {
        // network issue — fall through to local cache below
      }
    }
    const raw = localStorage.getItem(PREFIX + key);
    return raw === null ? null : { key, value: raw };
  },

  async set(key, value) {
    localStorage.setItem(PREFIX + key, value); // always cache locally first
    const cloudUrl = getCloudUrl();
    const token = await getToken();
    let cloudError = null;
    if (cloudUrl && token) {
      try {
        const res = await fetch(cloudUrl, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" }, // avoids CORS preflight
          body: JSON.stringify({ action: "set", key, value, idToken: token }),
        });
        const data = await res.json();
        if (data.error) cloudError = data.error;
      } catch (e) {
        cloudError = "network"; // request never reached / no response — e.g. blocked, offline, wrong URL
      }
    } else if (cloudUrl && !token) {
      cloudError = "not-logged-in";
    }
    return { key, value, cloudError };
  },

  async delete(key) {
    localStorage.removeItem(PREFIX + key);
    const cloudUrl = getCloudUrl();
    const token = await getToken();
    if (cloudUrl && token) {
      try {
        await fetch(cloudUrl, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ action: "delete", key, idToken: token }),
        });
      } catch {}
    }
    return { key, deleted: true };
  },

  async list(prefix = "") {
    const cloudUrl = getCloudUrl();
    const token = await getToken();
    if (cloudUrl && token) {
      try {
        const res = await fetch(`${cloudUrl}?action=list&prefix=${encodeURIComponent(prefix)}&idToken=${encodeURIComponent(token)}`);
        const data = await res.json();
        return { keys: data.keys || [] };
      } catch {
        // fall through to local
      }
    }
    const keys = Object.keys(localStorage)
      .filter((k) => k.startsWith(PREFIX + prefix))
      .map((k) => k.slice(PREFIX.length));
    return { keys };
  },
};
