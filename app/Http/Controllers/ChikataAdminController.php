<?php

namespace App\Http\Controllers;

use App\Services\MatchmakingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ChikataAdminController extends Controller
{
    public function __construct(public MatchmakingService $matchmaking) {}

    public function index(Request $request): Response
    {
        $configured = (string) config('chikata.admin_password', '') !== '';
        $authenticated = $configured && $request->session()->get('chikata_is_admin') === true;

        return Inertia::render('chikata-admin', [
            'configured' => $configured,
            'authenticated' => $authenticated,
            'snapshot' => $authenticated ? $this->matchmaking->getAdminSnapshot() : null,
            'flashStatus' => $request->session()->get('admin_status'),
        ]);
    }

    public function login(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'password' => ['required', 'string', 'max:200'],
        ]);

        $configuredPassword = (string) config('chikata.admin_password', '');

        if ($configuredPassword === '') {
            return back()->withErrors([
                'password' => 'Admin password is not configured in CHIKATA_ADMIN_PASSWORD.',
            ]);
        }

        if (! hash_equals($configuredPassword, $validated['password'])) {
            return back()->withErrors([
                'password' => 'Incorrect admin passcode.',
            ]);
        }

        $request->session()->regenerate();
        $request->session()->put('chikata_is_admin', true);

        return redirect()->route('chikata.admin.index')->with('admin_status', 'Welcome back, Admin!');
    }

    public function logout(Request $request): RedirectResponse
    {
        $request->session()->forget('chikata_is_admin');
        $request->session()->regenerateToken();

        return redirect()->route('chikata.admin.index')->with('admin_status', 'Signed out.');
    }

    public function ban(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'target' => ['required', 'string', 'min:3', 'max:100'],
            'nickname' => ['nullable', 'string', 'max:40'],
            'reason' => ['nullable', 'string', 'max:40'],
            'duration_hours' => ['required', 'integer', 'in:1,24,168,720'],
        ]);

        $this->matchmaking->banByIpOrHash(
            target: $validated['target'],
            reason: $validated['reason'] ?? 'manual',
            ttlSeconds: $validated['duration_hours'] * 3600,
            nickname: $validated['nickname'] ?? 'Manual Ban',
        );

        return redirect()->route('chikata.admin.index')->with('admin_status', 'User banned successfully.');
    }

    public function unban(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'ip_hash' => ['required', 'string', 'size:64'],
        ]);

        $this->matchmaking->unbanByIpHash($validated['ip_hash']);

        return redirect()->route('chikata.admin.index')->with('admin_status', 'User unbanned.');
    }

    public function clearReports(): RedirectResponse
    {
        $this->matchmaking->clearReports();

        return redirect()->route('chikata.admin.index')->with('admin_status', 'Report log cleared.');
    }

    public function clearQueue(): RedirectResponse
    {
        $this->matchmaking->clearQueue();

        return redirect()->route('chikata.admin.index')->with('admin_status', 'Waiting queue flushed.');
    }

    public function resetGameStats(): RedirectResponse
    {
        $this->matchmaking->resetGameStats();

        return redirect()->route('chikata.admin.index')->with('admin_status', 'Game analytics reset.');
    }
}
