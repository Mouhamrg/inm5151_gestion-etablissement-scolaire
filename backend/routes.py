from flask import Blueprint, jsonify, request
from database import db
from models import Utilisateur, Eleve, Enseignant, Parent, ParentEleve


api = Blueprint("api", __name__)

@api.route("/", methods=["GET"])
def home():
    return "Backend Flask fonctionne"

@api.route("/api/users", methods=["GET"])
def get_users():
    utilisateurs = Utilisateur.query.all()
    return jsonify([{
        "id": u.id,
        "identifiant": u.identifiant,
        "role": u.role
    } for u in utilisateurs])

# ============================================
# CU-01 : S'authentifier
# ============================================
@api.route("/api/login", methods=["POST"])
def login():
    data = request.json

    # Vérifier que les champs sont présents
    if not data.get('identifiant') or not data.get('mot_de_passe'):
        return jsonify({"erreur": "Identifiant et mot de passe requis"}), 400

    # Chercher l'utilisateur dans la BD
    user = Utilisateur.query.filter_by(identifiant=data['identifiant']).first()

    # Vérifier si l'utilisateur existe
    if not user:
        return jsonify({"erreur": "Identifiant ou mot de passe incorrect"}), 401

    # Vérifier le mot de passe
    if user.mot_de_passe != data['mot_de_passe']:
        return jsonify({"erreur": "Identifiant ou mot de passe incorrect"}), 401

    # Vérifier si c'est la première connexion
    if user.premiere_connexion:
        return jsonify({
            "message": "Première connexion - changement de mot de passe requis",
            "premiere_connexion": True,
            "user_id": user.id,
            "role": user.role
        }), 200

    # Connexion réussie
    return jsonify({
        "message": "Connexion réussie",
        "premiere_connexion": False,
        "user_id": user.id,
        "role": user.role
    }), 200

# ============================================
# CU-01 (suite) : Changer mot de passe (première connexion)
# ============================================
@api.route("/api/users/<int:user_id>/password", methods=["PUT"])
def changer_mot_de_passe(user_id):
    data = request.json

    # Vérifier que le nouveau mot de passe est présent
    if not data.get('nouveau_mot_de_passe'):
        return jsonify({"erreur": "Nouveau mot de passe requis"}), 400

    # Chercher l'utilisateur
    user = Utilisateur.query.get(user_id)

    if not user:
        return jsonify({"erreur": "Utilisateur non trouvé"}), 404

    # Mettre à jour le mot de passe
    user.mot_de_passe = data['nouveau_mot_de_passe']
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
    if not data.get('identifiant') or not data.get('role'):
        return jsonify({"erreur": "Identifiant et rôle requis"}), 400

    # Vérifier que le rôle est valide
    roles_valides = ['admin', 'enseignant', 'eleve', 'parent']
    if data['role'] not in roles_valides:
        return jsonify({"erreur": f"Rôle invalide. Choisir parmi: {roles_valides}"}), 400

    # Vérifier si l'identifiant existe déjà
    user_existant = Utilisateur.query.filter_by(identifiant=data['identifiant']).first()
    if user_existant:
        return jsonify({"erreur": "Cet identifiant existe déjà"}), 409

    # Créer le mot de passe temporaire
    mot_de_passe_temp = "temp1234"

    # Créer l'utilisateur
    nouveau_user = Utilisateur(
        identifiant=data['identifiant'],
        mot_de_passe=mot_de_passe_temp,
        role=data['role'],
        premiere_connexion=True
    )
    db.session.add(nouveau_user)
    db.session.commit()

    return jsonify({
        "message": "Utilisateur créé avec succès",
        "user_id": nouveau_user.id,
        "mot_de_passe_temporaire": mot_de_passe_temp
    }), 201

# ============================================
# CU-04 : Modifier un compte utilisateur
# ============================================
@api.route("/api/users/<int:user_id>", methods=["PUT"])
def modifier_utilisateur(user_id):
    data = request.json

    # Chercher l'utilisateur
    user = Utilisateur.query.get(user_id)

    if not user:
        return jsonify({"erreur": "Utilisateur non trouvé"}), 404

    # Modifier les champs si fournis
    if data.get('identifiant'):
        user.identifiant = data['identifiant']
    if data.get('role'):
        user.role = data['role']

    db.session.commit()

    return jsonify({"message": "Utilisateur modifié avec succès"}), 200

# ============================================
# CU-05 : Supprimer un compte utilisateur
# ============================================
@api.route("/api/users/<int:user_id>", methods=["DELETE"])
def supprimer_utilisateur(user_id):
    # Chercher l'utilisateur
    user = Utilisateur.query.get(user_id)

    if not user:
        return jsonify({"erreur": "Utilisateur non trouvé"}), 404

    # Supprimer les dépendances selon le rôle
    if user.role == "eleve":
        eleve = Eleve.query.filter_by(utilisateur_id=user_id).first()
        if eleve:
            ParentEleve.query.filter_by(eleve_id=eleve.id).delete()
            db.session.delete(eleve)

    elif user.role == "enseignant":
        enseignant = Enseignant.query.filter_by(utilisateur_id=user_id).first()
        if enseignant:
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
# CU-06 : Lier un compte parent à un ou plusieurs élèves
# ============================================
@api.route("/api/parents/<int:parent_id>/eleves", methods=["POST"])
def lier_parent_eleve(parent_id):
    data = request.json

    # Vérifier que l'élève est fourni
    if not data.get('eleve_id'):
        return jsonify({"erreur": "eleve_id requis"}), 400

    # Importer le modèle ParentEleve
    from models import Parent, Eleve, ParentEleve

    # Vérifier que le parent existe
    parent = Parent.query.get(parent_id)
    if not parent:
        return jsonify({"erreur": "Parent non trouvé"}), 404

    # Vérifier que l'élève existe
    eleve = Eleve.query.get(data['eleve_id'])
    if not eleve:
        return jsonify({"erreur": "Élève non trouvé"}), 404

    # Vérifier si le lien existe déjà
    lien_existant = ParentEleve.query.filter_by(parent_id=parent_id, eleve_id=data['eleve_id']).first()
    if lien_existant:
        return jsonify({"erreur": "Ce lien existe déjà"}), 409

    # Créer le lien
    nouveau_lien = ParentEleve(
        parent_id=parent_id,
        eleve_id=data['eleve_id']
    )
    db.session.add(nouveau_lien)
    db.session.commit()

    return jsonify({"message": "Parent lié à l'élève avec succès"}), 201