from flask import Blueprint, jsonify
from models import Utilisateur

api = Blueprint("api", __name__)

@api.route("/", methods=["GET"])
def home():
    return "Backend Flask fonctionne"

@api.route("/api/users", methods=["GET"])
def get_users():
    utilisateurs = Utilisateur.query.all()
    return jsonify([u.identifiant for u in utilisateurs])
