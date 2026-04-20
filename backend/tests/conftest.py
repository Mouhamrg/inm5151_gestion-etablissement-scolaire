import os
import pytest

# À faire avant tout import de app pour que TESTING soit pris en compte
os.environ["TESTING"] = "1"

from app import app
from database import db
from models import (
    Utilisateur,
    Parent,
    Eleve,
    Enseignant,
    Classe,
    ParentEleve,
    ResultatScolaire
)

@pytest.fixture(scope="function")
def client():
    """Client HTTP Flask avec base vide pour chaque test."""
    app.config["TESTING"] = True
    app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///:memory:"
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

    ctx = app.app_context()
    ctx.push()
    db.create_all()

    with app.test_client() as c:
        yield c

    db.session.remove()
    db.drop_all()
    ctx.pop()

@pytest.fixture
def utilisateur_admin(client):
    """Crée un utilisateur admin en base pour les tests qui en ont besoin."""
    with app.app_context():
        u = Utilisateur(
            identifiant="admin@test.ca",
            mot_de_passe="admin123",
            role="admin",
            premiere_connexion=False,
        )
        db.session.add(u)
        db.session.commit()
        return {
            "id": u.id,
            "identifiant": u.identifiant,
            "mot_de_passe": "admin123",
            "role": u.role,
        }


@pytest.fixture
def utilisateur_premiere_connexion(client):
    """Utilisateur en première connexion (doit changer le mot de passe)."""
    with app.app_context():
        u = Utilisateur(
            identifiant="nouveau@test.ca",
            mot_de_passe="temp1234",
            role="eleve",
            premiere_connexion=True,
        )
        db.session.add(u)
        db.session.commit()
        return {"id": u.id, "identifiant": u.identifiant, "mot_de_passe": "temp1234"}


@pytest.fixture
def parent_et_eleve(client):
    """Un parent et un élève en base pour CU-06 (lier parent-élève)."""
    with app.app_context():
        u_parent = Utilisateur(
            identifiant="parent@test.ca",
            mot_de_passe="p",
            role="parent",
            premiere_connexion=False,
        )
        db.session.add(u_parent)
        db.session.flush()

        parent = Parent(
            courriel="parent@test.ca",
            nom="Parent",
            prenom="Test",
            utilisateur_id=u_parent.id,
        )
        db.session.add(parent)
        db.session.flush()

        u_eleve = Utilisateur(
            identifiant="eleve@test.ca",
            mot_de_passe="e",
            role="eleve",
            premiere_connexion=False,
        )
        db.session.add(u_eleve)
        db.session.flush()

        eleve = Eleve(
            code_permanent="ELV001",
            nom="Eleve",
            prenom="Test",
            utilisateur_id=u_eleve.id,
        )
        db.session.add(eleve)
        db.session.commit()

        return {
            "parent_id": parent.id,
            "eleve_id": eleve.id,
            "user_parent_id": u_parent.id,
            "user_eleve_id": u_eleve.id,
        }


@pytest.fixture
def eleve_et_classe(client):
    """Crée un élève et une classe pour les tests CU-10 (affectation élève-classe)."""
    with app.app_context():
        u_eleve = Utilisateur(
            identifiant="eleve.affectation@test.ca",
            mot_de_passe="123",
            role="eleve",
            premiere_connexion=False,
        )
        db.session.add(u_eleve)
        db.session.flush()

        eleve = Eleve(
            code_permanent="AFFELV001",
            nom="Eleve",
            prenom="Affectation",
            utilisateur_id=u_eleve.id,
        )
        db.session.add(eleve)
        db.session.flush()

        classe = Classe(
            nom="Classe Test CU10", niveau="1ere annee", annee_scolaire="2025-2026"
        )
        db.session.add(classe)
        db.session.commit()

        return {
            "eleve_id": eleve.id,
            "classe_id": classe.id,
            "user_eleve_id": u_eleve.id,
        }


@pytest.fixture
def enseignant_et_classe(client):
    """Crée un enseignant et une classe pour les tests CU-11 (affectation enseignant-classe)."""
    with app.app_context():
        u_enseignant = Utilisateur(
            identifiant="enseignant.affectation@test.ca",
            mot_de_passe="123",
            role="enseignant",
            premiere_connexion=False,
        )
        db.session.add(u_enseignant)
        db.session.flush()

        enseignant = Enseignant(
            courriel="enseignant.affectation@test.ca",
            nom="Enseignant",
            prenom="Affectation",
            utilisateur_id=u_enseignant.id,
        )
        db.session.add(enseignant)
        db.session.flush()

        classe = Classe(
            nom="Classe Test CU11", niveau="2e annee", annee_scolaire="2025-2026"
        )
        db.session.add(classe)
        db.session.commit()

        return {
            "enseignant_id": enseignant.id,
            "classe_id": classe.id,
            "user_enseignant_id": u_enseignant.id,
        }


@pytest.fixture
def affectation_eleve_existante(client, eleve_et_classe):
    """Crée une affectation élève-classe existante pour les tests."""
    with app.app_context():
        from models import AffectationEleve

        affectation = AffectationEleve(
            eleve_id=eleve_et_classe["eleve_id"], classe_id=eleve_et_classe["classe_id"]
        )
        db.session.add(affectation)
        db.session.commit()

        return {
            "affectation_id": affectation.id,
            "eleve_id": eleve_et_classe["eleve_id"],
            "classe_id": eleve_et_classe["classe_id"],
        }


@pytest.fixture
def affectation_enseignant_existante(client, enseignant_et_classe):
    """Crée une affectation enseignant-classe existante pour les tests."""
    with app.app_context():
        from models import AffectationEnseignant

        affectation = AffectationEnseignant(
            enseignant_id=enseignant_et_classe["enseignant_id"],
            classe_id=enseignant_et_classe["classe_id"],
            matiere="Mathématiques",
        )
        db.session.add(affectation)
        db.session.commit()

        return {
            "affectation_id": affectation.id,
            "enseignant_id": enseignant_et_classe["enseignant_id"],
            "classe_id": enseignant_et_classe["classe_id"],
        }


# ========== Fixtures CU-13/CU-14 (Aboubacar) ==========
@pytest.fixture
def eleve_et_classe_pour_resultat(client):
    """Crée un élève et une classe pour les tests CU-13/CU-14 (résultats scolaires)."""
    with app.app_context():
        u_eleve = Utilisateur(
            identifiant="eleve.resultat@test.ca",
            mot_de_passe="123",
            role="eleve",
            premiere_connexion=False,
        )
        db.session.add(u_eleve)
        db.session.flush()

        eleve = Eleve(
            code_permanent="RESELV001",
            nom="Eleve",
            prenom="Resultat",
            utilisateur_id=u_eleve.id,
        )
        db.session.add(eleve)

        classe = Classe(
            nom="Classe Test CU13", niveau="3e annee", annee_scolaire="2025-2026"
        )
        db.session.add(classe)
        db.session.commit()

        return {
            "eleve_id": eleve.id,
            "classe_id": classe.id,
        }


@pytest.fixture
def resultat_existant(client, eleve_et_classe_pour_resultat):
    """Crée un résultat scolaire existant pour les tests CU-14."""
    with app.app_context():
        resultat = ResultatScolaire(
            eleve_id=eleve_et_classe_pour_resultat["eleve_id"],
            classe_id=eleve_et_classe_pour_resultat["classe_id"],
            note_finale=75.0
        )
        db.session.add(resultat)
        db.session.commit()

        return {
            "resultat_id": resultat.id,
            "eleve_id": eleve_et_classe_pour_resultat["eleve_id"],
            "classe_id": eleve_et_classe_pour_resultat["classe_id"],
            "note_finale": 75.0
        }


# ========== Fixture CU-16 (Sofiane) ==========
@pytest.fixture
def parent_avec_enfant_et_resultat(client):
    """Fixture complète : parent + enfant + lien + classe + résultat pour CU-16."""
    with app.app_context():
        u_parent = Utilisateur(
            identifiant="parent.test@uqam.ca",
            mot_de_passe="123",
            role="parent",
            premiere_connexion=False,
        )
        db.session.add(u_parent)
        db.session.flush()

        parent = Parent(
            courriel="parent.test@uqam.ca",
            nom="Parent",
            prenom="Test",
            utilisateur_id=u_parent.id,
        )
        db.session.add(parent)
        db.session.flush()

        u_eleve = Utilisateur(
            identifiant="eleve.test@uqam.ca",
            mot_de_passe="123",
            role="eleve",
            premiere_connexion=False,
        )
        db.session.add(u_eleve)
        db.session.flush()

        eleve = Eleve(
            code_permanent="TESTELEVE01",
            nom="Enfant",
            prenom="Junior",
            utilisateur_id=u_eleve.id,
        )
        db.session.add(eleve)
        db.session.flush()

        lien = ParentEleve(parent_id=parent.id, eleve_id=eleve.id)
        db.session.add(lien)

        classe = Classe(
            nom="Mathématiques",
            niveau="Secondaire 1",
            annee_scolaire="2025-2026",
        )
        db.session.add(classe)
        db.session.flush()

        resultat = ResultatScolaire(
            eleve_id=eleve.id,
            classe_id=classe.id,
            note_finale=95.0,
        )
        db.session.add(resultat)
        db.session.commit()

        return {
            "user_parent_id": u_parent.id,
            "user_eleve_id": u_eleve.id,
            "parent_id": parent.id,
            "eleve_id": eleve.id,
            "classe_id": classe.id,
            "resultat_id": resultat.id,
            "note_finale": 95.0,
        }
