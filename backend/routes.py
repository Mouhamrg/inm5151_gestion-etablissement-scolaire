from flask import Blueprint, jsonify, request
from database import db
from models import Utilisateur

api = Blueprint("api", __name__)

@api.route("/", methods=["GET"])
def home():
    return "Backend Flask fonctionne"

@api.route("/api/users", methods=["GET"])
def get_users():
    utilisateurs = Utilisateur.query.all()
    return jsonify([u.identifiant for u in utilisateurs])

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