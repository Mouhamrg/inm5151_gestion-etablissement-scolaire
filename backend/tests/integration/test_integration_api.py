"""
Tests d'intégration pour les cas d'utilisation (CU) de l'API backend.
Chaque test appelle les vrais endpoints HTTP et vérifie la base (SQLite en mémoire).
"""

import json
from models import (
    Utilisateur,
    Enseignant,
    Eleve,
    Parent,
    Classe,
    AffectationEleve,
    AffectationEnseignant,
    ParentEleve,
    ResultatScolaire,
)
from database import db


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
            data=json.dumps(
                {
                    "identifiant": utilisateur_admin["identifiant"],
                    "mot_de_passe": utilisateur_admin["mot_de_passe"],
                }
            ),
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
            data=json.dumps(
                {
                    "identifiant": utilisateur_premiere_connexion["identifiant"],
                    "mot_de_passe": utilisateur_premiere_connexion["mot_de_passe"],
                }
            ),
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
            data=json.dumps(
                {
                    "identifiant": "inconnu@test.ca",
                    "mot_de_passe": utilisateur_admin["mot_de_passe"],
                }
            ),
            content_type="application/json",
        )
        assert r.status_code == 401
        assert "incorrect" in r.get_json().get("erreur", "").lower()

    def test_login_mot_de_passe_incorrect(self, client, utilisateur_admin):
        """401 si mot de passe faux."""
        r = client.post(
            "/api/login",
            data=json.dumps(
                {
                    "identifiant": utilisateur_admin["identifiant"],
                    "mot_de_passe": "mauvais",
                }
            ),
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
        assert (
            "modifié" in data.get("message", "").lower()
            or "succès" in data.get("message", "").lower()
        )

        # Vérifier qu'on peut se connecter avec le nouveau mot de passe
        r2 = client.post(
            "/api/login",
            data=json.dumps(
                {
                    "identifiant": utilisateur_premiere_connexion["identifiant"],
                    "mot_de_passe": "nouveau123",
                }
            ),
            content_type="application/json",
        )
        assert r2.status_code == 200
        assert r2.get_json()["premiere_connexion"] is False

    def test_changer_mot_de_passe_sans_body(
        self, client, utilisateur_premiere_connexion
    ):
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
            json={
                "identifiant": "nouveau.user@test.ca",
                "role": "enseignant",
                "nom": "Dupont",
                "prenom": "Jean",
            },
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
        assert (
            "invalide" in r.get_json().get("erreur", "").lower()
            or "choisir" in r.get_json().get("erreur", "").lower()
        )

    def test_creer_utilisateur_identifiant_deja_existant(
        self, client, utilisateur_admin
    ):
        r = client.post(
            "/api/users",
            data=json.dumps(
                {
                    "identifiant": utilisateur_admin["identifiant"],
                    "role": "eleve",
                }
            ),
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
            data=json.dumps(
                {
                    "identifiant": "admin.modif@test.ca",
                    "role": "admin",
                }
            ),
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
        # Récupérer les objets depuis la base de données
        parent = db.session.get(Parent, parent_et_eleve["parent_id"])
        eleve = db.session.get(Eleve, parent_et_eleve["eleve_id"])

        # S'assurer que les objets existent
        assert parent is not None, "Le parent n'existe pas dans la BD"
        assert eleve is not None, "L'élève n'existe pas dans la BD"

        response = client.post(
            f"/api/parents/{parent.utilisateur_id}/eleves",
            json={"eleve_id": eleve.utilisateur_id},  # plus besoin de json.dumps()
        )

        assert response.status_code == 201
        data = response.get_json()
        assert "message" in data
        assert any(word in data["message"].lower() for word in ["lié", "succès"])

    def test_lier_parent_eleve_sans_eleve_id(self, client, parent_et_eleve):
        """Test avec eleve_id manquant."""
        parent = db.session.get(Parent, parent_et_eleve["parent_id"])

        response = client.post(
            f"/api/parents/{parent.utilisateur_id}/eleves",
            json={},
        )

        assert response.status_code == 400
        assert "eleve_id requis" in response.get_json().get("erreur", "").lower()

    def test_lier_parent_eleve_parent_inexistant(self, client, parent_et_eleve):
        """Test avec parent_id inexistant."""
        eleve = db.session.get(Eleve, parent_et_eleve["eleve_id"])

        response = client.post(
            "/api/parents/99999/eleves",
            json={"eleve_id": eleve.utilisateur_id},
        )

        assert response.status_code == 404
        assert "parent non trouvé" in response.get_json().get("erreur", "").lower()

    def test_lier_parent_eleve_eleve_inexistant(self, client, parent_et_eleve):
        """Test avec eleve_id inexistant."""
        parent = db.session.get(Parent, parent_et_eleve["parent_id"])

        response = client.post(
            f"/api/parents/{parent.utilisateur_id}/eleves",
            json={"eleve_id": 99999},
        )

        assert response.status_code == 404
        assert "élève non trouvé" in response.get_json().get("erreur", "").lower()

    def test_lier_parent_eleve_deja_lie(self, client, parent_et_eleve):
        """Double liaison même parent-élève → 409."""
        parent = db.session.get(Parent, parent_et_eleve["parent_id"])
        eleve = db.session.get(Eleve, parent_et_eleve["eleve_id"])

        url = f"/api/parents/{parent.utilisateur_id}/eleves"
        payload = {"eleve_id": eleve.utilisateur_id}

        # Première liaison
        response1 = client.post(url, json=payload)
        assert response1.status_code == 201

        # Deuxième liaison
        response2 = client.post(url, json=payload)
        assert response2.status_code == 409
        assert "existe déjà" in response2.get_json().get("erreur", "").lower()


# ========== CU-10 : Affecter un élève à une classe ==========
class TestCU10AffecterEleveClasse:
    def test_affecter_eleve_classe_ok(self, client, eleve_et_classe):
        """Affectation élève-classe réussie."""
        response = client.post(
            "/api/affectations/eleve",
            json={
                "eleve_id": eleve_et_classe["eleve_id"],
                "classe_id": eleve_et_classe["classe_id"],
            },
        )

        assert response.status_code == 201
        data = response.get_json()
        assert "message" in data
        assert "affectation_id" in data
        assert (
            "succès" in data["message"].lower() or "affecté" in data["message"].lower()
        )

    def test_affecter_eleve_classe_sans_eleve_id(self, client, eleve_et_classe):
        """400 si eleve_id manquant."""
        response = client.post(
            "/api/affectations/eleve", json={"classe_id": eleve_et_classe["classe_id"]}
        )
        assert response.status_code == 400
        assert "requis" in response.get_json().get("erreur", "").lower()

    def test_affecter_eleve_classe_sans_classe_id(self, client, eleve_et_classe):
        """400 si classe_id manquant."""
        response = client.post(
            "/api/affectations/eleve", json={"eleve_id": eleve_et_classe["eleve_id"]}
        )
        assert response.status_code == 400

    def test_affecter_eleve_classe_eleve_inexistant(self, client, eleve_et_classe):
        """404 si élève non trouvé."""
        response = client.post(
            "/api/affectations/eleve",
            json={"eleve_id": 99999, "classe_id": eleve_et_classe["classe_id"]},
        )
        assert response.status_code == 404
        assert "élève non trouvé" in response.get_json().get("erreur", "").lower()

    def test_affecter_eleve_classe_classe_inexistante(self, client, eleve_et_classe):
        """404 si classe non trouvée."""
        response = client.post(
            "/api/affectations/eleve",
            json={"eleve_id": eleve_et_classe["eleve_id"], "classe_id": 99999},
        )
        assert response.status_code == 404
        assert "classe non trouvée" in response.get_json().get("erreur", "").lower()

    def test_affecter_eleve_classe_deja_affecte(self, client, eleve_et_classe):
        """409 si l'élève est déjà affecté à cette classe."""
        # Première affectation
        client.post(
            "/api/affectations/eleve",
            json={
                "eleve_id": eleve_et_classe["eleve_id"],
                "classe_id": eleve_et_classe["classe_id"],
            },
        )

        # Deuxième affectation (doit échouer)
        response = client.post(
            "/api/affectations/eleve",
            json={
                "eleve_id": eleve_et_classe["eleve_id"],
                "classe_id": eleve_et_classe["classe_id"],
            },
        )
        assert response.status_code == 409
        assert "déjà affecté" in response.get_json().get("erreur", "").lower()


# ========== CU-11 : Affecter un enseignant à une classe ==========
class TestCU11AffecterEnseignantClasse:
    def test_affecter_enseignant_classe_ok(self, client, enseignant_et_classe):
        """Affectation enseignant-classe réussie."""
        response = client.post(
            "/api/affectations/enseignant",
            json={
                "enseignant_id": enseignant_et_classe["enseignant_id"],
                "classe_id": enseignant_et_classe["classe_id"],
                "matiere": "Mathématiques",  # Ajouté
            },
        )
        assert response.status_code == 201

    def test_affecter_enseignant_classe_sans_matiere(
        self, client, enseignant_et_classe
    ):
        """400 si matière manquante."""
        response = client.post(
            "/api/affectations/enseignant",
            json={
                "enseignant_id": enseignant_et_classe["enseignant_id"],
                "classe_id": enseignant_et_classe["classe_id"],
                # matiere manquante
            },
        )
        assert response.status_code == 400
        assert "matiere requis" in response.get_json().get("erreur", "").lower()

    def test_affecter_enseignant_classe_deja_affecte(
        self, client, enseignant_et_classe
    ):
        """409 si l'enseignant est déjà affecté à cette classe."""
        # Première affectation
        client.post(
            "/api/affectations/enseignant",
            json={
                "enseignant_id": enseignant_et_classe["enseignant_id"],
                "classe_id": enseignant_et_classe["classe_id"],
                "matiere": "Mathématiques",
            },
        )

        # Deuxième affectation (doit échouer)
        response = client.post(
            "/api/affectations/enseignant",
            json={
                "enseignant_id": enseignant_et_classe["enseignant_id"],
                "classe_id": enseignant_et_classe["classe_id"],
                "matiere": "Français",  # Même enseignant/classe mais matière différente
            },
        )
        assert response.status_code == 409
        assert "déjà affecté" in response.get_json().get("erreur", "").lower()


# ========== CU-15 : Consulter ses résultats (élève) ==========
class TestCU15ConsulterResultatsEleve:
    def test_consulter_resultats_eleve_ok(self, client):
        """Test succès : Un élève consulte ses résultats."""
        # CORRECTION : Ne pas utiliser with app.app_context() ici
        # car client est déjà dans un contexte d'application
        with client.application.app_context():
            # 1. Créer un utilisateur élève
            u_eleve = Utilisateur(
                identifiant="eleve.cu15@uqam.ca",
                mot_de_passe="123",
                role="eleve",
                premiere_connexion=False,
            )
            db.session.add(u_eleve)
            db.session.flush()  # Utiliser flush pour obtenir l'ID sans commit
            
            # 2. Créer le profil élève (CORRECTION : s'assurer que l'ID est présent)
            eleve = Eleve(
                code_permanent="CU15ELEVE01",
                nom="TestEleve",
                prenom="Jean",
                utilisateur_id=u_eleve.id,  # Maintenant u_eleve.id existe
            )
            db.session.add(eleve)
            db.session.flush()
            
            # 3. Créer une classe
            classe = Classe(
                nom="Mathématiques 101",
                niveau="Secondaire 1",
                annee_scolaire="2025-2026",
            )
            db.session.add(classe)
            db.session.flush()
            
            # 4. Créer un résultat scolaire (CORRECTION : utiliser les IDs obtenus)
            resultat = ResultatScolaire(
                eleve_id=eleve.id,  # Maintenant eleve.id existe
                classe_id=classe.id,  # Maintenant classe.id existe
                note_finale=85.5
            )
            db.session.add(resultat)
            db.session.commit()  # Commit final
            
            # 5. Appel de la route
            response = client.get(f"/api/eleves/{u_eleve.id}/resultats")
            
            assert response.status_code == 200
            data = response.get_json()
            assert data["eleve_nom"] == "TestEleve"
            assert data["eleve_prenom"] == "Jean"
            assert len(data["resultats"]) == 1
            assert data["resultats"][0]["note_finale"] == 85.5
            assert data["resultats"][0]["classe_nom"] == "Mathématiques 101"

    def test_consulter_resultats_eleve_sans_resultats(self, client):
        """Test : Élève sans aucun résultat."""
        with client.application.app_context():
            u_eleve = Utilisateur(
                identifiant="eleve.sans.resultats@uqam.ca",
                mot_de_passe="123",
                role="eleve",
                premiere_connexion=False
            )
            db.session.add(u_eleve)
            db.session.flush()
            
            eleve = Eleve(
                code_permanent="SANSNOTE01",
                nom="SansNote",
                prenom="Paul",
                utilisateur_id=u_eleve.id
            )
            db.session.add(eleve)
            db.session.commit()
            
            response = client.get(f"/api/eleves/{u_eleve.id}/resultats")
            
            assert response.status_code == 200
            data = response.get_json()
            assert data["eleve_nom"] == "SansNote"
            assert len(data["resultats"]) == 0

    def test_consulter_resultats_eleve_non_trouve(self, client):
        """Test : Utilisateur n'est pas un élève."""
        with client.application.app_context():
            u_parent = Utilisateur(
                identifiant="parent.cu15@uqam.ca",
                mot_de_passe="123",
                role="parent",
                premiere_connexion=False
            )
            db.session.add(u_parent)
            db.session.commit()
            
            response = client.get(f"/api/eleves/{u_parent.id}/resultats")
            
            assert response.status_code == 404
            assert "élève non trouvé" in response.get_json()["erreur"].lower()

    def test_consulter_resultats_eleve_id_inexistant(self, client):
        """Test : ID utilisateur inexistant."""
        response = client.get("/api/eleves/99999/resultats")
        assert response.status_code == 404

    def test_consulter_resultats_eleve_plusieurs_resultats(self, client):
        """Test : Élève avec plusieurs résultats (différentes classes)."""
        with client.application.app_context():
            u_eleve = Utilisateur(
                identifiant="eleve.multiresultat@uqam.ca",
                mot_de_passe="123",
                role="eleve",
                premiere_connexion=False
            )
            db.session.add(u_eleve)
            db.session.flush()
            
            eleve = Eleve(
                code_permanent="MULTIRES01",
                nom="Multi",
                prenom="Resultat",
                utilisateur_id=u_eleve.id
            )
            db.session.add(eleve)
            db.session.flush()
            
            # Créer plusieurs classes
            classes = []
            for i, matiere in enumerate(["Maths", "Français", "Anglais"]):
                c = Classe(
                    nom=matiere, 
                    niveau="1ere", 
                    annee_scolaire="2025-2026"
                )
                db.session.add(c)
                classes.append(c)
            db.session.flush()
            
            # Créer les résultats
            notes = [85.5, 92.0, 78.5]
            for i, classe in enumerate(classes):
                resultat = ResultatScolaire(
                    eleve_id=eleve.id,
                    classe_id=classe.id,
                    note_finale=notes[i]
                )
                db.session.add(resultat)
            
            db.session.commit()
            
            response = client.get(f"/api/eleves/{u_eleve.id}/resultats")
            
            assert response.status_code == 200
            data = response.get_json()
            assert len(data["resultats"]) == 3
            notes_recues = [r["note_finale"] for r in data["resultats"]]
            assert 85.5 in notes_recues
            assert 92.0 in notes_recues
            assert 78.5 in notes_recues


# ========== CU-16 : Consulter les résultats (parent) ==========
class TestCU16ConsulterResultatsParent:
    def test_consulter_resultats_parent_ok(self, client):
        """Test succès : Un parent consulte les résultats de son enfant."""
        with client.application.app_context():
            # 1. Création du Parent (utilisateur)
            u_parent = Utilisateur(
                identifiant="parent.cu16@uqam.ca",
                mot_de_passe="123",
                role="parent",
                premiere_connexion=False
            )
            db.session.add(u_parent)
            db.session.flush()
            
            # Création du profil Parent
            parent = Parent(
                courriel="parent.cu16@uqam.ca",
                nom="Parent",
                prenom="Test",
                utilisateur_id=u_parent.id
            )
            db.session.add(parent)
            db.session.flush()
            
            # 2. Création de l'Élève (utilisateur)
            u_eleve = Utilisateur(
                identifiant="enfant.cu16@uqam.ca",
                mot_de_passe="123",
                role="eleve",
                premiere_connexion=False
            )
            db.session.add(u_eleve)
            db.session.flush()
            
            # Création du profil Élève
            eleve = Eleve(
                code_permanent="CU16ELEVE01",
                nom="Enfant",
                prenom="Junior",
                utilisateur_id=u_eleve.id
            )
            db.session.add(eleve)
            db.session.flush()
            
            # 3. Création du lien Parent-Élève (dans la table parent_eleve)
            lien = ParentEleve(parent_id=parent.id, eleve_id=eleve.id)
            db.session.add(lien)
            
            # 4. Création d'une Classe
            classe = Classe(
                nom="Mathématiques",
                niveau="Secondaire 1",
                annee_scolaire="2025-2026"
            )
            db.session.add(classe)
            db.session.flush()
            
            # 5. Création d'un Résultat scolaire
            resultat = ResultatScolaire(
                eleve_id=eleve.id,
                classe_id=classe.id,
                note_finale=95.0
            )
            db.session.add(resultat)
            db.session.commit()
            
            # 6. Appel de la route CU-16
            response = client.get(f"/api/parents/{u_parent.id}/enfants/{u_eleve.id}/resultats")
            
            # 7. Vérifications
            assert response.status_code == 200
            data = response.get_json()
            assert "enfant" in data
            assert data["enfant"] == "Junior Enfant"  # prenom + nom
            assert len(data["resultats"]) == 1
            assert data["resultats"][0]["note_finale"] == 95.0
            assert data["resultats"][0]["classe_nom"] == "Mathématiques"
            assert data["resultats"][0]["annee_scolaire"] == "2025-2026"
    
    def test_consulter_resultats_parent_acces_refuse(self, client):
        """Test erreur 403 : Parent essaie de voir les résultats d'un enfant non lié."""
        with client.application.app_context():
            # Création Parent
            u_parent = Utilisateur(
                identifiant="parent.sanslien@uqam.ca",
                mot_de_passe="123",
                role="parent",
                premiere_connexion=False
            )
            db.session.add(u_parent)
            db.session.flush()
            
            parent = Parent(
                courriel="parent.sanslien@uqam.ca",
                nom="Parent",
                prenom="Seul",
                utilisateur_id=u_parent.id
            )
            db.session.add(parent)
            
            # Création Élève (sans lien avec le parent)
            u_eleve = Utilisateur(
                identifiant="enfant.sanslien@uqam.ca",
                mot_de_passe="123",
                role="eleve",
                premiere_connexion=False
            )
            db.session.add(u_eleve)
            db.session.flush()
            
            eleve = Eleve(
                code_permanent="SANSLIEN01",
                nom="SansLien",
                prenom="Test",
                utilisateur_id=u_eleve.id
            )
            db.session.add(eleve)
            db.session.commit()
            
            # Appel de la route (pas de lien ParentEleve)
            response = client.get(f"/api/parents/{u_parent.id}/enfants/{u_eleve.id}/resultats")
            
            assert response.status_code == 403
            data = response.get_json()
            assert "accès refusé" in data["erreur"].lower() or "pas lié" in data["erreur"].lower()
    
    def test_consulter_resultats_parent_parent_inexistant(self, client):
        """Test erreur 404 : Parent n'existe pas."""
        with client.application.app_context():
            u_eleve = Utilisateur(
                identifiant="enfant.existant@uqam.ca",
                mot_de_passe="123",
                role="eleve",
                premiere_connexion=False
            )
            db.session.add(u_eleve)
            db.session.flush()
            
            eleve = Eleve(
                code_permanent="ENFANTEX01",
                nom="Existant",
                prenom="Enfant",
                utilisateur_id=u_eleve.id
            )
            db.session.add(eleve)
            db.session.commit()
            
            # Parent ID inexistant (999)
            response = client.get(f"/api/parents/999/enfants/{u_eleve.id}/resultats")
            
            assert response.status_code == 404
            data = response.get_json()
            assert "parent non trouvé" in data["erreur"].lower()
    
    def test_consulter_resultats_parent_eleve_inexistant(self, client):
        """Test erreur 404 : Élève n'existe pas."""
        with client.application.app_context():
            u_parent = Utilisateur(
                identifiant="parent.existant@uqam.ca",
                mot_de_passe="123",
                role="parent",
                premiere_connexion=False
            )
            db.session.add(u_parent)
            db.session.flush()
            
            parent = Parent(
                courriel="parent.existant@uqam.ca",
                nom="Parent",
                prenom="Existant",
                utilisateur_id=u_parent.id
            )
            db.session.add(parent)
            db.session.commit()
            
            # Élève ID inexistant (999)
            response = client.get(f"/api/parents/{u_parent.id}/enfants/999/resultats")
            
            assert response.status_code == 404
            data = response.get_json()
            assert "élève non trouvé" in data["erreur"].lower()

    def test_consulter_resultats_parent_plusieurs_enfants(self, client):
        """Test : Parent avec plusieurs enfants consulte les résultats de chacun."""
        with client.application.app_context():
            # Création Parent
            u_parent = Utilisateur(
                identifiant="parent.multienfants@uqam.ca",
                mot_de_passe="123",
                role="parent",
                premiere_connexion=False
            )
            db.session.add(u_parent)
            db.session.flush()
            
        parent = Parent(
            courriel="parent.multienfants@uqam.ca",
            nom="Parent",
            prenom="Multi",
            utilisateur_id=u_parent.id
        )
        db.session.add(parent)
        db.session.flush()

        # Création Enfant 1
        u_eleve1 = Utilisateur(
            identifiant="enfant1@uqam.ca",
            mot_de_passe="123",
            role="eleve",
            premiere_connexion=False
        )
        db.session.add(u_eleve1)
        db.session.flush()

        eleve1 = Eleve(
            code_permanent="ENFANT101",
            nom="Enfant1",
            prenom="Premier",
            utilisateur_id=u_eleve1.id
        )
        db.session.add(eleve1)
        db.session.flush()  # ← Ajouter flush pour obtenir eleve1.id

        # Création Enfant 2
        u_eleve2 = Utilisateur(
            identifiant="enfant2@uqam.ca",
            mot_de_passe="123",
            role="eleve",
            premiere_connexion=False
        )
        db.session.add(u_eleve2)
        db.session.flush()

        eleve2 = Eleve(
            code_permanent="ENFANT201",
            nom="Enfant2",
            prenom="Deuxième",
            utilisateur_id=u_eleve2.id
        )
        db.session.add(eleve2)
        db.session.flush()  # ← Ajouter flush pour obtenir eleve2.id

        # Liens Parent-Élèves - CORRECTION : utiliser parent.id et eleve.id
        lien1 = ParentEleve(parent_id=parent.id, eleve_id=eleve1.id)
        lien2 = ParentEleve(parent_id=parent.id, eleve_id=eleve2.id)
        db.session.add_all([lien1, lien2])

        # Création Classe
        classe = Classe(
            nom="Français",
            niveau="Secondaire 1",
            annee_scolaire="2025-2026"
        )
        db.session.add(classe)
        db.session.flush()

        # Résultats
        resultat1 = ResultatScolaire(eleve_id=eleve1.id, classe_id=classe.id, note_finale=85.0)
        resultat2 = ResultatScolaire(eleve_id=eleve2.id, classe_id=classe.id, note_finale=92.0)
        db.session.add_all([resultat1, resultat2])
        db.session.commit()

        # Vérifier résultats Enfant 1
        response1 = client.get(f"/api/parents/{u_parent.id}/enfants/{u_eleve1.id}/resultats")
        assert response1.status_code == 200
        data1 = response1.get_json()
        assert data1["resultats"][0]["note_finale"] == 85.0

        # Vérifier résultats Enfant 2
        response2 = client.get(f"/api/parents/{u_parent.id}/enfants/{u_eleve2.id}/resultats")
        assert response2.status_code == 200
        data2 = response2.get_json()
        assert data2["resultats"][0]["note_finale"] == 92.0