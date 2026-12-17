<?php

return [
    'metered_domain' => env('METERED_DOMAIN', ''),
    'metered_api_key' => env('METERED_API_KEY', ''),
    'turn_url' => env('TURN_URL', ''),
    'turn_username' => env('TURN_USERNAME', ''),
    'turn_credential' => env('TURN_CREDENTIAL', ''),
    'relay_only' => (bool) env('WEBRTC_RELAY_ONLY', false),
];
