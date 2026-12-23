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

    private function newStudent(array $override = []): array
    {
        return array_merge([
            'role' => 'etudiant',
            'nom' => 'Test',
            'prenom' => 'Ali',
            'email' => 'ali@est.ma',
            'password' => 'Secret123!',
        ], $override);
    }

    public function testRegisterHashesPasswordAndAllowsLogin(): void
    {
        $response = $this->apiRequest('POST', '/auth/register.php', $this->newStudent());
        $this->assertSame(201, $response['status'], $response['raw']);

        $hash = self::$pdo->query("SELECT mot_de_passe FROM Utilisateur WHERE email = 'ali@est.ma'")->fetchColumn();
        $this->assertNotSame('Secret123!', $hash);
        $this->assertTrue(password_verify('Secret123!', $hash));

        $this->loginAs('ali@est.ma', 'Secret123!');
    }

    public function testRegisterCompanyCreatesProfile(): void
    {
        $response = $this->apiRequest('POST', '/auth/register.php', $this->newStudent([
            'role' => 'entreprise',
            'nom_entreprise' => 'Nador Soft',
        ]));
        $this->assertSame(201, $response['status'], $response['raw']);
        $this->assertSame(1, (int) self::$pdo->query("SELECT COUNT(*) FROM Entreprise WHERE nom_entreprise = 'Nador Soft'")->fetchColumn());
    }

    public function testRegisterRejectsDuplicateEmail(): void
    {
        $response = $this->apiRequest('POST', '/auth/register.php', $this->newStudent(['email' => 'SARA@est.ma']));
        $this->assertSame(409, $response['status']);
    }

    public function testRegisterRejectsAdminRoleAndShortPassword(): void
    {
        $admin = $this->apiRequest('POST', '/auth/register.php', $this->newStudent(['role' => 'admin']));
        $this->assertSame(422, $admin['status']);

        $short = $this->apiRequest('POST', '/auth/register.php', $this->newStudent(['password' => '123']));
        $this->assertSame(422, $short['status']);
    }

    public function testLogoutEndsSession(): void
    {
        $cookie = $this->loginAs('sara@est.ma');

        $logout = $this->apiRequest('POST', '/auth/logout.php', null, $cookie);
        $this->assertSame(200, $logout['status']);

        $me = $this->apiRequest('GET', '/auth/me.php', null, $cookie);
        $this->assertSame(401, $me['status']);
    }
}
