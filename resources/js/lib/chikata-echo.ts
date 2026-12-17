import Echo from 'laravel-echo';
import Pusher from 'pusher-js';
import ChikataBroadcastAuthController from '@/actions/App/Http/Controllers/ChikataBroadcastAuthController';

declare global {
    interface Window {
        Pusher: typeof Pusher;
    }
}

window.Pusher = Pusher;

export type ChikataEcho = Echo<'reverb'> | Echo<'pusher'>;

export interface BroadcastClientConfig {
    broadcaster: 'reverb' | 'pusher';
    key: string;
    cluster?: string;
    wsHost?: string;
    wsPort?: number;
    wsScheme?: string;
}

export function getXsrfToken(): string {
    const match = document.cookie
        .split('; ')
        .find((row) => row.startsWith('XSRF-TOKEN='));

    return match ? decodeURIComponent(match.split('=')[1] ?? '') : '';
}

export async function chikataPost<TResponse>(
    url: string,
    payload: Record<string, unknown>,
    options?: { keepalive?: boolean },
): Promise<TResponse> {
    const response = await fetch(url, {
        method: 'POST',
        credentials: 'same-origin',
        keepalive: options?.keepalive ?? false,
        headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            'X-XSRF-TOKEN': getXsrfToken(),
            'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify(payload),
    });

    if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}));
        const message =
            typeof errorBody.message === 'string'
                ? errorBody.message
                : `Request failed with status ${response.status}`;
        throw new Error(message);
    }

    return (await response.json()) as TResponse;
}

export async function chikataGet<TResponse>(
    url: string,
    peerId: string,
    peerToken: string,
): Promise<TResponse> {
    const response = await fetch(url, {
        method: 'GET',
        credentials: 'same-origin',
        headers: {
            Accept: 'application/json',
            'X-Peer-Id': peerId,
            'X-Peer-Token': peerToken,
            'X-Requested-With': 'XMLHttpRequest',
        },
    });

    if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}));
        const message =
            typeof errorBody.message === 'string'
                ? errorBody.message
                : `Request failed with status ${response.status}`;
        throw new Error(message);
    }

    return (await response.json()) as TResponse;
}

export function createChikataEcho(
    peerId: string,
    peerToken: string,
    runtimeConfig?: BroadcastClientConfig,
): ChikataEcho {
    const authConfig = {
        authEndpoint: ChikataBroadcastAuthController.url(),
        auth: {
            headers: {
                'X-Peer-Id': peerId,
                'X-Peer-Token': peerToken,
                'X-XSRF-TOKEN': getXsrfToken(),
                'X-Requested-With': 'XMLHttpRequest',
            },
        },
    };

    const broadcaster =
        runtimeConfig?.broadcaster ??
        import.meta.env.VITE_BROADCAST_CONNECTION ??
        'reverb';

    if (broadcaster === 'pusher') {
        return new Echo({
            broadcaster: 'pusher',
            key: runtimeConfig?.key || import.meta.env.VITE_PUSHER_APP_KEY,
            cluster:
                runtimeConfig?.cluster ||
                import.meta.env.VITE_PUSHER_APP_CLUSTER ||
                'ap1',
            forceTLS: true,
            ...authConfig,
        });
    }

    const scheme =
        runtimeConfig?.wsScheme ?? import.meta.env.VITE_REVERB_SCHEME ?? 'http';
    const port = Number(
        runtimeConfig?.wsPort ?? import.meta.env.VITE_REVERB_PORT ?? 8080,
    );

    return new Echo({
        broadcaster: 'reverb',
        key: runtimeConfig?.key || import.meta.env.VITE_REVERB_APP_KEY,
        wsHost:
            runtimeConfig?.wsHost ||
            import.meta.env.VITE_REVERB_HOST ||
            window.location.hostname,
        wsPort: port,
        wssPort: port,
        forceTLS: scheme === 'https',
        enabledTransports: ['ws', 'wss'],
        ...authConfig,
    });
}
