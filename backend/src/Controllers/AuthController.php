<?php

declare(strict_types=1);

/** Couche HTTP : lit la requête, appelle le service, gère la session et répond. */
final class AuthController
{
    public function __construct(private ?AuthService $auth = null)
    {
    }

    public function register(): void
    {
        $body = readJsonBody();

        $role = readEnum($body, 'role', ['etudiant', 'entreprise'], true); // jamais « admin »
        $data = [
            'role' => $role,
            'nom' => readString($body, 'nom', 100, true),
            'prenom' => readString($body, 'prenom', 100, true),
            'email' => readEmail($body, 'email', true),
            'password' => $this->readPassword($body),
            'filiere' => readString($body, 'filiere', 100),
            'niveau' => readString($body, 'niveau', 100),
            'nom_entreprise' => readString($body, 'nom_entreprise', 150, $role === 'entreprise'),
            'adresse' => readString($body, 'adresse', 255),
        ];

        if (strlen($data['email']) > 190) {
            errorResponse('Adresse e-mail trop longue.', 422);
        }
        // bcrypt ignore tout ce qui dépasse 72 octets.
        if (mb_strlen($data['password']) < 8 || strlen($data['password']) > 72) {
            errorResponse('Le mot de passe doit contenir entre 8 et 72 caractères.', 422);
        }

        $this->run(fn () => jsonResponse(['user' => $this->auth->register($data)], 201));
    }

    public function login(): void
    {
        $body = readJsonBody();
        $email = readEmail($body, 'email', true);
        $password = $this->readPassword($body);

        $this->run(function () use ($email, $password): void {
            $user = $this->auth->authenticate($email, $password);
            setCurrentUser($user);
            jsonResponse(['user' => $user]);
        });
    }

    public function logout(): void
    {
        clearCurrentUser();
        jsonResponse(['ok' => true]);
    }

    /** Le mot de passe est pris tel quel (pas de trim). */
    private function readPassword(array $body): string
    {
        $password = $body['password'] ?? null;
        if (!is_string($password) || $password === '') {
            errorResponse("Le champ 'password' est requis.", 422);
        }

        return $password;
    }

    private function run(callable $action): void
    {
        try {
            $action();
        } catch (AuthException $e) {
            errorResponse($e->getMessage(), $e->getCode());
        }
    }
}
