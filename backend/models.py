from database import db
from sqlalchemy import UniqueConstraint

# ============================================
# MODÈLES DE LA BASE DE DONNÉES - PROJET AGES
# SQLAlchemy traduit ces classes en tables PostgreSQL
# ============================================

# Table Utilisateur (pour l'authentification CU-01, CU-02)
class Utilisateur(db.Model):
    __tablename__ = 'utilisateur'
    id = db.Column(db.Integer, primary_key=True)
    identifiant = db.Column(db.String(100), unique=True, nullable=False)  # code permanent ou courriel
    mot_de_passe = db.Column(db.String(200), nullable=False)
    role = db.Column(db.String(20), nullable=False)  # admin, enseignant, eleve, parent
    premiere_connexion = db.Column(db.Boolean, default=True)

# Table Eleve
class Eleve(db.Model):
    __tablename__ = 'eleve'
    id = db.Column(db.Integer, primary_key=True)
    code_permanent = db.Column(db.String(20), unique=True, nullable=False)
    nom = db.Column(db.String(100), nullable=False)
    prenom = db.Column(db.String(100), nullable=False)
    utilisateur_id = db.Column(db.Integer, db.ForeignKey('utilisateur.id'))

# Table Enseignant
class Enseignant(db.Model):
    __tablename__ = 'enseignant'
    id = db.Column(db.Integer, primary_key=True)
    courriel = db.Column(db.String(100), unique=True, nullable=False)
    nom = db.Column(db.String(100), nullable=False)
    prenom = db.Column(db.String(100), nullable=False)
    utilisateur_id = db.Column(db.Integer, db.ForeignKey('utilisateur.id'))

# Table Parent
class Parent(db.Model):
    __tablename__ = 'parent'
    id = db.Column(db.Integer, primary_key=True)
    courriel = db.Column(db.String(100), unique=True, nullable=False)
    nom = db.Column(db.String(100), nullable=False)
    prenom = db.Column(db.String(100), nullable=False)
    utilisateur_id = db.Column(db.Integer, db.ForeignKey('utilisateur.id'))

# Table Classe (CU-07, CU-08, CU-09)
class Classe(db.Model):
    __tablename__ = 'classe'
    __table_args__ = (UniqueConstraint('nom', 'niveau', 'annee_scolaire'),)
    id = db.Column(db.Integer, primary_key=True)
    nom = db.Column(db.String(100), nullable=False)
    niveau = db.Column(db.String(50), nullable=False)  # ex: "6e année primaire"
    annee_scolaire = db.Column(db.String(20), nullable=False)  # ex: "2025-2026"

# Table Affectation Eleve-Classe (CU-10, CU-12)
class AffectationEleve(db.Model):
    __tablename__ = 'affectation_eleve'
    __table_args__ = (UniqueConstraint('eleve_id', 'classe_id'),)
    id = db.Column(db.Integer, primary_key=True)
    eleve_id = db.Column(db.Integer, db.ForeignKey('eleve.id'), nullable=False)
    classe_id = db.Column(db.Integer, db.ForeignKey('classe.id'), nullable=False)

# Table Affectation Enseignant-Classe (CU-11, CU-12)
class AffectationEnseignant(db.Model):
    __tablename__ = 'affectation_enseignant'
    __table_args__ = (UniqueConstraint('enseignant_id', 'classe_id', 'matiere'),)
    id = db.Column(db.Integer, primary_key=True)
    enseignant_id = db.Column(db.Integer, db.ForeignKey('enseignant.id'), nullable=False)
    classe_id = db.Column(db.Integer, db.ForeignKey('classe.id'), nullable=False)
    matiere = db.Column(db.String(100), nullable=False)  # ex: "Mathématiques"

# Table Parent-Eleve (CU-06 : un parent peut avoir plusieurs enfants)
class ParentEleve(db.Model):
    __tablename__ = 'parent_eleve'
    __table_args__ = (UniqueConstraint('parent_id', 'eleve_id'),)
    id = db.Column(db.Integer, primary_key=True)
    parent_id = db.Column(db.Integer, db.ForeignKey('parent.id'), nullable=False)
    eleve_id = db.Column(db.Integer, db.ForeignKey('eleve.id'), nullable=False)

# Table Résultat Scolaire (CU-13, CU-14, CU-15, CU-16)
class ResultatScolaire(db.Model):
    __tablename__ = 'resultat_scolaire'
    __table_args__ = (UniqueConstraint('eleve_id', 'classe_id'),)
    id = db.Column(db.Integer, primary_key=True)
    eleve_id = db.Column(db.Integer, db.ForeignKey('eleve.id'), nullable=False)
    classe_id = db.Column(db.Integer, db.ForeignKey('classe.id'), nullable=False)
    note_finale = db.Column(db.Float, nullable=False)  # Note finale de l'élève