// apps/api/src/services/push/expoClient.js
// Minimal client for Expo's push service: https://docs.expo.dev/push-notifications/sending-notifications/

export const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const BATCH_SIZE = 100; // Expo accepts at most 100 messages per request

function chunk(list, size) {
  const out = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

/**
 * Send messages ({ to, title, body, data, … }) in batches.
 * Returns { sent, invalidTokens } — tokens Expo says are no longer registered,
 * so the caller can delete them.
 */
export async function sendExpoPush(messages, { accessToken, fetchImpl = fetch } = {}) {
  const invalidTokens = new Set();
  let sent = 0;

  for (const batch of chunk(messages, BATCH_SIZE)) {
    const res = await fetchImpl(EXPO_PUSH_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
      },
      body: JSON.stringify(batch),
    });
    if (!res.ok) {
      throw new Error(`Expo push failed with HTTP ${res.status}`);
    }
    const { data: tickets = [] } = await res.json();

    tickets.forEach((ticket, i) => {
      if (ticket.status === 'ok') sent += 1;
      else if (ticket.details?.error === 'DeviceNotRegistered') invalidTokens.add(batch[i].to);
    });
  }

  return { sent, invalidTokens: [...invalidTokens] };
}
