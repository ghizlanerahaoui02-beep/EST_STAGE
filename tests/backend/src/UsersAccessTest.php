<?php

declare(strict_types=1);

namespace ESTStage\Tests;

final class UsersAccessTest extends ApiTestCase
{
    public function testAdminCanListUsers(): void
    {
        $cookie = $this->loginAs('admin@est.ma');
        $response = $this->apiRequest('GET', '/admin/users.php', null, $cookie);

        $this->assertSame(200, $response['status']);
        $this->assertIsArray($response['json']['data'] ?? null);
        $emails = array_column($response['json']['data'], 'email');
        $this->assertContains('admin@est.ma', $emails);
        $this->assertContains('sara@est.ma', $emails);
    }

    public function testAdminCanDisableUser(): void
    {
        $cookie = $this->loginAs('admin@est.ma');
        $response = $this->apiRequest('PATCH', '/admin/users.php?id=2', [
            'statut' => 'inactif',
        ], $cookie);

        $this->assertSame(200, $response['status']);
        $this->assertSame('inactif', $response['json']['data']['statut'] ?? null);

        $stmt = self::$pdo->query("SELECT statut FROM Utilisateur WHERE id = 2");
        $this->assertSame('inactif', $stmt->fetchColumn());
    }

    public function testNonAdminCannotAccessUsersManagement(): void
    {
        $cookie = $this->loginAs('sara@est.ma');
        $response = $this->apiRequest('GET', '/admin/users.php', null, $cookie);

        $this->assertSame(403, $response['status']);
    }

    public function testEntrepriseCannotAccessUsersManagement(): void
    {
        $cookie = $this->loginAs('contact@techmaroc.ma');
        $response = $this->apiRequest('PATCH', '/admin/users.php?id=2', [
            'statut' => 'inactif',
        ], $cookie);

        $this->assertSame(403, $response['status']);
    }

    public function testUnauthenticatedCannotAccessUsersManagement(): void
    {
        $response = $this->apiRequest('GET', '/admin/users.php');
        $this->assertSame(401, $response['status']);
    }
}
