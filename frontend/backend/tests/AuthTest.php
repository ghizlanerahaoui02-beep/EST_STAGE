<?php

declare(strict_types=1);

namespace ESTStage\Tests;

final class AuthTest extends ApiTestCase
{
    public function testLoginSuccessReturnsUserAndSession(): void
    {
        $response = $this->apiRequest('POST', '/auth/login.php', [
            'email' => 'admin@est.ma',
            'password' => 'Password123!',
        ]);

        $this->assertSame(200, $response['status']);
        $this->assertSame('admin', $response['json']['user']['role'] ?? null);
        $this->assertNotEmpty($response['cookie']);

        $me = $this->apiRequest('GET', '/auth/me.php', null, $response['cookie']);
        $this->assertSame(200, $me['status']);
        $this->assertSame('admin@est.ma', $me['json']['user']['email'] ?? null);
    }

    public function testLoginWithInvalidPasswordFails(): void
    {
        $response = $this->apiRequest('POST', '/auth/login.php', [
            'email' => 'admin@est.ma',
            'password' => 'mauvais',
        ]);

        $this->assertSame(401, $response['status']);
        $this->assertArrayHasKey('error', $response['json']);
    }

    public function testMeRequiresAuthentication(): void
    {
        $response = $this->apiRequest('GET', '/auth/me.php');
        $this->assertSame(401, $response['status']);
    }
}
