<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureChikataAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        $configuredPassword = (string) config('chikata.admin_password', '');

        if ($configuredPassword === '' || $request->session()->get('chikata_is_admin') !== true) {
            return redirect()->route('chikata.admin.index');
        }

        return $next($request);
    }
}
