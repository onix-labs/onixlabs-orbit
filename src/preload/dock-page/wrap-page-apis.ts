/**
 * Runs in a docked app's own world, before the site's scripts, through
 * `contextBridge.executeInMainWorld`. It is serialised, so it must not use anything from outside
 * itself. It replaces the APIs a site uses to tell its user something:
 *
 * - `Notification` and `ServiceWorkerRegistration.showNotification`, so Orbit shows the
 *   notification itself (and can count it, mute it, and bring the app forward when it is clicked);
 * - `navigator.setAppBadge` and `clearAppBadge`, which Electron does not support, so the site's
 *   unread count reaches the dock.
 *
 * Each report is sent as a `orbit-dock-page` event whose detail is JSON, because only primitive
 * values cross safely between the page's world and the preload's. Clicks come back as
 * `orbit-dock-page-click` events carrying the notification's id.
 */
export function wrapPageApis(): void {
  const report: (message: Readonly<Record<string, unknown>>) => void = (
    message: Readonly<Record<string, unknown>>,
  ): void => {
    window.dispatchEvent(new CustomEvent<string>('orbit-dock-page', { detail: JSON.stringify(message) }));
  };
  let counter: number = 0;
  const nextId: () => string = (): string => {
    counter++;
    return `n-${String(counter)}-${Math.random().toString(36).slice(2, 8)}`;
  };
  const shown: Map<string, OrbitNotification> = new Map<string, OrbitNotification>();

  // Mirrors the parts of Notification sites use; the system notification itself is Orbit's.
  class OrbitNotification extends EventTarget {
    public static readonly maxActions: number = 0;
    public static readonly permission: NotificationPermission = 'granted';

    public onclick: ((event: Event) => unknown) | null = null;
    public onclose: ((event: Event) => unknown) | null = null;
    public onerror: ((event: Event) => unknown) | null = null;
    public onshow: ((event: Event) => unknown) | null = null;
    public readonly title: string;
    public readonly body: string;
    public readonly tag: string;
    public readonly icon: string;
    public readonly lang: string;
    public readonly dir: NotificationDirection;
    public readonly silent: boolean;
    public readonly requireInteraction: boolean;
    public readonly data: unknown;
    public readonly timestamp: number = Date.now();

    private readonly id: string = nextId();

    public constructor(title: string, options: NotificationOptions = {}) {
      super();
      this.title = title;
      this.body = options.body ?? '';
      this.tag = options.tag ?? '';
      this.icon = options.icon ?? '';
      this.lang = options.lang ?? '';
      this.dir = options.dir ?? 'auto';
      this.silent = options.silent ?? false;
      this.requireInteraction = options.requireInteraction ?? false;
      this.data = options.data;
      shown.set(this.id, this);
      report({ kind: 'notification', id: this.id, title: this.title, body: this.body, isSilent: this.silent });
      setTimeout((): void => {
        this.fire('show', this.onshow);
      }, 0);
    }

    public static async requestPermission(
      callback?: (permission: NotificationPermission) => void,
    ): Promise<NotificationPermission> {
      callback?.('granted');
      return Promise.resolve('granted');
    }

    public close(): void {
      if (shown.delete(this.id)) {
        this.fire('close', this.onclose);
      }
    }

    public click(): void {
      this.fire('click', this.onclick);
    }

    private fire(type: string, handler: ((event: Event) => unknown) | null): void {
      const event: Event = new Event(type);
      this.dispatchEvent(event);
      handler?.call(this, event);
    }
  }

  window.addEventListener('orbit-dock-page-click', (event: Event): void => {
    const id: unknown = event instanceof CustomEvent ? event.detail : undefined;
    const notification: OrbitNotification | undefined = typeof id === 'string' ? shown.get(id) : undefined;
    if (notification !== undefined) {
      window.focus();
      notification.click();
    }
  });
  Object.defineProperty(window, 'Notification', { value: OrbitNotification, writable: true, configurable: true });

  if (typeof ServiceWorkerRegistration !== 'undefined') {
    Object.defineProperty(ServiceWorkerRegistration.prototype, 'showNotification', {
      value: async (title: string, options: NotificationOptions = {}): Promise<void> => {
        report({
          kind: 'notification',
          id: nextId(),
          title,
          body: options.body ?? '',
          isSilent: options.silent ?? false,
        });
        return Promise.resolve();
      },
      writable: true,
      configurable: true,
    });
  }

  Object.defineProperty(navigator, 'setAppBadge', {
    value: async (contents?: number): Promise<void> => {
      report({ kind: 'badge', count: contents ?? null });
      return Promise.resolve();
    },
    writable: true,
    configurable: true,
  });
  Object.defineProperty(navigator, 'clearAppBadge', {
    value: async (): Promise<void> => {
      report({ kind: 'badge', count: 0 });
      return Promise.resolve();
    },
    writable: true,
    configurable: true,
  });
}
