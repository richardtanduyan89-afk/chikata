<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SecurityHeaders
{
    /**
     * Attach strict HTTP security headers to every web response.
     *
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        $response->headers->set('X-Frame-Options', 'DENY');
        $response->headers->set('X-Content-Type-Options', 'nosniff');
        $response->headers->set('Referrer-Policy', 'strict-origin-when-cross-origin');
        $response->headers->set('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=()');
        $response->headers->set('Content-Security-Policy', $this->buildCsp());

        if ($request->isSecure() || app()->isProduction()) {
            $response->headers->set(
                'Strict-Transport-Security',
                'max-age=31536000; includeSubDomains',
            );
        }

        return $response;
    }

    private function buildCsp(): string
    {
        $reverbHost = (string) config('broadcasting.connections.reverb.options.host', 'localhost');
        $reverbPort = (string) config('broadcasting.connections.reverb.options.port', '8080');
        $reverbScheme = (string) config('broadcasting.connections.reverb.options.scheme', 'http');
        $wsScheme = $reverbScheme === 'https' ? 'wss' : 'ws';

        $wsOrigin = "{$wsScheme}://{$reverbHost}:{$reverbPort}";

        $scriptSrc = ["'self'", "'unsafe-inline'"];
        $styleSrc = ["'self'", "'unsafe-inline'"];
        $connectSrc = [
            "'self'",
            $wsOrigin,
            'https://translate.googleapis.com',
            'https://api.mymemory.translated.net',
        ];

        if (config('broadcasting.default') === 'pusher') {
            $cluster = (string) config('broadcasting.connections.pusher.options.cluster', 'ap1');
            $connectSrc[] = "wss://ws-{$cluster}.pusher.com";
            $connectSrc[] = "https://sockjs-{$cluster}.pusher.com";
        }

        if (config('chikata.ga_measurement_id', '') !== '') {
            $scriptSrc[] = 'https://www.googletagmanager.com';
            $connectSrc[] = 'https://www.google-analytics.com';
            $connectSrc[] = 'https://*.google-analytics.com';
            $connectSrc[] = 'https://*.analytics.google.com';
        }

        if (config('chikata.cf_analytics_token', '') !== '') {
            $scriptSrc[] = 'https://static.cloudflareinsights.com';
            $connectSrc[] = 'https://cloudflareinsights.com';
        }

        if (app()->isLocal()) {
            $scriptSrc[] = 'http://localhost:5173';
            $scriptSrc[] = 'http://127.0.0.1:5173';
            $styleSrc[] = 'http://localhost:5173';
            $styleSrc[] = 'http://127.0.0.1:5173';
            $connectSrc[] = 'ws://localhost:5173';
            $connectSrc[] = 'ws://127.0.0.1:5173';
            $connectSrc[] = 'http://localhost:5173';
            $connectSrc[] = 'http://127.0.0.1:5173';
        }

        $directives = [
            "default-src 'self'",
            'base-uri \'self\'',
            "form-action 'self'",
            "frame-ancestors 'none'",
            "object-src 'none'",
            'script-src '.implode(' ', $scriptSrc),
            'style-src '.implode(' ', $styleSrc),
            "img-src 'self' data: blob:",
            "media-src 'self' blob:",
            "font-src 'self' data:",
            'connect-src '.implode(' ', $connectSrc),
        ];

        return implode('; ', $directives);
    }
}
