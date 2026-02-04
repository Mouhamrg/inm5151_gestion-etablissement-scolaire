from flask import Flask
from flask_cors import CORS
from routes import api

app = Flask(__name__)
CORS(app)  # autorise React à appeler l’API

app.register_blueprint(api)

if __name__ == "__main__":
    app.run(debug=True, host="127.0.0.1", port=5000)
