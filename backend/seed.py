from app import app
from database import db
from models import Utilisateur, Eleve, Enseignant, Parent

with app.app_context():
    # 1. Admin - Aboubacar Niang
    admin = Utilisateur(
        identifiant="niang.aboubacar@courrier.uqam.ca",
        mot_de_passe="admin123",
        role="admin",
        premiere_connexion=False
    )
    db.session.add(admin)

    # 2. Enseignant - Lionnel Defo
    user_ens = Utilisateur(
        identifiant="defo.lionnel@courrier.uqam.ca",
        mot_de_passe="prof123",
        role="enseignant",
        premiere_connexion=False
    )
    db.session.add(user_ens)
    db.session.commit()

    enseignant = Enseignant(
        courriel="defo.lionnel@courrier.uqam.ca",
        nom="Defo",
        prenom="Lionnel",
        utilisateur_id=user_ens.id
    )
    db.session.add(enseignant)

    # 3. Parent - Sofiane Ammour
    user_parent = Utilisateur(
        identifiant="ammour.sofiane@courrier.uqam.ca",
        mot_de_passe="parent123",
        role="parent",
        premiere_connexion=False
    )
    db.session.add(user_parent)
    db.session.commit()

    parent = Parent(
        courriel="ammour.sofiane@courrier.uqam.ca",
        nom="Ammour",
        prenom="Sofiane",
        utilisateur_id=user_parent.id
    )
    db.session.add(parent)

    # 4. Élève - Sekou Fofana
    user_eleve1 = Utilisateur(
        identifiant="FOFS86360204",
        mot_de_passe="eleve123",
        role="eleve",
        premiere_connexion=False
    )
    db.session.add(user_eleve1)
    db.session.commit()

    eleve1 = Eleve(
        code_permanent="FOFS86360204",
        nom="Fofana",
        prenom="Sekou",
        utilisateur_id=user_eleve1.id
    )
    db.session.add(eleve1)

    # 5. Élève - Mouhamed Guiro (code temporaire)
    user_eleve2 = Utilisateur(
        identifiant="GUIM00000000",
        mot_de_passe="eleve123",
        role="eleve",
        premiere_connexion=False
    )
    db.session.add(user_eleve2)
    db.session.commit()

    eleve2 = Eleve(
        code_permanent="GUIM00000000",
        nom="Guiro",
        prenom="Mouhamed",
        utilisateur_id=user_eleve2.id
    )
    db.session.add(eleve2)

    # 6. Élève - Aboubakrine Diallo (code temporaire)
    user_eleve3 = Utilisateur(
        identifiant="DIAA00000000",
        mot_de_passe="eleve123",
        role="eleve",
        premiere_connexion=False
    )
    db.session.add(user_eleve3)
    db.session.commit()

    eleve3 = Eleve(
        code_permanent="DIAA00000000",
        nom="Diallo",
        prenom="Aboubakrine",
        utilisateur_id=user_eleve3.id
    )
    db.session.add(eleve3)

    db.session.commit()
    print("Donnees ajoutees avec succes!")