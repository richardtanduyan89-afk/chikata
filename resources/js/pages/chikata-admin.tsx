import { Head, router, useForm, usePoll } from '@inertiajs/react';
import {
    AlertTriangle,
    Ban,
    BarChart3,
    CheckCircle2,
    Lock,
    LogOut,
    RefreshCw,
    Shield,
    Trash2,
    Trophy,
    Unlock,
    Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
    ban as banAction,
    clearQueue as clearQueueAction,
    clearReports as clearReportsAction,
    login as loginAction,
    logout as logoutAction,
    resetGameStats as resetGameStatsAction,
    unban as unbanAction,
} from '@/actions/App/Http/Controllers/ChikataAdminController';

interface ActiveBan {
    ip_hash: string;
    nickname: string;
    reason: string;
    banned_at: number;
    expires_at: number;
}

interface ReportRecord {
    id: string;
    offender_nickname: string;
    reporter_nickname: string;
    offender_ip_hash: string;
    reason: string;
    auto_banned: boolean;
    reported_at: number;
}

interface GameStatItem {
    id: string;
    name: string;
    plays: number;
    percent: number;
}

interface AdminSnapshot {
    online_count: number;
    waiting_count: number;
    total_game_plays: number;
    game_stats: GameStatItem[];
    bans: ActiveBan[];
    reports: ReportRecord[];
}

interface ChikataAdminProps {
    configured: boolean;
    authenticated: boolean;
    snapshot: AdminSnapshot | null;
    flashStatus: string | null;
}

function formatTime(unixSeconds: number): string {
    return new Date(unixSeconds * 1000).toLocaleString('en-PH', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    });
}

function formatRemaining(expiresAt: number): string {
    const mins = Math.max(1, Math.round((expiresAt * 1000 - Date.now()) / 60000));
    if (mins < 60) {
        return `${mins}m left`;
    }
    const hrs = Math.round(mins / 60);
    if (hrs < 48) {
        return `${hrs}h left`;
    }
    return `${Math.round(hrs / 24)}d left`;
}

function LiveAdminPoller() {
    usePoll(5000, { only: ['snapshot'] });

    return (
        <span
            title="Auto-updates every 5 seconds (pauses when tab is hidden)"
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1A1D1A] bg-[#9BE7B8] px-2.5 py-1 text-[10px] font-black tracking-wide uppercase shadow-[2px_2px_0_#1A1D1A]"
        >
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#0F7A4D]" />
            <span>Live</span>
        </span>
    );
}

export default function ChikataAdmin({
    configured,
    authenticated,
    snapshot,
    flashStatus,
}: ChikataAdminProps) {
    const loginForm = useForm({ password: '' });
    const banForm = useForm({
        target: '',
        nickname: '',
        reason: 'inappropriate',
        duration_hours: 24,
    });
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [lastUpdated, setLastUpdated] = useState<string>(() =>
        new Date().toLocaleTimeString('en-PH', {
            hour: 'numeric',
            minute: '2-digit',
            second: '2-digit',
        }),
    );

    useEffect(() => {
        if (!snapshot) {
            return;
        }
        setLastUpdated(
            new Date().toLocaleTimeString('en-PH', {
                hour: 'numeric',
                minute: '2-digit',
                second: '2-digit',
            }),
        );
    }, [snapshot]);

    const handleRefresh = () => {
        if (isRefreshing) {
            return;
        }
        setIsRefreshing(true);
        router.reload({
            only: ['snapshot'],
            onFinish: () => {
                setIsRefreshing(false);
                setLastUpdated(
                    new Date().toLocaleTimeString('en-PH', {
                        hour: 'numeric',
                        minute: '2-digit',
                        second: '2-digit',
                    }),
                );
            },
        });
    };

    const handleLogin = (event: React.FormEvent) => {
        event.preventDefault();
        loginForm.post(loginAction.url(), {
            onSuccess: () => loginForm.reset('password'),
        });
    };

    const handleManualBan = (event: React.FormEvent) => {
        event.preventDefault();
        banForm.post(banAction.url(), {
            onSuccess: () => banForm.reset('target', 'nickname'),
        });
    };

    const handleQuickBan = (report: ReportRecord) => {
        router.post(banAction.url(), {
            target: report.offender_ip_hash,
            nickname: report.offender_nickname,
            reason: report.reason,
            duration_hours: 24,
        });
    };

    const handleUnban = (ipHash: string) => {
        router.post(unbanAction.url(), { ip_hash: ipHash });
    };

    if (!authenticated) {
        return (
            <>
                <Head title="Chikata Admin" />
                <div className="chikata-paper chikata-dots flex min-h-dvh items-center justify-center bg-[#0F7A4D] p-4 text-[#1A1D1A]">
                    <div className="chikata-paper chikata-panel w-full max-w-sm rounded-3xl bg-[#FFFDF5] p-6">
                        <div className="mb-4 flex items-center gap-2.5">
                            <span className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#1A1D1A] bg-[#FBE37A] shadow-[3px_3px_0_#1A1D1A]">
                                <Shield className="h-5 w-5" strokeWidth={2.5} />
                            </span>
                            <div>
                                <h1 className="text-base font-black uppercase">
                                    Chikata Admin
                                </h1>
                                <p className="text-xs font-bold text-[#1A1D1A]/65">
                                    Owner Moderation Panel
                                </p>
                            </div>
                        </div>

                        {!configured ? (
                            <div className="rounded-2xl border-2 border-[#1A1D1A] bg-[#FFD6E8] p-3.5 text-xs font-bold">
                                Set <code className="font-black">CHIKATA_ADMIN_PASSWORD</code> in your{' '}
                                <code className="font-black">.env</code> or Render Environment Variables to enable Admin access.
                            </div>
                        ) : (
                            <form onSubmit={handleLogin} className="flex flex-col gap-3">
                                <div className="flex flex-col gap-1.5">
                                    <label
                                        htmlFor="admin-passcode"
                                        className="text-xs font-black uppercase"
                                    >
                                        Admin Passcode
                                    </label>
                                    <input
                                        id="admin-passcode"
                                        type="password"
                                        value={loginForm.data.password}
                                        onChange={(e) =>
                                            loginForm.setData('password', e.target.value)
                                        }
                                        placeholder="Enter secret passcode"
                                        autoFocus
                                        className="w-full rounded-xl border-2 border-[#1A1D1A] bg-[#FDF6E3] px-3.5 py-2.5 text-sm font-bold focus:bg-white focus:outline-none"
                                    />
                                    {loginForm.errors.password && (
                                        <p className="text-xs font-extrabold text-[#E84C3D]">
                                            {loginForm.errors.password}
                                        </p>
                                    )}
                                </div>

                                <button
                                    type="submit"
                                    disabled={loginForm.processing}
                                    className="chikata-btn inline-flex items-center justify-center gap-2 rounded-xl bg-[#9BE7B8] px-4 py-2.5 text-xs font-black uppercase disabled:opacity-50"
                                >
                                    <Lock className="h-4 w-4" strokeWidth={2.5} />
                                    <span>
                                        {loginForm.processing ? 'Checking...' : 'Unlock Admin'}
                                    </span>
                                </button>
                            </form>
                        )}
                    </div>
                </div>
            </>
        );
    }

    const bans = snapshot?.bans ?? [];
    const reports = snapshot?.reports ?? [];
    const gameStats = snapshot?.game_stats ?? [];
    const totalGamePlays = snapshot?.total_game_plays ?? 0;
    const topGame =
        totalGamePlays > 0 && gameStats.length > 0 ? gameStats[0] : null;
    const bannedHashSet = new Set(bans.map((b) => b.ip_hash));

    return (
        <>
            <Head title="Chikata Admin Dashboard" />
            <div className="chikata-dots min-h-dvh bg-[#0F7A4D] p-3 text-[#1A1D1A] sm:p-5 lg:p-6">
                <div className="mx-auto flex w-full max-w-7xl flex-col gap-4">
                    {/* Top Bar */}
                    <header className="chikata-panel relative flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-[#FFFDF5] px-4 py-3 sm:px-6">
                        <div className="flex items-center gap-2.5">
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#1A1D1A] bg-[#FBE37A] shadow-[2px_2px_0_#1A1D1A]">
                                <Shield className="h-5 w-5" strokeWidth={2.5} />
                            </span>
                            <div>
                                <h1 className="text-sm font-black uppercase sm:text-base">
                                    Chikata Admin Control
                                </h1>
                                <p className="text-[11px] font-bold text-[#1A1D1A]/65">
                                    Live Moderation, Bans &amp; Reports · Updated{' '}
                                    {lastUpdated}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            <LiveAdminPoller />
                            <button
                                type="button"
                                disabled={isRefreshing}
                                onClick={handleRefresh}
                                className="chikata-btn inline-flex items-center gap-1.5 rounded-xl bg-[#A8DCFF] px-3 py-1.5 text-xs font-black uppercase disabled:opacity-65"
                            >
                                <RefreshCw
                                    className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
                                    strokeWidth={2.5}
                                />
                                <span>
                                    {isRefreshing ? 'Refreshing...' : 'Refresh'}
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => router.post(logoutAction.url())}
                                className="chikata-btn inline-flex items-center gap-1.5 rounded-xl bg-[#FFD6E8] px-3 py-1.5 text-xs font-black uppercase"
                            >
                                <LogOut className="h-3.5 w-3.5" strokeWidth={2.5} />
                                <span>Logout</span>
                            </button>
                        </div>
                    </header>

                    {flashStatus && (
                        <div className="flex items-center gap-2 rounded-2xl border-2 border-[#1A1D1A] bg-[#9BE7B8] px-4 py-2.5 text-xs font-black shadow-[3px_3px_0_#1A1D1A]">
                            <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={2.5} />
                            <span>{flashStatus}</span>
                        </div>
                    )}

                    {/* Live Stats Row */}
                    <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                        <div className="relative rounded-2xl border-2 border-[#1A1D1A] bg-[#9BE7B8] p-3.5 shadow-[4px_4px_0_#1A1D1A] sm:p-4">
                            <div className="flex items-center justify-between text-[11px] font-black uppercase">
                                <span>Online Now</span>
                                <Users className="h-4 w-4" strokeWidth={2.5} />
                            </div>
                            <p className="mt-1 text-2xl font-black sm:text-3xl">
                                {snapshot?.online_count ?? 0}
                            </p>
                        </div>
                        <div className="relative rounded-2xl border-2 border-[#1A1D1A] bg-[#A8DCFF] p-3.5 shadow-[4px_4px_0_#1A1D1A] sm:p-4">
                            <div className="flex items-center justify-between text-[11px] font-black uppercase">
                                <span>In Queue</span>
                                <Users className="h-4 w-4" strokeWidth={2.5} />
                            </div>
                            <p className="mt-1 text-2xl font-black sm:text-3xl">
                                {snapshot?.waiting_count ?? 0}
                            </p>
                        </div>
                        <div className="relative rounded-2xl border-2 border-[#1A1D1A] bg-[#FFD6E8] p-3.5 shadow-[4px_4px_0_#1A1D1A] sm:p-4">
                            <div className="flex items-center justify-between text-[11px] font-black uppercase">
                                <span>Active Bans</span>
                                <Ban className="h-4 w-4" strokeWidth={2.5} />
                            </div>
                            <p className="mt-1 text-2xl font-black sm:text-3xl">
                                {bans.length}
                            </p>
                        </div>
                        <div className="relative rounded-2xl border-2 border-[#1A1D1A] bg-[#FBE37A] p-3.5 shadow-[4px_4px_0_#1A1D1A] sm:p-4">
                            <div className="flex items-center justify-between text-[11px] font-black uppercase">
                                <span>Reports</span>
                                <AlertTriangle
                                    className="h-4 w-4"
                                    strokeWidth={2.5}
                                />
                            </div>
                            <p className="mt-1 text-2xl font-black sm:text-3xl">
                                {reports.length}
                            </p>
                        </div>
                    </section>

                    {/* Responsive 2-Column Main Grid on Desktop, Clean Stack on Mobile */}
                    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
                        {/* Left Column: Game Analytics + Manual Ban */}
                        <div className="flex flex-col gap-4 lg:col-span-7">
                            {/* Most Played Games Analytics */}
                            <section className="chikata-panel relative rounded-3xl bg-[#FFFDF5] p-4 sm:p-5">
                                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                        <BarChart3
                                            className="h-4 w-4 text-[#0F7A4D]"
                                            strokeWidth={2.5}
                                        />
                                        <h2 className="text-xs font-black tracking-wide text-[#0F7A4D] uppercase sm:text-sm">
                                            Most Played Games ({totalGamePlays}{' '}
                                            {totalGamePlays === 1
                                                ? 'play'
                                                : 'plays'}
                                            )
                                        </h2>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {topGame && (
                                            <span className="inline-flex items-center gap-1 rounded-xl border-2 border-[#1A1D1A] bg-[#FBE37A] px-2.5 py-1 text-[10px] font-black uppercase shadow-[2px_2px_0_#1A1D1A]">
                                                <Trophy
                                                    className="h-3 w-3"
                                                    strokeWidth={2.5}
                                                />
                                                <span>
                                                    #1 {topGame.name} (
                                                    {topGame.percent}%)
                                                </span>
                                            </span>
                                        )}
                                        {totalGamePlays > 0 && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    router.post(
                                                        resetGameStatsAction.url(),
                                                    )
                                                }
                                                className="chikata-btn rounded-xl bg-[#FDF6E3] px-2.5 py-1 text-[10px] font-black uppercase"
                                            >
                                                Reset
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {totalGamePlays === 0 ? (
                                    <p className="rounded-2xl border-2 border-dashed border-[#1A1D1A]/30 bg-[#FDF6E3] p-4 text-center text-xs font-bold text-[#1A1D1A]/65">
                                        No game plays recorded yet — once users
                                        pick a game during a video call,
                                        rankings appear here!
                                    </p>
                                ) : (
                                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                                        {gameStats.map((game, idx) => (
                                            <div
                                                key={game.id}
                                                className="flex flex-col gap-1.5 rounded-2xl border-2 border-[#1A1D1A] bg-[#FDF6E3] px-3 py-2.5"
                                            >
                                                <div className="flex items-center justify-between gap-1 text-[11px] font-black">
                                                    <span className="truncate">
                                                        #{idx + 1} {game.name}
                                                    </span>
                                                    <span className="shrink-0">
                                                        {game.plays} (
                                                        {game.percent}%)
                                                    </span>
                                                </div>
                                                <div className="h-2.5 w-full overflow-hidden rounded-full border border-[#1A1D1A] bg-[#FFFDF5]">
                                                    <div
                                                        className={`h-full rounded-full transition-all duration-300 ${
                                                            idx === 0
                                                                ? 'bg-[#E84C3D]'
                                                                : idx === 1
                                                                  ? 'bg-[#FBE37A]'
                                                                  : idx === 2
                                                                    ? 'bg-[#9BE7B8]'
                                                                    : 'bg-[#A8DCFF]'
                                                        }`}
                                                        style={{
                                                            width: `${Math.max(
                                                                game.plays > 0
                                                                    ? 8
                                                                    : 0,
                                                                game.percent,
                                                            )}%`,
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </section>

                            {/* Manual Ban + Quick Actions */}
                            <section className="chikata-panel relative rounded-3xl bg-[#FFFDF5] p-4 sm:p-5">
                                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                    <h2 className="text-xs font-black tracking-wide text-[#0F7A4D] uppercase sm:text-sm">
                                        Manual Ban &amp; Maintenance
                                    </h2>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            router.post(clearQueueAction.url())
                                        }
                                        className="chikata-btn rounded-xl bg-[#FDF6E3] px-3 py-1 text-[11px] font-black uppercase"
                                    >
                                        Flush Waiting Queue
                                    </button>
                                </div>

                                <form
                                    onSubmit={handleManualBan}
                                    className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
                                >
                                    <input
                                        type="text"
                                        required
                                        value={banForm.data.target}
                                        onChange={(e) =>
                                            banForm.setData(
                                                'target',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="IP address or IP Hash..."
                                        className="rounded-xl border-2 border-[#1A1D1A] bg-[#FDF6E3] px-3 py-2 text-xs font-bold sm:col-span-2"
                                    />
                                    <input
                                        type="text"
                                        value={banForm.data.nickname}
                                        onChange={(e) =>
                                            banForm.setData(
                                                'nickname',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Nickname (optional)"
                                        className="rounded-xl border-2 border-[#1A1D1A] bg-[#FDF6E3] px-3 py-2 text-xs font-bold"
                                    />
                                    <div className="flex gap-2">
                                        <select
                                            value={banForm.data.duration_hours}
                                            onChange={(e) =>
                                                banForm.setData(
                                                    'duration_hours',
                                                    Number(e.target.value),
                                                )
                                            }
                                            className="grow rounded-xl border-2 border-[#1A1D1A] bg-[#FDF6E3] px-2.5 py-2 text-xs font-bold"
                                        >
                                            <option value={1}>1 Hour</option>
                                            <option value={24}>24 Hours</option>
                                            <option value={168}>7 Days</option>
                                            <option value={720}>30 Days</option>
                                        </select>
                                        <button
                                            type="submit"
                                            disabled={banForm.processing}
                                            className="chikata-btn inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#E84C3D] px-4 py-2 text-xs font-black text-[#FFFDF5] uppercase"
                                        >
                                            <Ban
                                                className="h-3.5 w-3.5"
                                                strokeWidth={2.5}
                                            />
                                            <span>Ban</span>
                                        </button>
                                    </div>
                                </form>
                            </section>
                        </div>

                        {/* Right Column: Active Bans + Recent Reports */}
                        <div className="flex flex-col gap-4 lg:col-span-5">
                            {/* Active Bans List */}
                            <section className="chikata-panel relative rounded-3xl bg-[#FFFDF5] p-4 sm:p-5">
                                <h2 className="mb-3 text-xs font-black tracking-wide text-[#0F7A4D] uppercase sm:text-sm">
                                    Active Bans ({bans.length})
                                </h2>

                                {bans.length === 0 ? (
                                    <p className="rounded-2xl border-2 border-dashed border-[#1A1D1A]/30 bg-[#FDF6E3] p-4 text-center text-xs font-bold text-[#1A1D1A]/65">
                                        No currently banned users.
                                    </p>
                                ) : (
                                    <div className="flex max-h-72 flex-col gap-2 overflow-y-auto pr-0.5">
                                        {bans.map((ban) => (
                                            <div
                                                key={ban.ip_hash}
                                                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#1A1D1A] bg-[#FDF6E3] px-3.5 py-2.5"
                                            >
                                                <div className="min-w-0">
                                                    <div className="flex flex-wrap items-center gap-1.5">
                                                        <span className="text-xs font-black">
                                                            {ban.nickname}
                                                        </span>
                                                        <span className="rounded-md border border-[#1A1D1A] bg-[#FFD6E8] px-1.5 py-0.5 text-[10px] font-black uppercase">
                                                            {ban.reason}
                                                        </span>
                                                        <span className="rounded-md border border-[#1A1D1A] bg-[#FBE37A] px-1.5 py-0.5 text-[10px] font-black">
                                                            {formatRemaining(
                                                                ban.expires_at,
                                                            )}
                                                        </span>
                                                    </div>
                                                    <p className="mt-0.5 text-[11px] font-semibold text-[#1A1D1A]/65">
                                                        ID:{' '}
                                                        {ban.ip_hash.slice(
                                                            0,
                                                            12,
                                                        )}
                                                        … ·{' '}
                                                        {formatTime(
                                                            ban.banned_at,
                                                        )}
                                                    </p>
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleUnban(ban.ip_hash)
                                                    }
                                                    className="chikata-btn inline-flex items-center gap-1 rounded-xl bg-[#9BE7B8] px-3 py-1.5 text-[11px] font-black uppercase"
                                                >
                                                    <Unlock
                                                        className="h-3.5 w-3.5"
                                                        strokeWidth={2.5}
                                                    />
                                                    <span>Unban</span>
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </section>

                            {/* Recent Reports Log */}
                            <section className="chikata-panel relative rounded-3xl bg-[#FFFDF5] p-4 sm:p-5">
                                <div className="mb-3 flex items-center justify-between gap-2">
                                    <h2 className="text-xs font-black tracking-wide text-[#0F7A4D] uppercase sm:text-sm">
                                        Recent User Reports ({reports.length})
                                    </h2>
                                    {reports.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                router.post(
                                                    clearReportsAction.url(),
                                                )
                                            }
                                            className="chikata-btn inline-flex items-center gap-1 rounded-xl bg-[#FFD6E8] px-2.5 py-1 text-[10px] font-black uppercase"
                                        >
                                            <Trash2
                                                className="h-3 w-3"
                                                strokeWidth={2.5}
                                            />
                                            <span>Clear Log</span>
                                        </button>
                                    )}
                                </div>

                                {reports.length === 0 ? (
                                    <p className="rounded-2xl border-2 border-dashed border-[#1A1D1A]/30 bg-[#FDF6E3] p-4 text-center text-xs font-bold text-[#1A1D1A]/65">
                                        No abuse reports logged yet.
                                    </p>
                                ) : (
                                    <div className="flex max-h-80 flex-col gap-2 overflow-y-auto pr-0.5">
                                        {reports.map((rep) => {
                                            const alreadyBanned =
                                                bannedHashSet.has(
                                                    rep.offender_ip_hash,
                                                );
                                            return (
                                                <div
                                                    key={rep.id}
                                                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#1A1D1A] bg-[#FDF6E3] px-3.5 py-2.5"
                                                >
                                                    <div className="min-w-0">
                                                        <div className="flex flex-wrap items-center gap-1.5">
                                                            <span className="text-xs font-black">
                                                                {
                                                                    rep.offender_nickname
                                                                }
                                                            </span>
                                                            <span className="rounded-md border border-[#1A1D1A] bg-[#FFD6E8] px-1.5 py-0.5 text-[10px] font-black uppercase">
                                                                {rep.reason}
                                                            </span>
                                                            {alreadyBanned && (
                                                                <span className="rounded-md border border-[#1A1D1A] bg-[#E84C3D] px-1.5 py-0.5 text-[10px] font-black text-[#FFFDF5] uppercase">
                                                                    Banned
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="mt-0.5 text-[11px] font-semibold text-[#1A1D1A]/65">
                                                            By{' '}
                                                            {
                                                                rep.reporter_nickname
                                                            }{' '}
                                                            ·{' '}
                                                            {formatTime(
                                                                rep.reported_at,
                                                            )}
                                                        </p>
                                                    </div>

                                                    {!alreadyBanned && (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleQuickBan(
                                                                    rep,
                                                                )
                                                            }
                                                            className="chikata-btn inline-flex items-center gap-1 rounded-xl bg-[#E84C3D] px-3 py-1.5 text-[11px] font-black text-[#FFFDF5] uppercase"
                                                        >
                                                            <Ban
                                                                className="h-3.5 w-3.5"
                                                                strokeWidth={
                                                                    2.5
                                                                }
                                                            />
                                                            <span>Ban 24h</span>
                                                        </button>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </section>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
