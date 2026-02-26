from flask import Blueprint, jsonify, request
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
