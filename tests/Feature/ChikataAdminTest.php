<?php

use App\Services\MatchmakingService;
use Illuminate\Support\Facades\Cache;

beforeEach(function (): void {
    Cache::flush();
    config()->set('chikata.admin_password', 'super-secret-chikata-99');
});

test('guests cannot perform admin moderation actions without unlocking', function (): void {
    $this->post(route('chikata.admin.ban'), [
        'target' => '203.0.113.10',
        'duration_hours' => 24,
    ])->assertRedirect(route('chikata.admin.index'));

    expect(app(MatchmakingService::class)->isIpBanned('203.0.113.10'))->toBeFalse();
});

test('admin login rejects wrong passcode and unlocks with valid passcode', function (): void {
    $this->post(route('chikata.admin.login'), [
        'password' => 'wrong-passcode',
    ])->assertSessionHasErrors('password');

    $this->post(route('chikata.admin.login'), [
        'password' => 'super-secret-chikata-99',
    ])->assertRedirect(route('chikata.admin.index'));

    $this->get(route('chikata.admin.index'))
        ->assertOk();
});

test('authenticated admin can ban and unban an ip address and log out', function (): void {
    $this->post(route('chikata.admin.login'), [
        'password' => 'super-secret-chikata-99',
    ])->assertRedirect(route('chikata.admin.index'));

    $this->post(route('chikata.admin.ban'), [
        'target' => '203.0.113.55',
        'nickname' => 'TrollUser',
        'reason' => 'inappropriate',
        'duration_hours' => 24,
    ])->assertRedirect(route('chikata.admin.index'));

    $matchmaking = app(MatchmakingService::class);
    expect($matchmaking->isIpBanned('203.0.113.55'))->toBeTrue();

    $snapshot = $matchmaking->getAdminSnapshot();
    expect($snapshot['bans'])->toHaveCount(1);
    expect($snapshot['bans'][0]['nickname'])->toBe('TrollUser');

    $this->post(route('chikata.admin.unban'), [
        'ip_hash' => $snapshot['bans'][0]['ip_hash'],
    ])->assertRedirect(route('chikata.admin.index'));

    expect($matchmaking->isIpBanned('203.0.113.55'))->toBeFalse();

    $this->post(route('chikata.admin.logout'))
        ->assertRedirect(route('chikata.admin.index'));

    $this->post(route('chikata.admin.queue.clear'))
        ->assertRedirect(route('chikata.admin.index'));
});

test('game analytics track most played games and admin can reset stats', function (): void {
    $matchmaking = app(MatchmakingService::class);
    $matchmaking->recordGamePlay('tod');
    $matchmaking->recordGamePlay('tod');
    $matchmaking->recordGamePlay('chess');

    $snapshot = $matchmaking->getAdminSnapshot();
    expect($snapshot['total_game_plays'])->toBe(3);
    expect($snapshot['game_stats'][0]['id'])->toBe('tod');
    expect($snapshot['game_stats'][0]['plays'])->toBe(2);
    expect($snapshot['game_stats'][1]['id'])->toBe('chess');

    $this->post(route('chikata.admin.login'), [
        'password' => 'super-secret-chikata-99',
    ])->assertRedirect(route('chikata.admin.index'));

    $this->post(route('chikata.admin.game-stats.reset'))
        ->assertRedirect(route('chikata.admin.index'));

    expect($matchmaking->getAdminSnapshot()['total_game_plays'])->toBe(0);
});
