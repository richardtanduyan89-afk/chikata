<?php

namespace App\Http\Middleware;

use App\Services\MatchmakingService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RejectBannedIp
{
    public function __construct(public MatchmakingService $matchmaking) {}

    /**
     * Block requests from temporarily banned IPs.
     *
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $ip = (string) $request->ip();

        if ($ip !== '' && $this->matchmaking->isIpBanned($ip)) {
            return response()->json([
                'message' => 'Your access has been temporarily suspended due to community reports.',
            ], 403);
        }

        return $next($request);
    }
}
