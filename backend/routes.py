from flask import Blueprint, jsonify
from models import User

api = Blueprint("api", __name__)

@api.route("/", methods=["GET"])
def home():
    return "Backend Flask fonctionne"

@api.route("/api/users", methods=["GET"])
def get_users():
    users = [
        User("admin@school.com"),
        User("student@school.com")
    ]
    return jsonify([u.email for u in users])
