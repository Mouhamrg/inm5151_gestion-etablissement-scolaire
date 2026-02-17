# inm5151_gestion-etablissement-scolaire

Avant de commencer, assurez vous d'avoir installé :

- [Python 3.x](https://www.python.org/downloads/)
- [Node.js et npm](https://nodejs.org/)
- Git

---

## Aprés avoir cloné ou pull le projet

## Backend Flask

## 1. Aller dans le dossier backend:
```bash
cd backend
```
## 2. Activer l'environnement virtuel:
 - Linux/Mac
```bash
source venv/bin/activate
```

 - Windows Powershell
```Powershell
.\venv\Scrpts\activate
```
## 3. Installer les dépendances Python
```bash
pip install -r requirements.txt
```

## Note : Base de données
Le projet utilise PostgreSQL hébergé sur Neon (cloud).
La configuration est déjà dans le fichier `.env` — aucune action requise.

## 4. Lancer le serveur Flask
```bash
python app.py
```
## 5. Vérifier que le backend fonctionne :

Dans le navigateur : http://127.0.0.1:5000/
 → doit afficher Backend Flask fonctionne ! 👌

Pour l’API : http://127.0.0.1:5000/api/users
 → doit afficher un JSON avec les utilisateurs

# Frontend React
## 1. Aller dans le dossier frontend

```bash
cd frontend
```

## 2. Installer les dépendances Node

```bash
npm install
```
## 3. Lancer le frontend
```bash
npm start
```
## 4. Ouvrir dans le navigateur :
  http://localhost:3000
  doit afficher Frontend React simple


