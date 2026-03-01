"""
Configuration pytest pour les tests d'intégration backend.
Utilise SQLite en mémoire (pas la base PostgreSQL de dev).
"""
import os
import pytest

# À faire avant tout import de app pour que TESTING soit pris en compte
os.environ["TESTING"] = "1"

from app import app
from database import db
from models import Utilisateur, Parent, Eleve, ParentEleve


@pytest.fixture(scope="function")
def client():
    """Client HTTP Flask avec base vide pour chaque test."""
    with app.test_client() as c:
        with app.app_context():
            db.create_all()
            yield c
            db.drop_all()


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
        return {"id": u.id, "identifiant": u.identifiant, "mot_de_passe": "admin123", "role": u.role}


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
        db.session.commit()
        parent = Parent(
            courriel="parent@test.ca",
            nom="Parent",
            prenom="Test",
            utilisateur_id=u_parent.id,
        )
        db.session.add(parent)
        db.session.commit()

        u_eleve = Utilisateur(
            identifiant="eleve@test.ca",
            mot_de_passe="e",
            role="eleve",
            premiere_connexion=False,
        )
        db.session.add(u_eleve)
        db.session.commit()
        eleve = Eleve(
            code_permanent="ELV001",
            nom="Eleve",
            prenom="Test",
            utilisateur_id=u_eleve.id,
        )
        db.session.add(eleve)
        db.session.commit()
        return {"parent_id": parent.id, "eleve_id": eleve.id}
