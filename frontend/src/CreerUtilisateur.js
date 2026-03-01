import { useState } from "react";

function CreerUtilisateur({ onUtilisateurCree }) {
  const [role, setRole] = useState("");
  const [identifiant, setIdentifiant] = useState("");
  const [erreurRole, setErreurRole] = useState("");
  const [erreurIdentifiant, setErreurIdentifiant] = useState("");
  const [erreur, setErreur] = useState("");
  const [succes, setSucces] = useState(null);
  const [chargement, setChargement] = useState(false);

  const validerEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const estEleve = role === "eleve";

  const handleRoleChange = (e) => {
    setRole(e.target.value);
    setErreurRole("");
    setIdentifiant("");
    setErreurIdentifiant("");
    setSucces(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErreur("");
    setErreurRole("");
    setErreurIdentifiant("");
    setSucces(null);

    if (!role) {
      setErreurRole("Veuillez sélectionner un rôle.");
      return;
    }

    if (!identifiant) {
      setErreurIdentifiant("Veuillez renseigner ce champ.");
      return;
    }

    if (!estEleve && !validerEmail(identifiant)) {
      setErreurIdentifiant("Veuillez entrer une adresse courriel valide.");
      return;
    }

    setChargement(true);

    try {
      const response = await fetch("http://127.0.0.1:5000/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifiant, role }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErreur(data.erreur || "Erreur lors de la création du compte.");
        return;
      }

      setSucces(data);
      setRole("");
      setIdentifiant("");
      if (onUtilisateurCree) onUtilisateurCree();
    } catch (err) {
      setErreur("Impossible de contacter le serveur. Vérifiez que le backend est démarré.");
    } finally {
      setChargement(false);
    }
  };

  return (
    <div className="admin-card">
      <h2 className="admin-card-title">Créer un compte utilisateur</h2>

      <form onSubmit={handleSubmit} className="admin-form">
        <div className="form-group">
          <label htmlFor="role">Rôle</label>
          <select
            id="role"
            value={role}
            onChange={handleRoleChange}
          >
            <option value="">-- Sélectionner un rôle --</option>
            <option value="admin">Administrateur</option>
            <option value="enseignant">Enseignant</option>
            <option value="eleve">Élève</option>
            <option value="parent">Parent</option>
          </select>
          {erreurRole && <span className="erreur-champ">{erreurRole}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="identifiant">
            {estEleve ? "Code permanent" : "Adresse courriel"}
          </label>
          <input
            id="identifiant"
            type="text"
            value={identifiant}
            onChange={(e) => { setIdentifiant(e.target.value); setErreurIdentifiant(""); }}
            placeholder={estEleve ? "ex: ABCD12345678" : "exemple@domaine.com"}
            disabled={!role}
          />
          {erreurIdentifiant && <span className="erreur-champ">{erreurIdentifiant}</span>}
        </div>

        {erreur && <div className="erreur-message">{erreur}</div>}

        {succes && (
          <div className="succes-message">
            Compte créé avec succès !<br />
            Mot de passe temporaire : <strong>{succes.mot_de_passe_temporaire}</strong>
          </div>
        )}

        <button type="submit" className="btn-creer" disabled={chargement || !role}>
          {chargement ? "Création en cours..." : "Créer le compte"}
        </button>
      </form>
    </div>
  );
}

export default CreerUtilisateur;
