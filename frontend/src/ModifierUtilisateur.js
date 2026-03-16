import { useEffect, useState } from "react";

function ModifierUtilisateur({ utilisateurConnecte, rafraichir, onUtilisateurModifie }) {
  const [utilisateurs, setUtilisateurs] = useState([]);
  const [enEdition, setEnEdition] = useState(null);
  const [identifiant, setIdentifiant] = useState("");
  const [role, setRole] = useState("");
  const [erreur, setErreur] = useState("");
  const [succes, setSucces] = useState("");
  const [chargement, setChargement] = useState(false);
  const [recherche, setRecherche] = useState("");
  const [filtreRole, setFiltreRole] = useState("");

  useEffect(() => {
    chargerUtilisateurs();
  }, [rafraichir]);

  const chargerUtilisateurs = async () => {
    try {
      const response = await fetch("http://127.0.0.1:5000/api/users");
      const data = await response.json();
      setUtilisateurs(data);
    } catch (err) {
      console.error("Erreur chargement utilisateurs", err);
    }
  };

  const ouvrirEdition = (user) => {
    setEnEdition(user);
    setIdentifiant(user.identifiant);
    setRole(user.role);
    setErreur("");
    setSucces("");
  };

  const annuler = () => {
    setEnEdition(null);
    setErreur("");
    setSucces("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErreur("");
    setSucces("");

    if (!identifiant) {
      setErreur("L'identifiant ne peut pas être vide.");
      return;
    }

    setChargement(true);
    try {
      const response = await fetch(
        `http://127.0.0.1:5000/api/users/${enEdition.id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ identifiant, role }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setErreur(data.erreur || "Erreur lors de la modification.");
        return;
      }

      setSucces("Utilisateur modifié avec succès !");
      setEnEdition(null);
      chargerUtilisateurs();
      if (onUtilisateurModifie) onUtilisateurModifie();
    } catch (err) {
      setErreur("Impossible de contacter le serveur.");
    } finally {
      setChargement(false);
    }
  };

  return (
    <div className="admin-card">
      <h2 className="admin-card-title">Modifier un compte utilisateur</h2>

      {succes && <div className="succes-message">{succes}</div>}

      <div className="filtres-utilisateurs">
        <select value={filtreRole} onChange={(e) => setFiltreRole(e.target.value)}>
          <option value="">Tous les rôles</option>
          <option value="enseignant">Enseignant</option>
          <option value="eleve">Élève</option>
          <option value="parent">Parent</option>
        </select>
        <input
          type="text"
          placeholder="Rechercher par nom..."
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
        />
      </div>

      {recherche && utilisateurs.filter((user) => {
          const nom = user.nom && user.prenom ? `${user.prenom} ${user.nom}`.toLowerCase() : user.identifiant.toLowerCase();
          return (!filtreRole || user.role === filtreRole) && nom.startsWith(recherche.toLowerCase());
        }).length === 0 && (
          <p className="aucun-resultat">Utilisateur inexistant.</p>
        )}

      {recherche && utilisateurs.filter((user) => {
          const nom = user.nom && user.prenom ? `${user.prenom} ${user.nom}`.toLowerCase() : user.identifiant.toLowerCase();
          return (!filtreRole || user.role === filtreRole) && nom.startsWith(recherche.toLowerCase());
        }).length > 0 && (
        <ul>
          {utilisateurs
            .filter((user) => {
              const nom = user.nom && user.prenom ? `${user.prenom} ${user.nom}`.toLowerCase() : user.identifiant.toLowerCase();
              return (!filtreRole || user.role === filtreRole) && nom.startsWith(recherche.toLowerCase());
            })
            .slice(0, filtreRole ? undefined : 3)
            .map((user) => (
            <li key={user.id} className="ligne-utilisateur">
              <div className="info-utilisateur">
                <span className="nom-utilisateur">
                  {user.nom && user.prenom ? `${user.prenom} ${user.nom}` : user.identifiant}
                </span>
                <span className="role-badge">{user.role}</span>
                {utilisateurConnecte?.user_id === user.id && (
                  <span className="self-badge">vous</span>
                )}
              </div>

              {utilisateurConnecte?.user_id !== user.id &&
                user.role !== "admin" && (
                  <button
                    className="btn-modifier"
                    onClick={() => ouvrirEdition(user)}
                  >
                    Modifier
                  </button>
                )}
            </li>
          ))}
        </ul>
      )}

      {enEdition && (
        <form onSubmit={handleSubmit} className="admin-form modifier-form">
          <h3 className="modifier-titre">
            Modifier : <span>{enEdition.identifiant}</span>
          </h3>

          <div className="form-group">
            <label htmlFor="mod-identifiant">Identifiant</label>
            <input
              id="mod-identifiant"
              type="text"
              value={identifiant}
              onChange={(e) => setIdentifiant(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="mod-role">Rôle</label>
            <select
              id="mod-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="enseignant">Enseignant</option>
              <option value="eleve">Élève</option>
              <option value="parent">Parent</option>
            </select>
          </div>

          {erreur && <div className="erreur-message">{erreur}</div>}

          <div className="modifier-actions">
            <button type="submit" className="btn-creer" disabled={chargement}>
              {chargement ? "Modification..." : "Enregistrer"}
            </button>
            <button
              type="button"
              className="btn-annuler"
              onClick={annuler}
              disabled={chargement}
            >
              Annuler
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default ModifierUtilisateur;
