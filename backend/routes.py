from flask import Blueprint, jsonify, request
from database import db
from models import (
    Utilisateur,
    Eleve,
    Enseignant,
    Parent,
    ParentEleve,
    Classe,
    AffectationEnseignant,
    AffectationEleve,
    ResultatScolaire,
)

api = Blueprint("api", __name__)


@api.route("/", methods=["GET"])
def home():
    return "Backend Flask fonctionne"


@api.route("/api/users", methods=["GET"])
def get_users():
    utilisateurs = Utilisateur.query.all()
    result = []
    for u in utilisateurs:
        data = {
            "id": u.id,
            "identifiant": u.identifiant,
            "role": u.role,
            "nom": None,
            "prenom": None,
        }
        if u.role == "eleve":
            eleve = Eleve.query.filter_by(utilisateur_id=u.id).first()
            if eleve:
                data["nom"] = eleve.nom
                data["prenom"] = eleve.prenom
        elif u.role == "parent":
            parent = Parent.query.filter_by(utilisateur_id=u.id).first()
            if parent:
                data["nom"] = parent.nom
                data["prenom"] = parent.prenom
        elif u.role == "enseignant":
            enseignant = Enseignant.query.filter_by(utilisateur_id=u.id).first()
            if enseignant:
                data["nom"] = enseignant.nom
                data["prenom"] = enseignant.prenom
        result.append(data)
    return jsonify(result)


@api.route("/api/eleves", methods=["GET"])
def get_eleves():
    utilisateurs = Utilisateur.query.filter_by(role="eleve").all()
    result = []
    for u in utilisateurs:
        eleve = Eleve.query.filter_by(utilisateur_id=u.id).first()
        result.append(
            {
                "id": eleve.id if eleve else u.id,
                "nom": eleve.nom if eleve else None,
                "prenom": eleve.prenom if eleve else None,
            }
        )
    return jsonify(result)


@api.route("/api/enseignants", methods=["GET"])
def get_enseignants():
    utilisateurs = Utilisateur.query.filter_by(role="enseignant").all()
    result = []
    for u in utilisateurs:
        enseignant = Enseignant.query.filter_by(utilisateur_id=u.id).first()
        result.append(
            {
                "id": enseignant.id if enseignant else u.id,
                "nom": enseignant.nom if enseignant else None,
                "prenom": enseignant.prenom if enseignant else None,
            }
        )
    return jsonify(result)


# ============================================
# CU-01 : S'authentifier
# ============================================
@api.route("/api/login", methods=["POST"])
def login():
    data = request.json

    # Vérifier que les champs sont présents
    if not data.get("identifiant") or not data.get("mot_de_passe"):
        return jsonify({"erreur": "Identifiant et mot de passe requis"}), 400

    # Chercher l'utilisateur dans la BD
    user = Utilisateur.query.filter_by(identifiant=data["identifiant"]).first()

    # Vérifier si l'utilisateur existe
    if not user:
        return jsonify({"erreur": "Identifiant ou mot de passe incorrect"}), 401

    # Vérifier le mot de passe
    if user.mot_de_passe != data["mot_de_passe"]:
        return jsonify({"erreur": "Identifiant ou mot de passe incorrect"}), 401

    # Vérifier si c'est la première connexion
    if user.premiere_connexion:
        return jsonify(
            {
                "message": "Première connexion - changement de mot de passe requis",
                "premiere_connexion": True,
                "user_id": user.id,
                "role": user.role,
            }
        ), 200

    # Connexion réussie
    return jsonify(
        {
            "message": "Connexion réussie",
            "premiere_connexion": False,
            "user_id": user.id,
            "role": user.role,
        }
    ), 200


# ============================================
# CU-01 (suite) : Changer mot de passe (première connexion)
# ============================================
@api.route("/api/users/<int:user_id>/password", methods=["PUT"])
def changer_mot_de_passe(user_id):
    data = request.json

    # Vérifier que le nouveau mot de passe est présent
    if not data.get("nouveau_mot_de_passe"):
        return jsonify({"erreur": "Nouveau mot de passe requis"}), 400

    # Chercher l'utilisateur
    # user = Utilisateur.query.get(user_id)
    user = db.session.get(Utilisateur, user_id)

    if not user:
        return jsonify({"erreur": "Utilisateur non trouvé"}), 404

    # Mettre à jour le mot de passe
    user.mot_de_passe = data["nouveau_mot_de_passe"]
    user.premiere_connexion = False
    db.session.commit()

    return jsonify({"message": "Mot de passe modifié avec succès"}), 200


# ============================================
# CU-02 : Se déconnecter
# ============================================
@api.route("/api/logout", methods=["POST"])
def logout():
    return jsonify({"message": "Déconnexion réussie"}), 200


# ============================================
# CU-03 : Créer un compte utilisateur
# ============================================
@api.route("/api/users", methods=["POST"])
def creer_utilisateur():
    data = request.json

    # Vérifier les champs obligatoires
    if not data.get("identifiant") or not data.get("role"):
        return jsonify({"erreur": "Identifiant et rôle requis"}), 400

    # Vérifier que le rôle est valide
    roles_valides = ["admin", "enseignant", "eleve", "parent"]
    if data["role"] not in roles_valides:
        return jsonify(
            {"erreur": f"Rôle invalide. Choisir parmi: {roles_valides}"}
        ), 400

    # Vérifier si l'identifiant existe déjà
    user_existant = Utilisateur.query.filter_by(identifiant=data["identifiant"]).first()
    if user_existant:
        return jsonify({"erreur": "Cet identifiant existe déjà"}), 409

    # Créer le mot de passe temporaire
    mot_de_passe_temp = "temp1234"

    # Créer l'utilisateur
    nouveau_user = Utilisateur(
        identifiant=data["identifiant"],
        mot_de_passe=mot_de_passe_temp,
        role=data["role"],
        premiere_connexion=True,
    )
    db.session.add(nouveau_user)
    db.session.flush()

    if data["role"] == "eleve":
        if not data.get("nom") or not data.get("prenom"):
            return jsonify({"erreur": "Nom et prénom requis pour un élève"}), 400
        eleve = Eleve(
            code_permanent=data["identifiant"],
            nom=data["nom"],
            prenom=data["prenom"],
            utilisateur_id=nouveau_user.id,
        )
        db.session.add(eleve)

    elif data["role"] == "parent":
        if not data.get("nom") or not data.get("prenom"):
            return jsonify({"erreur": "Nom et prénom requis pour un parent"}), 400
        parent = Parent(
            courriel=data["identifiant"],
            nom=data["nom"],
            prenom=data["prenom"],
            utilisateur_id=nouveau_user.id,
        )
        db.session.add(parent)

    elif data["role"] == "enseignant":
        if not data.get("nom") or not data.get("prenom"):
            return jsonify({"erreur": "Nom et prénom requis pour un enseignant"}), 400
        enseignant = Enseignant(
            courriel=data["identifiant"],
            nom=data["nom"],
            prenom=data["prenom"],
            utilisateur_id=nouveau_user.id,
        )
        db.session.add(enseignant)

    db.session.commit()

    return jsonify(
        {
            "message": "Utilisateur créé avec succès",
            "user_id": nouveau_user.id,
            "mot_de_passe_temporaire": mot_de_passe_temp,
        }
    ), 201


# ============================================
# CU-04 : Modifier un compte utilisateur
# ============================================
@api.route("/api/users/<int:user_id>", methods=["PUT"])
def modifier_utilisateur(user_id):
    data = request.json

    # Chercher l'utilisateur
    # user = Utilisateur.query.get(user_id)
    user = db.session.get(Utilisateur, user_id)

    if not user:
        return jsonify({"erreur": "Utilisateur non trouvé"}), 404

    # Modifier les champs si fournis
    if data.get("identifiant"):
        user.identifiant = data["identifiant"]
    if data.get("role"):
        user.role = data["role"]

    db.session.commit()

    return jsonify({"message": "Utilisateur modifié avec succès"}), 200


# ============================================
# CU-05 : Supprimer un compte utilisateur
# ============================================
@api.route("/api/users/<int:user_id>", methods=["DELETE"])
def supprimer_utilisateur(user_id):
    # Chercher l'utilisateur
    # user = Utilisateur.query.get(user_id)
    user = db.session.get(Utilisateur, user_id)

    if not user:
        return jsonify({"erreur": "Utilisateur non trouvé"}), 404

    # Supprimer les dépendances selon le rôle
    if user.role == "eleve":
        eleve = Eleve.query.filter_by(utilisateur_id=user_id).first()
        if eleve:
            ParentEleve.query.filter_by(eleve_id=eleve.id).delete()
            AffectationEleve.query.filter_by(eleve_id=eleve.id).delete()
            ResultatScolaire.query.filter_by(eleve_id=eleve.id).delete()
            db.session.delete(eleve)

    elif user.role == "enseignant":
        enseignant = Enseignant.query.filter_by(utilisateur_id=user_id).first()
        if enseignant:
            AffectationEnseignant.query.filter_by(enseignant_id=enseignant.id).delete()
            db.session.delete(enseignant)

    elif user.role == "parent":
        parent = Parent.query.filter_by(utilisateur_id=user_id).first()
        if parent:
            ParentEleve.query.filter_by(parent_id=parent.id).delete()
            db.session.delete(parent)

    db.session.delete(user)
    db.session.commit()

    return jsonify({"message": "Utilisateur supprimé avec succès"}), 200


# ============================================
# CU-06 : Obtenir les élèves liés à un parent
# ============================================
@api.route("/api/parents/<int:parent_id>/eleves", methods=["GET"])
def get_eleves_parent(parent_id):
    parent = Parent.query.filter_by(utilisateur_id=parent_id).first()
    if not parent:
        return jsonify({"erreur": "Parent non trouvé"}), 404

    liens = ParentEleve.query.filter_by(parent_id=parent.id).all()
    eleves = []
    for lien in liens:
        eleve = db.session.get(Eleve, lien.eleve_id)
        utilisateur = db.session.get(Utilisateur, eleve.utilisateur_id)
        eleves.append({"id": utilisateur.id, "identifiant": utilisateur.identifiant})

    return jsonify(eleves), 200


# ============================================
# CU-06 : Lier un compte parent à un ou plusieurs élèves
# ============================================
@api.route("/api/parents/<int:parent_id>/eleves", methods=["POST"])
def lier_parent_eleve(parent_id):
    data = request.json

    if not data.get("eleve_id"):
        return jsonify({"erreur": "eleve_id requis"}), 400

    from models import Parent, Eleve, ParentEleve

    parent = Parent.query.filter_by(utilisateur_id=parent_id).first()
    if not parent:
        return jsonify({"erreur": "Parent non trouvé"}), 404

    eleve = Eleve.query.filter_by(utilisateur_id=data["eleve_id"]).first()
    if not eleve:
        return jsonify({"erreur": "Élève non trouvé"}), 404

    lien_existant = ParentEleve.query.filter_by(
        parent_id=parent.id, eleve_id=eleve.id
    ).first()
    if lien_existant:
        return jsonify({"erreur": "Ce lien existe déjà"}), 409

    nouveau_lien = ParentEleve(parent_id=parent.id, eleve_id=eleve.id)
    db.session.add(nouveau_lien)
    db.session.commit()

    return jsonify({"message": "Parent lié à l'élève avec succès"}), 201


# ============================================
# CU-07 : Créer une classe
# ============================================
@api.route("/api/classes", methods=["GET"])
def get_classes():
    classes = Classe.query.all()
    result = []
    for c in classes:
        result.append(
            {
                "id": c.id,
                "nom": c.nom,
                "niveau": c.niveau,
                "annee_scolaire": c.annee_scolaire,
            }
        )
    return jsonify(result), 200


@api.route("/api/classes", methods=["POST"])
def creer_classe():
    data = request.json

    # Vérifier les champs obligatoires
    if not data.get("nom") or not data.get("niveau") or not data.get("annee_scolaire"):
        return jsonify({"erreur": "Nom, niveau et année scolaire requis"}), 400

    # Vérifier si la classe existe déjà
    classe_existante = Classe.query.filter_by(
        nom=data["nom"], niveau=data["niveau"], annee_scolaire=data["annee_scolaire"]
    ).first()
    if classe_existante:
        return jsonify(
            {"erreur": "Cette classe existe déjà pour ce niveau et cette année scolaire"}
        ), 409

    # Créer la classe
    nouvelle_classe = Classe(
        nom=data["nom"], niveau=data["niveau"], annee_scolaire=data["annee_scolaire"]
    )
    db.session.add(nouvelle_classe)
    db.session.commit()

    return jsonify(
        {"message": "Classe créée avec succès", "classe_id": nouvelle_classe.id}
    ), 201


# ============================================
# CU-08 : Modifier une classe
# ============================================
@api.route("/api/classes/<int:classe_id>", methods=["PUT"])
def modifier_classe(classe_id):
    data = request.json

    # Chercher la classe
    classe = db.session.get(Classe, classe_id)

    if not classe:
        return jsonify({"erreur": "Classe non trouvée"}), 404

    # Modifier les champs si fournis
    if data.get("nom"):
        classe.nom = data["nom"]
    if data.get("niveau"):
        classe.niveau = data["niveau"]
    if data.get("annee_scolaire"):
        classe.annee_scolaire = data["annee_scolaire"]

    db.session.commit()

    return jsonify({"message": "Classe modifiée avec succès"}), 200


# ============================================
# CU-09 : Supprimer une classe
# ============================================
@api.route("/api/classes/<int:classe_id>", methods=["DELETE"])
def supprimer_classe(classe_id):
    # Chercher la classe
    classe = db.session.get(Classe, classe_id)

    if not classe:
        return jsonify({"erreur": "Classe non trouvée"}), 404

    # supprimer les affectations et résultats liés à la classe
    AffectationEleve.query.filter_by(classe_id=classe_id).delete()
    AffectationEnseignant.query.filter_by(classe_id=classe_id).delete()
    ResultatScolaire.query.filter_by(classe_id=classe_id).delete()

    db.session.delete(classe)
    db.session.commit()
    return jsonify({"message": "Classe supprimée avec succès"}), 200


# ============================================
# CU-10 : Affecter un élève à une classe
# ============================================
@api.route("/api/affectations/eleve", methods=["POST"])
def affecter_eleve_classe():
    data = request.json

    if not data.get("eleve_id") or not data.get("classe_id"):
        return jsonify({"erreur": "eleve_id et classe_id requis"}), 400

    # eleve = Eleve.query.get(data['eleve_id'])
    eleve = db.session.get(Eleve, data["eleve_id"])
    if not eleve:
        return jsonify({"erreur": "Élève non trouvé"}), 404

    # classe = Classe.query.get(data['classe_id'])
    classe = db.session.get(Classe, data["classe_id"])
    if not classe:
        return jsonify({"erreur": "Classe non trouvée"}), 404

    affectation_existante = AffectationEleve.query.filter_by(
        eleve_id=eleve.id, classe_id=classe.id
    ).first()

    if affectation_existante:
        return jsonify({"erreur": "Cet élève est déjà affecté à cette classe"}), 409

    nouvelle_affectation = AffectationEleve(eleve_id=eleve.id, classe_id=classe.id)
    db.session.add(nouvelle_affectation)
    db.session.commit()

    return jsonify(
        {
            "message": "Élève affecté à la classe avec succès",
            "affectation_id": nouvelle_affectation.id,
        }
    ), 201


# ============================================
# CU-11 : Affecter un enseignant à une classe
# ============================================
@api.route("/api/affectations/enseignant", methods=["POST"])
def affecter_enseignant_classe():
    data = request.json

    if (
        not data.get("enseignant_id")
        or not data.get("classe_id")
        or not data.get("matiere")
    ):
        return jsonify({"erreur": "enseignant_id, classe_id et matiere requis"}), 400

    # enseignant = Enseignant.query.get(data['enseignant_id'])
    enseignant = db.session.get(Enseignant, data["enseignant_id"])
    if not enseignant:
        return jsonify({"erreur": "Enseignant non trouvé"}), 404

    # classe = Classe.query.get(data['classe_id'])
    classe = db.session.get(Classe, data["classe_id"])
    if not classe:
        return jsonify({"erreur": "Classe non trouvée"}), 404

    affectation_existante = AffectationEnseignant.query.filter_by(
        enseignant_id=enseignant.id, classe_id=classe.id
    ).first()

    if affectation_existante:
        return jsonify(
            {"erreur": "Cet enseignant est déjà affecté à cette classe"}
        ), 409

    nouvelle_affectation = AffectationEnseignant(
        enseignant_id=enseignant.id, classe_id=classe.id, matiere=data["matiere"]
    )
    db.session.add(nouvelle_affectation)
    db.session.commit()

    return jsonify(
        {
            "message": "Enseignant affecté à la classe avec succès",
            "affectation_id": nouvelle_affectation.id,
        }
    ), 201


# ============================================
# CU-12 : Retirer une affectation
# ============================================
@api.route(
    "/api/eleves/<int:eleve_id>/affectations/<int:affectation_id>", methods=["DELETE"]
)
def supprimer_affectation_eleve(eleve_id, affectation_id):
    affectation = AffectationEleve.query.filter_by(
        id=affectation_id, eleve_id=eleve_id
    ).first()

    if not affectation:
        return jsonify({"erreur": "Affectation non trouvée"}), 404
    db.session.delete(affectation)
    db.session.commit()
    return jsonify({"message": "Affectation de l'élève supprimée avec succès"}), 200


@api.route(
    "/api/enseignants/<int:enseignant_id>/affectations/<int:affectation_id>",
    methods=["DELETE"],
)
def supprimer_affectation_enseignant(enseignant_id, affectation_id):
    affectation = AffectationEnseignant.query.filter_by(
        id=affectation_id, enseignant_id=enseignant_id
    ).first()

    if not affectation:
        return jsonify({"erreur": "Affectation non trouvée"}), 404
    db.session.delete(affectation)
    db.session.commit()
    return jsonify(
        {"message": "Affectation de l'enseignant supprimée avec succès"}
    ), 200

# ============================================
# CU-12 (support) : Lister les affectations existantes
# ============================================
@api.route("/api/affectations/eleve", methods=["GET"])
def get_affectations_eleves():
    affectations = AffectationEleve.query.all()
    result = []
    for a in affectations:
        eleve = db.session.get(Eleve, a.eleve_id)
        classe = db.session.get(Classe, a.classe_id)
        result.append({
            "id": a.id,
            "eleve_id": a.eleve_id,
            "eleve_nom": f"{eleve.prenom} {eleve.nom}" if eleve else "Inconnu",
            "classe_id": a.classe_id,
            "classe_nom": classe.nom if classe else "Inconnue",
        })
    return jsonify(result), 200


@api.route("/api/affectations/enseignant", methods=["GET"])
def get_affectations_enseignants():
    affectations = AffectationEnseignant.query.all()
    result = []
    for a in affectations:
        enseignant = db.session.get(Enseignant, a.enseignant_id)
        classe = db.session.get(Classe, a.classe_id)
        result.append({
            "id": a.id,
            "enseignant_id": a.enseignant_id,
            "enseignant_nom": f"{enseignant.prenom} {enseignant.nom}" if enseignant else "Inconnu",
            "classe_id": a.classe_id,
            "classe_nom": classe.nom if classe else "Inconnue",
            "matiere": a.matiere,
        })
    return jsonify(result), 200


# ============================================
# CU-14 (support) : Lister les résultats par classe
# ============================================
@api.route("/api/resultats", methods=["GET"])
def get_resultats_classe():
    classe_id = request.args.get("classe_id")
    if not classe_id:
        return jsonify({"erreur": "classe_id requis"}), 400

    classe = db.session.get(Classe, int(classe_id))
    if not classe:
        return jsonify({"erreur": "Classe non trouvée"}), 404

    resultats = ResultatScolaire.query.filter_by(classe_id=classe_id).all()
    result = []
    for r in resultats:
        eleve = db.session.get(Eleve, r.eleve_id)
        result.append({
            "id": r.id,
            "eleve_id": r.eleve_id,
            "nom_eleve": f"{eleve.prenom} {eleve.nom}" if eleve else "Inconnu",
            "note_finale": r.note_finale,
        })
    return jsonify(result), 200


# ============================================
# CU-13 : Saisir les résultats scolaires
# ============================================
@api.route("/api/resultats", methods=["POST"])
def creer_resultat():
    data = request.json

    # Vérifier les champs obligatoires
    if not data.get("eleve_id") or not data.get("classe_id") or data.get("note_finale") is None:
        return jsonify({"erreur": "eleve_id, classe_id et note_finale requis"}), 400

    # Vérifier que l'élève existe
    eleve = db.session.get(Eleve, data["eleve_id"])
    if not eleve:
        return jsonify({"erreur": "Élève non trouvé"}), 404

    # Vérifier que la classe existe
    classe = db.session.get(Classe, data["classe_id"])
    if not classe:
        return jsonify({"erreur": "Classe non trouvée"}), 404

    # Vérifier qu'il n'y a pas de doublon
    resultat_existant = ResultatScolaire.query.filter_by(
        eleve_id=data["eleve_id"], classe_id=data["classe_id"]
    ).first()
    if resultat_existant:
        return jsonify({"erreur": "Un résultat existe déjà pour cet élève dans cette classe"}), 409

    # Créer le résultat scolaire
    nouveau_resultat = ResultatScolaire(
        eleve_id=data["eleve_id"],
        classe_id=data["classe_id"],
        note_finale=data["note_finale"]
    )
    db.session.add(nouveau_resultat)
    db.session.commit()

    return jsonify({
        "message": "Résultat scolaire créé avec succès",
        "resultat_id": nouveau_resultat.id
    }), 201

# ============================================
# CU-14 : Modifier les résultats scolaires
# ============================================
@api.route("/api/resultats", methods=["GET"])
def get_resultats():
    classe_id = request.args.get("classe_id")

    if classe_id:
        resultats = ResultatScolaire.query.filter_by(classe_id=classe_id).all()
    else:
        resultats = ResultatScolaire.query.all()

    result = []
    for res in resultats:
        eleve = db.session.get(Eleve, res.eleve_id)
        result.append({
            "id": res.id,
            "eleve_id": res.eleve_id,
            "nom_eleve": f"{eleve.prenom} {eleve.nom}" if eleve else "Inconnu",
            "classe_id": res.classe_id,
            "note_finale": res.note_finale
        })

    return jsonify(result), 200

@api.route("/api/resultats/<int:resultat_id>", methods=["PUT"])
def modifier_resultat(resultat_id):
    data = request.json

    # Chercher le résultat
    resultat = db.session.get(ResultatScolaire, resultat_id)
    if not resultat:
        return jsonify({"erreur": "Résultat non trouvé"}), 404

    # Modifier la note si fournie
    if data.get("note_finale") is not None:
        resultat.note_finale = data["note_finale"]

    db.session.commit()

    return jsonify({"message": "Résultat scolaire modifié avec succès"}), 200

# ============================================
# CU-15 : Consulter ses résultats (élève)
# ============================================
@api.route("/api/eleves/<int:user_id>/resultats", methods=["GET"])
def consulter_resultats_eleve(user_id):
    # Chercher l'élève par son utilisateur_id
    eleve = Eleve.query.filter_by(utilisateur_id=user_id).first()

    if not eleve:
        return jsonify({"erreur": "Élève non trouvé"}), 404

    # Récupérer les résultats
    resultats = ResultatScolaire.query.filter_by(eleve_id=eleve.id).all()

    # Formater les résultats
    bulletin = []
    for res in resultats:
        classe = db.session.get(Classe, res.classe_id)
        bulletin.append({
            "id_resultat": res.id,
            "classe_nom": classe.nom if classe else "Inconnue",
            "note_finale": res.note_finale,
            "annee_scolaire": classe.annee_scolaire if classe else "N/A"
        })

    return jsonify({
        "eleve_id": eleve.id,
        "eleve_nom": eleve.nom,
        "eleve_prenom": eleve.prenom,
        "code_permanent": eleve.code_permanent,
        "resultats": bulletin
    }), 200

# ============================================
# CU-16 : Consulter les résultats(parents)
# ============================================
@api.route("/api/parents/<int:parent_id>/enfants/<int:eleve_id>/resultats", methods=["GET"])
def consulter_resultat_parents(parent_id, eleve_id):
    parent = Parent.query.filter_by(utilisateur_id=parent_id).first()
    if not parent:
        return jsonify({"erreur": "Parent non trouvé"}), 404
    eleve = Eleve.query.filter_by(utilisateur_id=eleve_id).first()
    if not eleve:
        return jsonify({"erreur": "Élève non trouvé"}), 404
    lien_parente = ParentEleve.query.filter_by(
        parent_id=parent.id,
        eleve_id=eleve.id
    ).first()
    if not lien_parente:
        return jsonify({"erreur": "Accès refusé : vous n'êtes pas lié à cet élève"}), 403

    resultats = ResultatScolaire.query.filter_by(eleve_id=eleve.id).all()

    bulletin = []
    for res in resultats:
        # On récupère les infos de la classe pour ne pas afficher juste un ID
        classe = db.session.get(Classe, res.classe_id)
        bulletin.append({
            "id_resultat": res.id,
            "classe_nom": classe.nom if classe else "Classe inconnue",
            "note_finale": res.note_finale,
            "annee_scolaire": classe.annee_scolaire if classe else "N/A"
        })

    return jsonify({
        "enfant": f"{eleve.prenom} {eleve.nom}",
        "resultats": bulletin
    }), 200
