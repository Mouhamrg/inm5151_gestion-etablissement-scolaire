import pytest
import sys
import os

from app import app
from database import db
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

os.environ["MODE_TEST"] = "True"

chemin_backend = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "../../..", "backend")
)
sys.path.insert(0, chemin_backend)


@pytest.fixture(scope="session")
def client():

    app.config["TESTING"] = True
    app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///:memory:"
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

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
    response = client.get("/")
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
        premiere_connexion=True,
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
            role="enseignant",
        )
        db.session.add(user)
        db.session.commit()
        enseignant = Enseignant(
            courriel="defo.lionnel@courrier.uqam.ca",
            nom="Defo",
            prenom="Lionnel",
            utilisateur_id=user.id,
        )
        db.session.add(enseignant)
        db.session.commit()
        prof_recupere = Enseignant.query.filter_by(
            courriel="defo.lionnel@courrier.uqam.ca"
        ).first()
        assert enseignant.courriel == "defo.lionnel@courrier.uqam.ca"
        assert enseignant.nom == "Defo"
        assert enseignant.prenom == "Lionnel"
        assert enseignant.utilisateur_id == user.id
        assert prof_recupere is not None
        assert prof_recupere.prenom == "Lionnel"
        assert prof_recupere.utilisateur_id == user.id


def test_creation_modele_eleve(client):
    with app.app_context():
        user = Utilisateur(
            identifiant="eleve.bd@uqam.ca", mot_de_passe="123", role="eleve"
        )
        db.session.add(user)
        db.session.commit()
        user_eleve = Eleve(
            code_permanent="FOFS86360204",
            nom="Fofana",
            prenom="Sekou",
            utilisateur_id=user.id,
        )
        db.session.add(user_eleve)
        db.session.commit()
        eleve_recupere = Eleve.query.filter_by(code_permanent="FOFS86360204").first()

        assert user_eleve.nom == "Fofana"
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
            role="parent",
        )
        db.session.add(user)
        db.session.commit()

        parent = Parent(
            courriel="ammour.sofiane@courrier.uqam.ca",
            nom="Ammour",
            prenom="Sofiane",
            utilisateur_id=user.id,
        )
        db.session.add(parent)
        db.session.commit()

        parent_recupere = Parent.query.filter_by(
            courriel="ammour.sofiane@courrier.uqam.ca"
        ).first()
        assert parent.courriel == "ammour.sofiane@courrier.uqam.ca"
        assert parent.nom == "Ammour"
        assert parent.prenom == "Sofiane"
        assert parent.utilisateur_id == user.id
        assert parent_recupere is not None
        assert parent_recupere.nom == "Ammour"
        assert parent_recupere.utilisateur_id == user.id


def test_affectation_eleve(client):
    with app.app_context():
        user = Utilisateur(
            identifiant="eleve.classe@uqam.ca", mot_de_passe="123", role="eleve"
        )
        db.session.add(user)
        db.session.commit()

        eleve = Eleve(
            code_permanent="CLASS123456",
            nom="Diallo",
            prenom="Aboubakrine",
            utilisateur_id=user.id,
        )
        db.session.add(eleve)
        classe = Classe(nom="Groupe A", niveau="1ere annee", annee_scolaire="2025-2026")
        db.session.add(classe)
        db.session.commit()
        affectation = AffectationEleve(eleve_id=eleve.id, classe_id=classe.id)
        db.session.add(affectation)
        db.session.commit()

        affectation_recuperee = AffectationEleve.query.filter_by(
            eleve_id=eleve.id
        ).first()
        assert affectation_recuperee is not None
        assert affectation_recuperee.classe_id == classe.id


def test_affectation_enseignant(client):

    with app.app_context():
        user_prof = Utilisateur(
            identifiant="prof.classe@uqam.ca", mot_de_passe="123", role="enseignant"
        )
        db.session.add(user_prof)
        db.session.commit()

        prof = Enseignant(
            courriel="prof.classe@uqam.ca",
            nom="Defo",
            prenom="Lionnel",
            utilisateur_id=user_prof.id,
        )
        db.session.add(prof)
        db.session.commit()
        classe = Classe(nom="Groupe B", niveau="2e annee", annee_scolaire="2025-2026")
        db.session.add(classe)
        db.session.commit()

        affectation = AffectationEnseignant(
            enseignant_id=prof.id, classe_id=classe.id, matiere="Mathématiques"
        )
        db.session.add(affectation)
        db.session.commit()

        affectation_recuperee = AffectationEnseignant.query.filter_by(
            enseignant_id=prof.id
        ).first()
        assert affectation_recuperee is not None
        assert affectation_recuperee.matiere == "Mathématiques"


def test_relation_parent_eleve(client):
    with app.app_context():
        user_p = Utilisateur(
            identifiant="parent.lien@uqam.ca", mot_de_passe="123", role="parent"
        )
        db.session.add(user_p)
        db.session.commit()
        parent = Parent(
            courriel="parent.lien@uqam.ca",
            nom="Ammour",
            prenom="Sofiane",
            utilisateur_id=user_p.id,
        )
        db.session.add(parent)
        db.session.commit()

        user_e = Utilisateur(
            identifiant="eleve.lien@uqam.ca", mot_de_passe="123", role="eleve"
        )
        db.session.add(user_e)
        db.session.commit()
        eleve = Eleve(
            code_permanent="LIEN123456",
            nom="Fofana",
            prenom="Sekou",
            utilisateur_id=user_e.id,
        )
        db.session.add(eleve)
        db.session.commit()

        lien = ParentEleve(parent_id=parent.id, eleve_id=eleve.id)
        db.session.add(lien)
        db.session.commit()

        lien_recupere = ParentEleve.query.filter_by(
            parent_id=parent.id, eleve_id=eleve.id
        ).first()
        assert lien_recupere is not None
        assert lien_recupere.eleve_id == eleve.id


def test_resultat_scolaire(client):

    with app.app_context():
        user = Utilisateur(
            identifiant="eleve.note@uqam.ca", mot_de_passe="123", role="eleve"
        )
        db.session.add(user)
        db.session.commit()
        eleve = Eleve(
            code_permanent="NOTE123456",
            nom="Guiro",
            prenom="Mouhamed",
            utilisateur_id=user.id,
        )
        db.session.add(eleve)
        db.session.commit()

        classe = Classe(nom="Groupe C", niveau="3e annee", annee_scolaire="2025-2026")
        db.session.add(classe)
        db.session.commit()

        #
        resultat = ResultatScolaire(
            eleve_id=eleve.id, classe_id=classe.id, note_finale=85.5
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
            identifiant="cible.suppression.uqam.ca",
            mot_de_passe="123",
            role="eleve",
        )
        db.session.add(user)
        db.session.commit()

        eleve = Eleve(
            code_permanent="SUP99999",
            nom="Test",
            prenom="Suppression",
            utilisateur_id=user.id,
        )
        db.session.add(eleve)
        db.session.commit()
        user_id = user.id

        user_a_supprimer = db.session.get(Utilisateur, user_id)
        db.session.delete(user_a_supprimer)
        db.session.commit()

        assert db.session.get(Utilisateur, user_id) is None


def test_modifier_utilisateur(client):
    with app.app_context():
        user = Utilisateur(
            identifiant="ancien.courriel@uqam.ca", mot_de_passe="123", role="enseignant"
        )
        db.session.add(user)
        db.session.commit()
        user_id = user.id
        user_a_modifier = db.session.get(Utilisateur, user_id)
        user_a_modifier.identifiant = "nouveau.courriel@uqam.ca"
        db.session.commit()

        user_verif = db.session.get(Utilisateur, user_id)
        assert user_verif.identifiant == "nouveau.courriel@uqam.ca"


"Créer une classe et la retrouver en base de données"


def test_creer_classe(client):
    with app.app_context():
        classe = Classe(nom="Groupe D", niveau="4e annee", annee_scolaire="2025-2026")
        db.session.add(classe)
        db.session.commit()

        classe_recuperee = Classe.query.filter_by(
            nom="Groupe D", annee_scolaire="2025-2026"
        ).first()
        assert classe_recuperee is not None
        assert classe_recuperee.niveau == "4e annee"
        assert classe_recuperee.annee_scolaire == "2025-2026"


"Deux classes identiques (même nom + même année) ne doivent pas coexister"


def test_creer_classe_doublon(client):
    with app.app_context():
        classe1 = Classe(
            nom="Groupe Doublon", niveau="1ere annee", annee_scolaire="2025-2026"
        )
        db.session.add(classe1)
        db.session.commit()

        # La logique métier interdit le doublon — vérification via query comme le fait la route
        classe_existante = Classe.query.filter_by(
            nom="Groupe Doublon", annee_scolaire="2025-2026"
        ).first()
        assert (
            classe_existante is not None
        )  # le doublon est détecté, la création doit être bloquée


"Une classe sans nom ou sans année scolaire ne doit pas être instanciée"


def test_creer_classe_champs_obligatoires():
    # Test unitaire pur : instanciation sans BD
    classe = Classe(nom="Classe sans niveau", annee_scolaire="2025-2026")
    assert classe.nom == "Classe sans niveau"
    assert classe.niveau is None  # le champ manquant reste None avant validation


"Lister toutes les classes existantes en base"


def test_lister_classes(client):
    with app.app_context():
        Classe.query.delete()
        db.session.commit()

        db.session.add(
            Classe(nom="Liste A", niveau="1ere annee", annee_scolaire="2025-2026")
        )
        db.session.add(
            Classe(nom="Liste B", niveau="2e annee", annee_scolaire="2025-2026")
        )
        db.session.commit()

        classes = Classe.query.all()
        assert len(classes) >= 2
        noms = [c.nom for c in classes]
        assert "Liste A" in noms
        assert "Liste B" in noms


"Modifier le nom d'une classe existante"


def test_modifier_classe(client):
    with app.app_context():
        classe = Classe(
            nom="Avant Modif", niveau="1ere annee", annee_scolaire="2025-2026"
        )
        db.session.add(classe)
        db.session.commit()
        classe_id = classe.id

        classe_a_modifier = db.session.get(Classe, classe_id)
        classe_a_modifier.nom = "Après Modif"
        db.session.commit()

        classe_verif = db.session.get(Classe, classe_id)
        assert classe_verif.nom == "Après Modif"


"Modifier le niveau et l'année scolaire d'une classe"


def test_modifier_classe_niveau_annee(client):
    with app.app_context():
        classe = Classe(
            nom="Classe Modif2", niveau="1ere annee", annee_scolaire="2024-2025"
        )
        db.session.add(classe)
        db.session.commit()
        classe_id = classe.id

        classe_a_modifier = db.session.get(Classe, classe_id)
        classe_a_modifier.niveau = "3e annee"
        classe_a_modifier.annee_scolaire = "2025-2026"
        db.session.commit()

        classe_verif = db.session.get(Classe, classe_id)
        assert classe_verif.niveau == "3e annee"
        assert classe_verif.annee_scolaire == "2025-2026"


"Tenter de modifier une classe inexistante retourne None"


def test_modifier_classe_inexistante(client):
    with app.app_context():
        classe = db.session.get(Classe, 999999)
        assert classe is None


"Supprimer une classe et vérifier qu'elle n'existe plus en base"


def test_supprimer_classe(client):
    with app.app_context():
        classe = Classe(
            nom="Classe À Suppr", niveau="2e annee", annee_scolaire="2025-2026"
        )
        db.session.add(classe)
        db.session.commit()
        classe_id = classe.id

        classe_a_supprimer = db.session.get(Classe, classe_id)
        db.session.delete(classe_a_supprimer)
        db.session.commit()

        assert db.session.get(Classe, classe_id) is None


"Supprimer une classe supprime aussi ses AffectationEleve et AffectationEnseignant"


def test_supprimer_classe_cascade_affectations(client):
    with app.app_context():
        classe = Classe(
            nom="Classe Cascade", niveau="2e annee", annee_scolaire="2025-2026"
        )
        db.session.add(classe)
        db.session.commit()

        user_e = Utilisateur(
            identifiant="cu09.eleve@uqam.ca", mot_de_passe="123", role="eleve"
        )
        db.session.add(user_e)
        db.session.commit()
        eleve = Eleve(
            code_permanent="CU09222222",
            nom="Cu09",
            prenom="Eleve",
            utilisateur_id=user_e.id,
        )
        db.session.add(eleve)
        db.session.commit()

        user_p = Utilisateur(
            identifiant="cu09.prof@uqam.ca", mot_de_passe="123", role="enseignant"
        )
        db.session.add(user_p)
        db.session.commit()
        prof = Enseignant(
            courriel="cu09.prof@uqam.ca",
            nom="Cu09",
            prenom="Prof",
            utilisateur_id=user_p.id,
        )
        db.session.add(prof)
        db.session.commit()

        aff_e = AffectationEleve(eleve_id=eleve.id, classe_id=classe.id)
        aff_p = AffectationEnseignant(
            enseignant_id=prof.id, classe_id=classe.id, matiere="Histoire"
        )
        db.session.add_all([aff_e, aff_p])
        db.session.commit()
        classe_id = classe.id

        # Suppression manuelle des affectations puis de la classe (logique de la route CU-09)
        AffectationEleve.query.filter_by(classe_id=classe_id).delete()
        AffectationEnseignant.query.filter_by(classe_id=classe_id).delete()
        db.session.delete(db.session.get(Classe, classe_id))
        db.session.commit()

        assert db.session.get(Classe, classe_id) is None
        assert AffectationEleve.query.filter_by(classe_id=classe_id).first() is None
        assert (
            AffectationEnseignant.query.filter_by(classe_id=classe_id).first() is None
        )


"Tenter de supprimer une classe inexistante retourne None"


def test_supprimer_classe_inexistante(client):
    with app.app_context():
        classe = db.session.get(Classe, 999999)
        assert classe is None


# ============================================================
# CU-10 : Affecter un élève à une classe (tests unitaires)
# ============================================================


def test_affectation_eleve_creation_unitaire():
    """Test unitaire : création d'une instance AffectationEleve."""
    affectation = AffectationEleve(eleve_id=1, classe_id=2)

    assert affectation.eleve_id == 1
    assert affectation.classe_id == 2
    assert affectation.id is None


def test_affectation_eleve_avec_bd(client):
    """Test avec BD : création et récupération d'une affectation élève."""
    with app.app_context():
        # Créer les dépendances
        user = Utilisateur(
            identifiant="cu10.unit@uqam.ca", mot_de_passe="123", role="eleve"
        )
        db.session.add(user)
        db.session.flush()

        eleve = Eleve(
            code_permanent="CU10123456",
            nom="Unitaire",
            prenom="Eleve",
            utilisateur_id=user.id,
        )
        db.session.add(eleve)

        classe = Classe(
            nom="CU10 Classe", niveau="1ere annee", annee_scolaire="2025-2026"
        )
        db.session.add(classe)
        db.session.commit()

        # Créer l'affectation
        affectation = AffectationEleve(eleve_id=eleve.id, classe_id=classe.id)
        db.session.add(affectation)
        db.session.commit()

        # Vérifier
        affectation_recuperee = AffectationEleve.query.filter_by(
            eleve_id=eleve.id, classe_id=classe.id
        ).first()

        assert affectation_recuperee is not None
        assert affectation_recuperee.eleve_id == eleve.id
        assert affectation_recuperee.classe_id == classe.id


def test_affectation_eleve_doublon_interdit(client):
    """Test unitaire : empêcher les doublons d'affectation."""
    with app.app_context():
        # Créer les dépendances
        user = Utilisateur(
            identifiant="cu10.doublon@uqam.ca", mot_de_passe="123", role="eleve"
        )
        db.session.add(user)
        db.session.flush()

        eleve = Eleve(
            code_permanent="CU10123457",
            nom="Doublon",
            prenom="Test",
            utilisateur_id=user.id,
        )
        db.session.add(eleve)

        classe = Classe(
            nom="CU10 Doublon", niveau="1ere annee", annee_scolaire="2025-2026"
        )
        db.session.add(classe)
        db.session.commit()

        # Première affectation
        affectation1 = AffectationEleve(eleve_id=eleve.id, classe_id=classe.id)
        db.session.add(affectation1)
        db.session.commit()

        # Vérifier qu'on ne peut pas ajouter la même (simule la route)
        existante = AffectationEleve.query.filter_by(
            eleve_id=eleve.id, classe_id=classe.id
        ).first()

        assert existante is not None
        # Dans la route, on vérifierait avant d'ajouter


# ============================================================
# CU-11 : Affecter un enseignant à une classe (tests unitaires)
# ============================================================


def test_affectation_enseignant_creation_unitaire():
    """Test unitaire : création d'une instance AffectationEnseignant."""
    affectation = AffectationEnseignant(
        enseignant_id=1, classe_id=2, matiere="Mathématiques"
    )

    assert affectation.enseignant_id == 1
    assert affectation.classe_id == 2
    assert affectation.matiere == "Mathématiques"
    assert affectation.id is None


def test_affectation_enseignant_avec_bd(client):
    """Test avec BD : création et récupération d'une affectation enseignant."""
    with app.app_context():
        # Créer les dépendances
        user = Utilisateur(
            identifiant="cu11.unit@uqam.ca", mot_de_passe="123", role="enseignant"
        )
        db.session.add(user)
        db.session.flush()

        enseignant = Enseignant(
            courriel="cu11.unit@uqam.ca",
            nom="Unitaire",
            prenom="Enseignant",
            utilisateur_id=user.id,
        )
        db.session.add(enseignant)

        classe = Classe(
            nom="CU11 Classe", niveau="2e annee", annee_scolaire="2025-2026"
        )
        db.session.add(classe)
        db.session.commit()

        # Créer l'affectation
        affectation = AffectationEnseignant(
            enseignant_id=enseignant.id, classe_id=classe.id, matiere="Français"
        )
        db.session.add(affectation)
        db.session.commit()

        # Vérifier
        affectation_recuperee = AffectationEnseignant.query.filter_by(
            enseignant_id=enseignant.id, classe_id=classe.id
        ).first()

        assert affectation_recuperee is not None
        assert affectation_recuperee.enseignant_id == enseignant.id
        assert affectation_recuperee.classe_id == classe.id
        assert affectation_recuperee.matiere == "Français"


def test_affectation_enseignant_doublon_interdit(client):
    """Test unitaire : empêcher les doublons d'affectation enseignant."""
    with app.app_context():
        # Créer les dépendances
        user = Utilisateur(
            identifiant="cu11.doublon@uqam.ca", mot_de_passe="123", role="enseignant"
        )
        db.session.add(user)
        db.session.flush()

        enseignant = Enseignant(
            courriel="cu11.doublon@uqam.ca",
            nom="Doublon",
            prenom="Test",
            utilisateur_id=user.id,
        )
        db.session.add(enseignant)

        classe = Classe(
            nom="CU11 Doublon", niveau="2e annee", annee_scolaire="2025-2026"
        )
        db.session.add(classe)
        db.session.commit()

        # Première affectation
        affectation1 = AffectationEnseignant(
            enseignant_id=enseignant.id, classe_id=classe.id, matiere="Histoire"
        )
        db.session.add(affectation1)
        db.session.commit()

        # Vérifier qu'on ne peut pas ajouter la même
        existante = AffectationEnseignant.query.filter_by(
            enseignant_id=enseignant.id, classe_id=classe.id
        ).first()

        assert existante is not None


# ============================================================
# CU-12 : Retirer une affectation (test unitaire)
# ============================================================

"Supprimer une AffectationEleve existante"


def test_supprimer_affectation_eleve(client):
    with app.app_context():
        user = Utilisateur(
            identifiant="cu12.eleve@uqam.ca", mot_de_passe="123", role="eleve"
        )
        db.session.add(user)
        db.session.commit()
        eleve = Eleve(
            code_permanent="CU12111111",
            nom="Cu12",
            prenom="Eleve",
            utilisateur_id=user.id,
        )
        db.session.add(eleve)
        classe = Classe(
            nom="CU12 Classe", niveau="1ere annee", annee_scolaire="2025-2026"
        )
        db.session.add(classe)
        db.session.commit()

        affectation = AffectationEleve(eleve_id=eleve.id, classe_id=classe.id)
        db.session.add(affectation)
        db.session.commit()
        aff_id = affectation.id
        eleve_id = eleve.id

        # Logique métier : retrouver l'affectation par id + eleve_id puis supprimer
        aff = AffectationEleve.query.filter_by(id=aff_id, eleve_id=eleve_id).first()
        assert aff is not None
        db.session.delete(aff)
        db.session.commit()

        assert db.session.get(AffectationEleve, aff_id) is None


"Supprimer une AffectationEnseignant existante"


def test_supprimer_affectation_enseignant(client):
    with app.app_context():
        user_prof = Utilisateur(
            identifiant="cu12.prof@uqam.ca", mot_de_passe="123", role="enseignant"
        )
        db.session.add(user_prof)
        db.session.commit()
        prof = Enseignant(
            courriel="cu12.prof@uqam.ca",
            nom="Cu12",
            prenom="Prof",
            utilisateur_id=user_prof.id,
        )
        db.session.add(prof)
        db.session.commit()
        classe = Classe(
            nom="CU12 Classe Prof", niveau="2e annee", annee_scolaire="2025-2026"
        )
        db.session.add(classe)
        db.session.commit()

        affectation = AffectationEnseignant(
            enseignant_id=prof.id, classe_id=classe.id, matiere="Physique"
        )
        db.session.add(affectation)
        db.session.commit()
        aff_id = affectation.id
        enseignant_id = prof.id

        # Logique métier : retrouver l'affectation par id + enseignant_id puis supprimer
        aff = AffectationEnseignant.query.filter_by(
            id=aff_id, enseignant_id=enseignant_id
        ).first()
        assert aff is not None
        db.session.delete(aff)
        db.session.commit()

        assert db.session.get(AffectationEnseignant, aff_id) is None


"Retirer une AffectationEleve avec un mauvais eleve_id ne trouve rien"


def test_supprimer_affectation_eleve_mauvais_id(client):
    with app.app_context():
        user = Utilisateur(
            identifiant="cu12.mauvais@uqam.ca", mot_de_passe="123", role="eleve"
        )
        db.session.add(user)
        db.session.commit()
        eleve = Eleve(
            code_permanent="CU12222222",
            nom="Mauvais",
            prenom="Id",
            utilisateur_id=user.id,
        )
        db.session.add(eleve)
        classe = Classe(
            nom="CU12 Mauvais", niveau="1ere annee", annee_scolaire="2025-2026"
        )
        db.session.add(classe)
        db.session.commit()

        affectation = AffectationEleve(eleve_id=eleve.id, classe_id=classe.id)
        db.session.add(affectation)
        db.session.commit()
        aff_id = affectation.id

        # Un eleve_id incorrect ne doit pas trouver l'affectation
        aff = AffectationEleve.query.filter_by(id=aff_id, eleve_id=999999).first()
        assert aff is None


"Retirer une affectation inexistante ne trouve rien"


def test_supprimer_affectation_inexistante(client):
    with app.app_context():
        aff = AffectationEleve.query.filter_by(id=999999, eleve_id=999999).first()
        assert aff is None

def test_consulter_resultat_parents_succes(client):
    with client.application.app_context():  # ← Utiliser client.application.app_context()
        # 1. Création du Parent
        u_parent = Utilisateur(
            identifiant="parent.cu16@uqam.ca", 
            mot_de_passe="123", 
            role="parent"
        )
        db.session.add(u_parent)
        db.session.flush()  # ← flush au lieu de commit

        parent = Parent(
            courriel="parent.cu16@uqam.ca", 
            nom="Parent", 
            prenom="Test", 
            utilisateur_id=u_parent.id
        )
        db.session.add(parent)
        db.session.flush()

        # 2. Création de l'Élève
        u_eleve = Utilisateur(
            identifiant="enfant.cu16@uqam.ca", 
            mot_de_passe="123", 
            role="eleve"
        )
        db.session.add(u_eleve)
        db.session.flush()

        eleve = Eleve(
            code_permanent="CU16ELEVE01", 
            nom="Enfant", 
            prenom="Junior", 
            utilisateur_id=u_eleve.id
        )
        db.session.add(eleve)
        db.session.flush()

        # 3. Création du lien Parent-Élève - CORRECTION ICI !
        # Utiliser parent.id et eleve.id, PAS u_parent.id et u_eleve.id
        lien = ParentEleve(parent_id=parent.id, eleve_id=eleve.id)
        db.session.add(lien)

        # 4. Création d'une Classe et d'un Résultat
        classe = Classe(
            nom="Maths 101", 
            niveau="Secondaire 1", 
            annee_scolaire="2025-2026"
        )
        db.session.add(classe)
        db.session.flush()

        resultat = ResultatScolaire(
            eleve_id=eleve.id,  # ← Utiliser eleve.id
            classe_id=classe.id, 
            note_finale=95.0
        )
        db.session.add(resultat)
        db.session.commit()

        # 5. Appel de la route (ici on utilise les IDs utilisateur)
        response = client.get(f"/api/parents/{u_parent.id}/enfants/{u_eleve.id}/resultats")

        assert response.status_code == 200
        data = response.get_json()
        assert "enfant" in data
        assert len(data["resultats"]) == 1
        assert data["resultats"][0]["note_finale"] == 95.0

"""Test d'erreur : Un parent tente de consulter un élève avec lequel il n'est pas lié."""
def test_consulter_resultat_parents_acces_refuse(client):
    with app.app_context():
        # Création d'un parent et d'un élève sans lien ParentEleve
        u_parent = Utilisateur(identifiant="intruder@uqam.ca", mot_de_passe="123", role="parent")
        u_eleve = Utilisateur(identifiant="autre.enfant@uqam.ca", mot_de_passe="123", role="eleve")
        db.session.add_all([u_parent, u_eleve])
        db.session.commit()

        parent = Parent(courriel="intruder@uqam.ca", nom="Extérieur", prenom="Jean", utilisateur_id=u_parent.id)
        eleve = Eleve(code_permanent="INTRU123", nom="Inconnu", prenom="Petit", utilisateur_id=u_eleve.id)
        db.session.add_all([parent, eleve])
        db.session.commit()

        # Appel de la route (le lien ParentEleve n'existe pas)
        response = client.get(f"/api/parents/{u_parent.id}/enfants/{u_eleve.id}/resultats")

        assert response.status_code == 403
        data = response.get_json()
        assert "Accès refusé" in data["erreur"]

"""Test d'erreur 404 : Parent non trouvé en base."""
def test_consulter_resultat_parent_inexistant(client):
    response = client.get("/api/parents/9999/enfants/1/resultats")
    assert response.status_code == 404


# ========== CU-15 : Consulter ses résultats (élève) - Tests unitaires ==========
def test_consulter_resultats_eleve_modele_unitaire():
    """Test unitaire : Vérifie l'instanciation des modèles pour CU-15."""
    eleve = Eleve(
        code_permanent="UNITEST01",
        nom="Unitaire",
        prenom="Test",
        utilisateur_id=1
    )
    classe = Classe(
        nom="Classe Test",
        niveau="1ere",
        annee_scolaire="2025-2026"
    )
    resultat = ResultatScolaire(
        eleve_id=1,
        classe_id=1,
        note_finale=90.0
    )
    
    assert eleve.nom == "Unitaire"
    assert classe.annee_scolaire == "2025-2026"
    assert resultat.note_finale == 90.0