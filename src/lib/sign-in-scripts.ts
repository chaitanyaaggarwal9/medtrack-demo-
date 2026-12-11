/**
 * The two official scripts the login page needs, loaded only on that page.
 * Neither is an npm package: Google and Cloudflare serve them themselves.
 */
export const GOOGLE_SCRIPT = 'https://accounts.google.com/gsi/client';
export const TURNSTILE_SCRIPT =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

/** The small part of Google Identity Services we use. */
export type GoogleIdentity = {
  accounts: {
    id: {
      initialize(options: {
        client_id: string;
        callback: (response: { credential?: string }) => void;
        ux_mode?: 'popup';
      }): void;
      renderButton(
        parent: HTMLElement,
        options: {
          type?: 'standard';
          theme?: 'outline' | 'filled_blue';
          size?: 'large';
          text?: 'signin_with';
          shape?: 'rectangular' | 'pill';
          width?: number;
        },
      ): void;
    };
  };
};

/** The small part of Cloudflare Turnstile we use. */
export type Turnstile = {
  render(
    parent: HTMLElement,
    options: {
      sitekey: string;
      callback: (token: string) => void;
      'expired-callback'?: () => void;
      'error-callback'?: () => void;
      theme?: 'auto';
      language?: string;
    },
  ): string;
  reset(widgetId?: string): void;
  remove(widgetId?: string): void;
};

declare global {
  interface Window {
    google?: GoogleIdentity;
    turnstile?: Turnstile;
  }
}

const loading = new Map<string, Promise<void>>();

/** Adds a <script> once and resolves when it has loaded. */
export function loadScript(src: string): Promise<void> {
  const existing = loading.get(src);
  if (existing) return existing;
  const promise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      loading.delete(src);
      script.remove();
      reject(new Error('script failed to load'));
    };
    document.head.append(script);
  });
  loading.set(src, promise);
  return promise;
}
