<?php

use App\Http\Controllers\ChikataAdminController;
use App\Http\Controllers\ChikataBroadcastAuthController;
use App\Http\Controllers\ChikataController;
use App\Http\Middleware\EnsureChikataAdmin;
use Illuminate\Support\Facades\Route;

Route::get('/', [ChikataController::class, 'index'])->name('home');
Route::get('/sitemap.xml', [ChikataController::class, 'sitemap'])->name('sitemap');

Route::prefix('chikata')
    ->name('chikata.')
    ->middleware(['chikata.not-banned'])
    ->group(function (): void {
        Route::post('/session', [ChikataController::class, 'register'])
            ->middleware('throttle:chikata-session')
            ->name('session');

        Route::get('/ice-servers', [ChikataController::class, 'iceServers'])
            ->middleware('throttle:chikata-session')
            ->name('ice-servers');

        Route::post('/queue/join', [ChikataController::class, 'join'])
            ->middleware('throttle:chikata-queue')
            ->name('queue.join');

        Route::post('/queue/leave', [ChikataController::class, 'leave'])
            ->middleware('throttle:chikata-queue')
            ->name('queue.leave');

        Route::post('/queue/heartbeat', [ChikataController::class, 'heartbeat'])
            ->middleware('throttle:chikata-heartbeat')
            ->name('queue.heartbeat');

        Route::post('/signal', [ChikataController::class, 'signal'])
            ->middleware('throttle:chikata-signal')
            ->name('signal');

        Route::get('/signal/{roomId}/{signalId}', [ChikataController::class, 'fetchSignal'])
            ->whereUuid(['roomId', 'signalId'])
            ->middleware('throttle:chikata-signal')
            ->name('signal.show');

        Route::post('/message', [ChikataController::class, 'message'])
            ->middleware('throttle:chikata-chat')
            ->name('message');

        Route::post('/report', [ChikataController::class, 'report'])
            ->middleware('throttle:chikata-report')
            ->name('report');

        Route::post('/game-event', [ChikataController::class, 'trackGame'])
            ->middleware('throttle:chikata-chat')
            ->name('game-event');

        Route::post('/translate', [ChikataController::class, 'translate'])
            ->middleware('throttle:chikata-chat')
            ->name('translate');

        Route::post('/broadcasting/auth', ChikataBroadcastAuthController::class)
            ->middleware('throttle:chikata-auth')
            ->name('broadcasting.auth');
    });

Route::prefix('admin')
    ->name('chikata.admin.')
    ->group(function (): void {
        Route::get('/', [ChikataAdminController::class, 'index'])->name('index');
        Route::post('/login', [ChikataAdminController::class, 'login'])
            ->middleware('throttle:6,1')
            ->name('login');

        Route::middleware([EnsureChikataAdmin::class])->group(function (): void {
            Route::post('/logout', [ChikataAdminController::class, 'logout'])->name('logout');
            Route::post('/ban', [ChikataAdminController::class, 'ban'])->name('ban');
            Route::post('/unban', [ChikataAdminController::class, 'unban'])->name('unban');
            Route::post('/reports/clear', [ChikataAdminController::class, 'clearReports'])->name('reports.clear');
            Route::post('/queue/clear', [ChikataAdminController::class, 'clearQueue'])->name('queue.clear');
            Route::post('/game-stats/reset', [ChikataAdminController::class, 'resetGameStats'])->name('game-stats.reset');
        });
    });

Route::middleware(['auth', 'verified'])->group(function () {
    Route::inertia('dashboard', 'dashboard')->name('dashboard');
});

require __DIR__.'/settings.php';
