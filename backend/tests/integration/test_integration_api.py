"""
Tests d'intégration pour les cas d'utilisation (CU) de l'API backend.
Chaque test appelle les vrais endpoints HTTP et vérifie la base (SQLite en mémoire).
"""
import json
import pytest


# ========== Route de santé ==========
def test_home(client):
    """Vérifie que l'API répond."""
    r = client.get("/")
    assert r.status_code == 200
    assert "Backend Flask" in r.get_data(as_text=True)


# ========== CU-01 : S'authentifier ==========
class TestCU01Login:
    def test_login_ok(self, client, utilisateur_admin):
        """Connexion réussie avec identifiant et mot de passe corrects."""
        r = client.post(
            "/api/login",
            data=json.dumps({
                "identifiant": utilisateur_admin["identifiant"],
                "mot_de_passe": utilisateur_admin["mot_de_passe"],
            }),
            content_type="application/json",
        )
        assert r.status_code == 200
        data = r.get_json()
        assert data["premiere_connexion"] is False
        assert data["user_id"] == utilisateur_admin["id"]
        assert data["role"] == utilisateur_admin["role"]

    def test_login_premiere_connexion(self, client, utilisateur_premiere_connexion):
        """Première connexion : API indique qu'il faut changer le mot de passe."""
        r = client.post(
            "/api/login",
            data=json.dumps({
                "identifiant": utilisateur_premiere_connexion["identifiant"],
                "mot_de_passe": utilisateur_premiere_connexion["mot_de_passe"],
            }),
            content_type="application/json",
        )
        assert r.status_code == 200
        data = r.get_json()
        assert data["premiere_connexion"] is True
        assert data["user_id"] == utilisateur_premiere_connexion["id"]

    def test_login_sans_identifiant(self, client):
        """400 si identifiant ou mot de passe manquant."""
        r = client.post(
            "/api/login",
            data=json.dumps({"mot_de_passe": "x"}),
            content_type="application/json",
        )
        assert r.status_code == 400
        assert "requis" in r.get_json().get("erreur", "").lower()

    def test_login_sans_mot_de_passe(self, client, utilisateur_admin):
        r = client.post(
            "/api/login",
            data=json.dumps({"identifiant": utilisateur_admin["identifiant"]}),
            content_type="application/json",
        )
        assert r.status_code == 400

    def test_login_identifiant_incorrect(self, client, utilisateur_admin):
        """401 si identifiant inconnu."""
        r = client.post(
            "/api/login",
            data=json.dumps({
                "identifiant": "inconnu@test.ca",
                "mot_de_passe": utilisateur_admin["mot_de_passe"],
            }),
            content_type="application/json",
        )
        assert r.status_code == 401
        assert "incorrect" in r.get_json().get("erreur", "").lower()

    def test_login_mot_de_passe_incorrect(self, client, utilisateur_admin):
        """401 si mot de passe faux."""
        r = client.post(
            "/api/login",
            data=json.dumps({
                "identifiant": utilisateur_admin["identifiant"],
                "mot_de_passe": "mauvais",
            }),
            content_type="application/json",
        )
        assert r.status_code == 401


# ========== CU-01 (suite) : Changer mot de passe (première connexion) ==========
class TestCU01ChangerMotDePasse:
    def test_changer_mot_de_passe_ok(self, client, utilisateur_premiere_connexion):
        """Changement de mot de passe réussi."""
        user_id = utilisateur_premiere_connexion["id"]
        r = client.put(
            f"/api/users/{user_id}/password",
            data=json.dumps({"nouveau_mot_de_passe": "nouveau123"}),
            content_type="application/json",
        )
        assert r.status_code == 200
        data = r.get_json()
        assert "modifié" in data.get("message", "").lower() or "succès" in data.get("message", "").lower()

        # Vérifier qu'on peut se connecter avec le nouveau mot de passe
        r2 = client.post(
            "/api/login",
            data=json.dumps({
                "identifiant": utilisateur_premiere_connexion["identifiant"],
                "mot_de_passe": "nouveau123",
            }),
            content_type="application/json",
        )
        assert r2.status_code == 200
        assert r2.get_json()["premiere_connexion"] is False

    def test_changer_mot_de_passe_sans_body(self, client, utilisateur_premiere_connexion):
        r = client.put(
            f"/api/users/{utilisateur_premiere_connexion['id']}/password",
            data=json.dumps({}),
            content_type="application/json",
        )
        assert r.status_code == 400

    def test_changer_mot_de_passe_utilisateur_inexistant(self, client):
        r = client.put(
            "/api/users/99999/password",
            data=json.dumps({"nouveau_mot_de_passe": "x"}),
            content_type="application/json",
        )
        assert r.status_code == 404


# ========== CU-02 : Se déconnecter ==========
def test_logout(client):
    """Déconnexion : l'API répond 200."""
    r = client.post("/api/logout", content_type="application/json")
    assert r.status_code == 200
    assert "Déconnexion" in r.get_json().get("message", "")


# ========== CU-03 : Créer un compte utilisateur ==========
class TestCU03CreerUtilisateur:
    def test_creer_utilisateur_ok(self, client):
        """Création utilisateur avec identifiant et rôle valides."""
        r = client.post(
            "/api/users",
            data=json.dumps({
                "identifiant": "nouveau.user@test.ca",
                "role": "enseignant",
            }),
            content_type="application/json",
        )
        assert r.status_code == 201
        data = r.get_json()
        assert data["message"]
        assert "user_id" in data
        assert data.get("mot_de_passe_temporaire") == "temp1234"

        # Vérifier en base : liste des utilisateurs
        r2 = client.get("/api/users")
        assert r2.status_code == 200
        users = r2.get_json()
        ids = [u["identifiant"] for u in users]
        assert "nouveau.user@test.ca" in ids

    def test_creer_utilisateur_sans_identifiant(self, client):
        r = client.post(
            "/api/users",
            data=json.dumps({"role": "admin"}),
            content_type="application/json",
        )
        assert r.status_code == 400

    def test_creer_utilisateur_role_invalide(self, client):
        r = client.post(
            "/api/users",
            data=json.dumps({"identifiant": "x@test.ca", "role": "superadmin"}),
            content_type="application/json",
        )
        assert r.status_code == 400
        assert "invalide" in r.get_json().get("erreur", "").lower() or "choisir" in r.get_json().get("erreur", "").lower()

    def test_creer_utilisateur_identifiant_deja_existant(self, client, utilisateur_admin):
        r = client.post(
            "/api/users",
            data=json.dumps({
                "identifiant": utilisateur_admin["identifiant"],
                "role": "eleve",
            }),
            content_type="application/json",
        )
        assert r.status_code == 409
        assert "existe" in r.get_json().get("erreur", "").lower()


# ========== CU-04 : Modifier un compte utilisateur ==========
class TestCU04ModifierUtilisateur:
    def test_modifier_utilisateur_ok(self, client, utilisateur_admin):
        """Modification identifiant et/ou rôle."""
        r = client.put(
            f"/api/users/{utilisateur_admin['id']}",
            data=json.dumps({
                "identifiant": "admin.modif@test.ca",
                "role": "admin",
            }),
            content_type="application/json",
        )
        assert r.status_code == 200
        r2 = client.get("/api/users")
        users = {u["id"]: u for u in r2.get_json()}
        assert users[utilisateur_admin["id"]]["identifiant"] == "admin.modif@test.ca"

    def test_modifier_utilisateur_inexistant(self, client):
        r = client.put(
            "/api/users/99999",
            data=json.dumps({"identifiant": "x@test.ca", "role": "admin"}),
            content_type="application/json",
        )
        assert r.status_code == 404


# ========== CU-05 : Supprimer un compte utilisateur ==========
class TestCU05SupprimerUtilisateur:
    def test_supprimer_utilisateur_ok(self, client, utilisateur_admin):
        r = client.delete(f"/api/users/{utilisateur_admin['id']}")
        assert r.status_code == 200
        r2 = client.get("/api/users")
        ids = [u["id"] for u in r2.get_json()]
        assert utilisateur_admin["id"] not in ids

    def test_supprimer_utilisateur_inexistant(self, client):
        r = client.delete("/api/users/99999")
        assert r.status_code == 404


# ========== CU-06 : Lier un compte parent à un ou plusieurs élèves ==========
class TestCU06LierParentEleve:
    def test_lier_parent_eleve_ok(self, client, parent_et_eleve):
        """Liaison parent-élève réussie."""
        r = client.post(
            f"/api/parents/{parent_et_eleve['parent_id']}/eleves",
            data=json.dumps({"eleve_id": parent_et_eleve["eleve_id"]}),
            content_type="application/json",
        )
        assert r.status_code == 201
        assert "lié" in r.get_json().get("message", "").lower() or "succès" in r.get_json().get("message", "").lower()

    def test_lier_parent_eleve_sans_eleve_id(self, client, parent_et_eleve):
        r = client.post(
            f"/api/parents/{parent_et_eleve['parent_id']}/eleves",
            data=json.dumps({}),
            content_type="application/json",
        )
        assert r.status_code == 400

    def test_lier_parent_eleve_parent_inexistant(self, client, parent_et_eleve):
        r = client.post(
            "/api/parents/99999/eleves",
            data=json.dumps({"eleve_id": parent_et_eleve["eleve_id"]}),
            content_type="application/json",
        )
        assert r.status_code == 404

    def test_lier_parent_eleve_eleve_inexistant(self, client, parent_et_eleve):
        r = client.post(
            f"/api/parents/{parent_et_eleve['parent_id']}/eleves",
            data=json.dumps({"eleve_id": 99999}),
            content_type="application/json",
        )
        assert r.status_code == 404

    def test_lier_parent_eleve_deja_lie(self, client, parent_et_eleve):
        """Double liaison même parent-élève → 409."""
        url = f"/api/parents/{parent_et_eleve['parent_id']}/eleves"
        payload = json.dumps({"eleve_id": parent_et_eleve["eleve_id"]})
        client.post(url, data=payload, content_type="application/json")
        r = client.post(url, data=payload, content_type="application/json")
        assert r.status_code == 409
        assert "existe" in r.get_json().get("erreur", "").lower()
