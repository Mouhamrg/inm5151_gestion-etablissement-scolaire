import os
import sys
from dotenv import load_dotenv
from database import db
from flask import Flask
from flask_cors import CORS
from routes import api

load_dotenv()

app = Flask(__name__)
CORS(app)  # autorise React à appeler l’API

# Configuration de la base de données (SQLite en mémoire pour les tests)

app.config["SQLALCHEMY_DATABASE_URI"] = os.getenv("DATABASE_URL")
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
if "pytest" in sys.modules:
    app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///:memory:'
    app.config['TESTING'] = True
else:
    # Sinon, on est en développement normal, on utilise Postgres
    app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL')

db.init_app(app)

app.register_blueprint(api)

if __name__ == "__main__":
    app.run(debug=True, host="127.0.0.1", port=5000)
