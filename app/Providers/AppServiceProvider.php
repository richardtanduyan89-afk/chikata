<?php

namespace App\Providers;

use Carbon\CarbonImmutable;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();
        $this->configureRateLimiting();
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }

    /**
     * Configure rate limiters for Chikata matchmaking, chat, WebRTC signaling, and abuse reporting.
     */
    protected function configureRateLimiting(): void
    {
        RateLimiter::for('chikata-session', function (Request $request): Limit {
            return Limit::perMinute(10)->by((string) $request->ip());
        });

        RateLimiter::for('chikata-queue', function (Request $request): Limit {
            $key = $request->ip().'|'.$request->string('peer_id')->toString();

            return Limit::perMinute(10)->by($key);
        });

        RateLimiter::for('chikata-heartbeat', function (Request $request): Limit {
            $key = $request->ip().'|'.$request->string('peer_id')->toString();

            return Limit::perMinute(30)->by($key);
        });

        RateLimiter::for('chikata-chat', function (Request $request): Limit {
            $key = $request->ip().'|'.$request->string('peer_id')->toString();

            return Limit::perMinute(20)->by($key);
        });

        RateLimiter::for('chikata-signal', function (Request $request): Limit {
            $key = $request->ip().'|'.$request->string('peer_id')->toString();

            return Limit::perMinute(120)->by($key);
        });

        RateLimiter::for('chikata-report', function (Request $request): Limit {
            return Limit::perMinute(5)->by((string) $request->ip());
        });

        RateLimiter::for('chikata-auth', function (Request $request): Limit {
            return Limit::perMinute(30)->by((string) $request->ip());
        });
    }
}
