## Projet INM5151 – Gestion d’établissement scolaire

Application **full‑stack** :
- **Backend** : Flask + PostgreSQL (Neon)
- **Frontend** : React (Create React App)
- **Tests backend** : pytest (tests unitaires et d'intégration)
- **Tests frontend** : Jest + React Testing Library (via Create React App)

---

### Prérequis

- **Python 3.x** – [Téléchargement](https://www.python.org/downloads/)
- **Node.js + npm** – [Téléchargement LTS](https://nodejs.org/)
- **Git** – [Téléchargement](https://git-scm.com/downloads)
- (recommandé) **WSL** sous Windows pour le backend Python – [Documentation Microsoft](https://learn.microsoft.com/windows/wsl/)

---

### Après avoir cloné ou pull le projet

Tout se fait depuis le dossier racine du projet :

```bash
# Si vous venez de cloner le dépôt
git clone <URL_DU_DEPOT>
cd <dossier-du-projet>    # ex. INM5151

# Si le dépôt existe déjà en local
cd <dossier-du-projet>
git pull
```

Ensuite, suivez les sections ci‑dessous pour le **backend** puis le **frontend**.

---

## Backend Flask

### 1. Aller dans le dossier backend

```bash
cd backend
```

### 2. Créer / activer l’environnement virtuel

- **Sous WSL / Linux / macOS**

```bash
python3 -m venv venv      # si le venv n’existe pas encore
source venv/bin/activate
```

- **Sous Windows PowerShell**

```powershell
python -m venv venv       # si le venv n’existe pas encore
.\venv\Scripts\activate
```

### 3. Installer les dépendances Python

```bash
pip install -r requirements.txt
```

### 4. Base de données (Neon)

- Le projet utilise **PostgreSQL** hébergé sur **Neon**.
- La chaîne de connexion est lue depuis la variable d’environnement `DATABASE_URL`
  (définie dans le fichier `.env` déjà fourni).
- Aucune configuration supplémentaire n’est nécessaire pour lancer le projet en local.

### 5. Lancer le serveur Flask

Depuis le dossier `backend` avec le venv activé :

```bash
python app.py
```

Vérification rapide :
- `http://127.0.0.1:5000/` doit afficher un message de santé du backend (Backend Flask fonctionne !).
- `http://127.0.0.1:5000/api/users` doit renvoyer un JSON (liste des utilisateurs).

---

## Tests backend (pytest)

Les tests sont dans `backend/tests/` :
- `tests/integration/test_integration_api.py` : tests d’intégration des cas d’utilisation (authentification, création / modification / suppression d’utilisateurs, liaison parent‑élève, etc.).
- `tests/testUnitaire/` : destiné aux **tests unitaires** (par exemple, règles métier isolées, fonctions utilitaires, validation, etc.).
- `tests/conftest.py` : configuration pytest et fixtures (client Flask, données de test, base SQLite en mémoire).

### Lancer tous les tests

Depuis `backend` :

```bash
source venv/bin/activate        # ou ./venv/bin/activate équivalent
python -m pytest tests/ -v
```

### Lancer uniquement les tests d’intégration

```bash
source venv/bin/activate
python -m pytest tests/integration -v
```

### Lancer uniquement les tests unitaires

```bash
source venv/bin/activate
python -m pytest tests/testUnitaire -v
```

Notes importantes :
- Les tests d’intégration utilisent **SQLite en mémoire**, pas la base Neon.
- La base de production sur Neon **n’est pas modifiée** par les tests.

---

## Frontend React

### 1. Aller dans le dossier frontend

```bash
cd frontend
```

### 2. Installer les dépendances Node

```bash
npm install
```

### 3. Lancer le frontend en développement

```bash
npm start
```

Puis ouvrir dans le navigateur :
- `http://localhost:3000`

Le frontend communique avec le backend Flask sur `http://127.0.0.1:5000`.

### 4. Tests frontend (Jest / React Testing Library)

Les tests frontend peuvent être lancés avec :

```bash
npm test
```

Cela démarre le runner de tests en mode interactif (Create React App).

