/**
 * Future-ready Web Push notification interface for PMS Academy.
 *
 * Intentionally ships with zero fake notifications, zero automatic permission prompts,
 * and zero unauthenticated backend endpoints. To enable real push notifications later:
 * 1. Generate a VAPID key pair and store the private key strictly server-side.
 * 2. Expose the public key via VITE_VAPID_PUBLIC_KEY (safe public key).
 * 3. Add authenticated, CSRF-protected backend routes (e.g. POST/DELETE /api/admin/push/subscriptions)
 *    to store encrypted/scoped PushSubscription records in PostgreSQL.
 * 4. Trigger notifications server-side (e.g. via `web-push`) and handle them in `/public/sw.js`.
 */

export type NotificationTopic = 'admissions' | 'courses' | 'announcements';

export interface PushNotificationState {
  supported: boolean;
  permission: NotificationPermission | 'unsupported';
  vapidConfigured: boolean;
}

export interface PushSubscriptionPayload {
  endpoint: string;
  expirationTime: number | null;
  keys: {
    p256dh: string;
    auth: string;
  };
  topics: NotificationTopic[];
}

export function getVapidPublicKey(): string | null {
  const key = import.meta.env.VITE_VAPID_PUBLIC_KEY;
  if (typeof key !== 'string') return null;
  const trimmed = key.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function getPushNotificationState(): PushNotificationState {
  if (
    typeof window === 'undefined' ||
    !('Notification' in window) ||
    !('serviceWorker' in navigator) ||
    !('PushManager' in window)
  ) {
    return {
      supported: false,
      permission: 'unsupported',
      vapidConfigured: Boolean(getVapidPublicKey()),
    };
  }

  return {
    supported: true,
    permission: Notification.permission,
    vapidConfigured: Boolean(getVapidPublicKey()),
  };
}

/**
 * Requests browser notification permission strictly from an explicit user gesture.
 * Never call automatically on page load.
 */
export async function requestPushPermission(): Promise<NotificationPermission | 'unsupported'> {
  const state = getPushNotificationState();
  if (!state.supported) {
    return 'unsupported';
  }
  return Notification.requestPermission();
}
