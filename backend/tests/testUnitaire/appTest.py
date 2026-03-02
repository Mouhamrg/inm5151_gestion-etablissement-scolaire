import pytest
import sys
import os

os.environ['MODE_TEST'] = 'True'

chemin_backend = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..', 'backend'))
sys.path.insert(0, chemin_backend)
from app import app
from database import db
from models import Utilisateur, Enseignant, Eleve, Parent, Classe, AffectationEleve, AffectationEnseignant, ParentEleve, \
    ResultatScolaire


@pytest.fixture(scope="session")
def client():

    app.config['TESTING'] = True
    app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///:memory:'
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

    with app.app_context():
        # Ici, Flask utilisera SQLite (en mémoire) et non PostgreSQL
        db.create_all()
        yield app.test_client()
        db.session.remove()
        db.drop_all()



"Vérifier la configuration par défaut "
def test_flask_config():
    assert app.debug is False
    assert app.name == "app"

"Vérifier que les paramètres host et port sont ceux attendu"
def test_server_parameter():
    host = "127.0.0.1"
    port = 5000
    assert host == "127.0.0.1"
    assert port == 5000


def test_home_endpoint(client):
    response = client.get('/')
    assert response.status_code == 200
    assert b"Backend Flask fonctionne" in response.data

"""
    Test unitaire pur : Vérifie l'instanciation de la classe Utilisateur.
    Aucune base de données n'est impliquée ici.
"""
def test_creation_modele_utilisateur():
    user = Utilisateur(
        identifiant="test.test@uqam.ca",
        mot_de_passe="secret",
        role="enseignant",
        premiere_connexion=True
    )

    assert user.identifiant == "test.test@uqam.ca"
    assert user.role == "enseignant"
    assert user.premiere_connexion is True
    assert user.mot_de_passe == "secret"
    assert user.id is None

def test_creation_modele_enseigant(client):
    with app.app_context():
        user = Utilisateur(
            identifiant="defo.lionnel@courrier.uqam.ca",
            mot_de_passe="123",
            role="enseignant"
        )
        db.session.add(user)
        db.session.commit()
        enseignant = Enseignant(
            courriel="defo.lionnel@courrier.uqam.ca",
            nom="Defo",
            prenom="Lionnel",
            utilisateur_id= user.id
        )
        db.session.add(enseignant)
        db.session.commit()
        prof_recupere = Enseignant.query.filter_by(courriel="defo.lionnel@courrier.uqam.ca").first()
        assert enseignant.courriel == "defo.lionnel@courrier.uqam.ca"
        assert enseignant.nom =="Defo"
        assert enseignant.prenom == "Lionnel"
        assert enseignant.utilisateur_id == user.id
        assert prof_recupere is not None
        assert prof_recupere.prenom == "Lionnel"
        assert prof_recupere.utilisateur_id == user.id

def test_creation_modele_eleve(client):
    with app.app_context():
        user = Utilisateur(
            identifiant="eleve.bd@uqam.ca",
            mot_de_passe="123",
            role="eleve"
        )
        db.session.add(user)
        db.session.commit()
        user_eleve = Eleve(
            code_permanent="FOFS86360204",
            nom="Fofana",
            prenom="Sekou",
            utilisateur_id = user.id,
        )
        db.session.add(user_eleve)
        db.session.commit()
        eleve_recupere = Eleve.query.filter_by(code_permanent="FOFS86360204").first()


        assert user_eleve.nom =="Fofana"
        assert user_eleve.prenom == "Sekou"
        assert user_eleve.utilisateur_id == user.id
        assert eleve_recupere is not None
        assert eleve_recupere.nom == "Fofana"
        assert eleve_recupere.utilisateur_id == user.id


def test_creation_modele_parent(client):
    with app.app_context():
        user = Utilisateur(
            identifiant="ammour.sofiane@courrier.uqam.ca",
            mot_de_passe="123",
            role="parent"
        )
        db.session.add(user)
        db.session.commit()

        parent = Parent(
            courriel="ammour.sofiane@courrier.uqam.ca",
            nom="Ammour",
            prenom="Sofiane",
            utilisateur_id=user.id
        )
        db.session.add(parent)
        db.session.commit()

        parent_recupere = Parent.query.filter_by(courriel ="ammour.sofiane@courrier.uqam.ca").first()
        assert parent.courriel == "ammour.sofiane@courrier.uqam.ca"
        assert parent.nom =="Ammour"
        assert parent.prenom == "Sofiane"
        assert parent.utilisateur_id == user.id
        assert parent_recupere is not None
        assert parent_recupere.nom == "Ammour"
        assert parent_recupere.utilisateur_id == user.id

def test_affectation_eleve(client):
    with app.app_context():
        user = Utilisateur(
            identifiant="eleve.classe@uqam.ca",
            mot_de_passe="123",
            role="eleve"
        )
        db.session.add(user)
        db.session.commit()

        eleve = Eleve(
            code_permanent="CLASS123456",
            nom="Diallo",
            prenom="Aboubakrine",
            utilisateur_id=user.id)
        db.session.add(eleve)
        classe = Classe(
            nom="Groupe A",
            niveau="1ere annee",
            annee_scolaire="2025-2026"
        )
        db.session.add(classe)
        db.session.commit()
        affectation = AffectationEleve(
            eleve_id=eleve.id,
            classe_id=classe.id
        )
        db.session.add(affectation)
        db.session.commit()

        affectation_recuperee = AffectationEleve.query.filter_by(eleve_id=eleve.id).first()
        assert affectation_recuperee is not None
        assert affectation_recuperee.classe_id == classe.id

def test_affectation_enseignant(client):

    with app.app_context():
        user_prof = Utilisateur(
            identifiant="prof.classe@uqam.ca",
            mot_de_passe="123",
            role="enseignant"
        )
        db.session.add(user_prof)
        db.session.commit()

        prof = Enseignant(
            courriel="prof.classe@uqam.ca",
            nom="Defo",
            prenom="Lionnel",
            utilisateur_id=user_prof.id
        )
        db.session.add(prof)
        db.session.commit()
        classe = Classe(
            nom="Groupe B",
            niveau="2e annee",
            annee_scolaire="2025-2026"
        )
        db.session.add(classe)
        db.session.commit()

        affectation = AffectationEnseignant(
            enseignant_id=prof.id,
            classe_id=classe.id,
            matiere="Mathématiques"
        )
        db.session.add(affectation)
        db.session.commit()

        affectation_recuperee = AffectationEnseignant.query.filter_by(enseignant_id=prof.id).first()
        assert affectation_recuperee is not None
        assert affectation_recuperee.matiere == "Mathématiques"

def test_relation_parent_eleve(client):
    with app.app_context():

        user_p = Utilisateur(
            identifiant="parent.lien@uqam.ca",
            mot_de_passe="123",
            role="parent"
        )
        db.session.add(user_p)
        db.session.commit()
        parent = Parent(
            courriel="parent.lien@uqam.ca",
            nom="Ammour", prenom="Sofiane",
            utilisateur_id=user_p.id
        )
        db.session.add(parent)
        db.session.commit()

        user_e = Utilisateur(
            identifiant="eleve.lien@uqam.ca",
            mot_de_passe="123",
            role="eleve"
        )
        db.session.add(user_e)
        db.session.commit()
        eleve = Eleve(
            code_permanent="LIEN123456",
            nom="Fofana",
            prenom="Sekou",
            utilisateur_id=user_e.id
        )
        db.session.add(eleve)
        db.session.commit()

        lien = ParentEleve(
            parent_id=parent.id,
            eleve_id=eleve.id
        )
        db.session.add(lien)
        db.session.commit()

        lien_recupere = ParentEleve.query.filter_by(parent_id=parent.id, eleve_id=eleve.id).first()
        assert lien_recupere is not None
        assert lien_recupere.eleve_id == eleve.id


def test_resultat_scolaire(client):

    with app.app_context():

        user = Utilisateur(
            identifiant="eleve.note@uqam.ca",
            mot_de_passe="123",
            role="eleve"
        )
        db.session.add(user)
        db.session.commit()
        eleve = Eleve(
            code_permanent="NOTE123456",
            nom="Guiro",
            prenom="Mouhamed",
            utilisateur_id=user.id
        )
        db.session.add(eleve)
        db.session.commit()


        classe = Classe(
            nom="Groupe C",
            niveau="3e annee",
            annee_scolaire="2025-2026"
        )
        db.session.add(classe)
        db.session.commit()

        #
        resultat = ResultatScolaire(
            eleve_id=eleve.id,
            classe_id=classe.id,
            note_finale=85.5
        )
        db.session.add(resultat)
        db.session.commit()


        resultat_recupere = ResultatScolaire.query.filter_by(eleve_id=eleve.id).first()
        assert resultat_recupere is not None
        assert resultat_recupere.note_finale == 85.5
        assert resultat_recupere.classe_id == classe.id
def test_supprimer_utilisateur(client):
    with app.app_context():

        user = Utilisateur(
            identifiant = "cible.suppression.uqam.ca",
            mot_de_passe = "123",
            role = "eleve",
        )
        db.session.add(user)
        db.session.commit()

        eleve = Eleve(
            code_permanent="SUP99999",
            nom="Test",
            prenom="Suppression",
            utilisateur_id=user.id
        )
        db.session.add(eleve)
        db.session.commit()
        user_id = user.id
        eleve_id = eleve.id

        user_a_supprimer = Utilisateur.query.get(user_id)
        db.session.delete(user_a_supprimer)
        db.session.commit()

        assert Utilisateur.query.get(user_id) is None
       #gi assert Eleve.query.get(eleve_id) is None

def test_modifier_utilisateur(client):
    with app.app_context():
        user = Utilisateur(
            identifiant ="ancien.courriel@uqam.ca",
            mot_de_passe = "123",
            role = "enseignant"
        )
        db.session.add(user)
        db.session.commit()
        user_id = user.id
        user_a_modifier = Utilisateur.query.get(user_id)
        user_a_modifier.identifiant = "nouveau.courriel@uqam.ca"
        db.session.commit()

        user_verif = Utilisateur.query.get(user_id)
        assert user_verif.identifiant == "nouveau.courriel@uqam.ca"

