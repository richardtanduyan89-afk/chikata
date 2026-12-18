<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" @class(['dark' => ($appearance ?? 'system') == 'dark'])>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        @php
            $isPrivateRoute = request()->is('dashboard', 'settings*', 'login', 'register', 'forgot-password', 'reset-password*', 'two-factor-challenge*', 'user/*');
            $seoTitle = 'Chikata — Free Pinoy Random Video Chat & Mini-Games';
            $seoDescription = 'Tambay ug chika live sa Chikata! Free Pinoy random video chat with no sign-up, plus built-in Truth or Dare, Chess, Chase, Tic-Tac-Toe, Bato-Pik, and Duo Selfie.';
            $canonicalUrl = url()->current();
        @endphp
        <meta name="description" content="{{ $seoDescription }}">
        <meta name="keywords" content="Chikata, Pinoy random video chat, Omegle alternative Philippines, free video chat no login, Bisaya video chat, online tambayan, random video call games">
        <meta name="robots" content="{{ $isPrivateRoute ? 'noindex, nofollow' : 'index, follow, max-image-preview:large' }}">
        <meta name="theme-color" content="#0F7A4D">
        <link rel="canonical" href="{{ $canonicalUrl }}">

        {{-- Open Graph / Facebook / Messenger Preview --}}
        <meta property="og:type" content="website">
        <meta property="og:site_name" content="Chikata">
        <meta property="og:locale" content="en_PH">
        <meta property="og:url" content="{{ $canonicalUrl }}">
        <meta property="og:title" content="{{ $seoTitle }}">
        <meta property="og:description" content="{{ $seoDescription }}">

        {{-- Twitter / X Card --}}
        <meta name="twitter:card" content="summary">
        <meta name="twitter:title" content="{{ $seoTitle }}">
        <meta name="twitter:description" content="{{ $seoDescription }}">

        @if (! $isPrivateRoute)
            <script type="application/ld+json">
                {!! json_encode([
                    '@context' => 'https://schema.org',
                    '@type' => 'WebApplication',
                    'name' => 'Chikata',
                    'url' => rtrim(url('/'), '/').'/',
                    'applicationCategory' => 'SocialNetworkingApplication',
                    'operatingSystem' => 'Web',
                    'inLanguage' => ['en-PH', 'ceb', 'tl'],
                    'description' => $seoDescription,
                    'offers' => [
                        '@type' => 'Offer',
                        'price' => '0',
                        'priceCurrency' => 'PHP',
                    ],
                ], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) !!}
            </script>
        @endif

        {{-- Inline script to detect system dark mode preference and apply it immediately --}}
        <script>
            (function() {
                const appearance = '{{ $appearance ?? "system" }}';

                if (appearance === 'system') {
                    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

                    if (prefersDark) {
                        document.documentElement.classList.add('dark');
                    }
                }
            })();
        </script>

        {{-- Inline style to set the HTML background color based on our theme in app.css --}}
        <style>
            html {
                background-color: oklch(1 0 0);
            }

            html.dark {
                background-color: oklch(0.145 0 0);
            }
        </style>

        <link rel="icon" href="/favicon.svg?v=2" type="image/svg+xml">
        <link rel="shortcut icon" href="/favicon.svg?v=2" type="image/svg+xml">
        <link rel="apple-touch-icon" href="/favicon.svg?v=2">

        @fonts

        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
        <x-inertia::head>
            <title>{{ config('app.name', 'Chikata') }}</title>
        </x-inertia::head>

        @if (config('chikata.ga_measurement_id'))
            <script async src="https://www.googletagmanager.com/gtag/js?id={{ urlencode((string) config('chikata.ga_measurement_id')) }}"></script>
            <script>
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', @js((string) config('chikata.ga_measurement_id')));
            </script>
        @endif

        @if (config('chikata.cf_analytics_token'))
            <script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "{{ e((string) config('chikata.cf_analytics_token')) }}"}'></script>
        @endif
    </head>
    <body class="font-sans antialiased">
        <x-inertia::app />
    </body>
</html>
