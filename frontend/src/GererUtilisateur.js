import { useEffect, useState } from "react";

function GererUtilisateur({ utilisateurConnecte, rafraichir, onUtilisateurModifie }) {
  const [utilisateurs, setUtilisateurs] = useState([]);
  const [recherche, setRecherche] = useState("");
  const [filtreRole, setFiltreRole] = useState("");
  const [enEdition, setEnEdition] = useState(null);
  const [identifiant, setIdentifiant] = useState("");
  const [role, setRole] = useState("");
  const [confirmerSupprId, setConfirmerSupprId] = useState(null);
  const [erreur, setErreur] = useState("");
  const [succes, setSucces] = useState("");
  const [chargement, setChargement] = useState(false);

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

  const filtrer = (user) => {
    const nom = user.nom && user.prenom
      ? `${user.prenom} ${user.nom}`.toLowerCase()
      : user.identifiant.toLowerCase();
    const matchRole = !filtreRole || user.role === filtreRole;
    const matchRecherche = !recherche || nom.startsWith(recherche.toLowerCase());
    return matchRole && matchRecherche;
  };

  const resultats = utilisateurs.filter(filtrer).slice(0, filtreRole ? undefined : 3);

  const ouvrirEdition = (user) => {
    setEnEdition(user);
    setIdentifiant(user.identifiant);
    setRole(user.role);
    setConfirmerSupprId(null);
    setErreur("");
    setSucces("");
  };

  const annulerEdition = () => {
    setEnEdition(null);
    setErreur("");
    setSucces("");
  };

  const handleModifier = async (e) => {
    e.preventDefault();
    setErreur("");
    setSucces("");

    if (!identifiant) {
      setErreur("L'identifiant ne peut pas être vide.");
      return;
    }

    setChargement(true);
    try {
      const response = await fetch(`http://127.0.0.1:5000/api/users/${enEdition.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifiant, role }),
      });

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

  const handleSupprimer = async (userId) => {
    setErreur("");
    setSucces("");
    try {
      const response = await fetch(`http://127.0.0.1:5000/api/users/${userId}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        setErreur(data.erreur || "Erreur suppression.");
        return;
      }

      setSucces("Utilisateur supprimé avec succès !");
      setConfirmerSupprId(null);
      chargerUtilisateurs();
    } catch (err) {
      setErreur("Impossible de contacter le serveur.");
    }
  };

  return (
    <div className="admin-card">
      <h2 className="admin-card-title">Gérer les comptes utilisateurs</h2>

      {erreur && <div className="erreur-message">{erreur}</div>}
      {succes && <div className="succes-message">{succes}</div>}

      <div className="filtres-utilisateurs">
        <select
          value={filtreRole}
          onChange={(e) => { setFiltreRole(e.target.value); setConfirmerSupprId(null); setEnEdition(null); }}
        >
          <option value="">Tous les rôles</option>
          <option value="enseignant">Enseignant</option>
          <option value="eleve">Élève</option>
          <option value="parent">Parent</option>
        </select>
        <input
          type="text"
          placeholder="Rechercher par nom..."
          value={recherche}
          onChange={(e) => { setRecherche(e.target.value); setConfirmerSupprId(null); setEnEdition(null); setErreur(""); setSucces(""); }}
        />
      </div>

      {recherche && resultats.length === 0 && (
        <p className="aucun-resultat">Utilisateur inexistant.</p>
      )}

      {recherche && resultats.length > 0 && (
        <ul>
          {resultats.map((user) => (
            <li key={user.id} className="ligne-utilisateur-col">
              <div className="ligne-utilisateur">
                <div className="info-utilisateur">
                  <span className="nom-utilisateur">
                    {user.nom && user.prenom ? `${user.prenom} ${user.nom}` : user.identifiant}
                  </span>
                  <span className="role-badge">{user.role}</span>
                  {utilisateurConnecte?.user_id === user.id && (
                    <span className="self-badge">vous</span>
                  )}
                </div>

                {utilisateurConnecte?.user_id !== user.id && user.role !== "admin" && (
                  <div className="actions-utilisateur">
                    <button
                      className="btn-modifier"
                      onClick={() => enEdition?.id === user.id ? annulerEdition() : ouvrirEdition(user)}
                    >
                      {enEdition?.id === user.id ? "Annuler" : "Modifier"}
                    </button>
                    <button
                      className="btn-supprimer"
                      onClick={() => setConfirmerSupprId(confirmerSupprId === user.id ? null : user.id)}
                    >
                      Supprimer
                    </button>
                  </div>
                )}
              </div>

              {confirmerSupprId === user.id && (
                <div className="confirmation-suppression">
                  <span>Confirmer la suppression ?</span>
                  <button className="btn-confirmer" onClick={() => handleSupprimer(user.id)}>Oui</button>
                  <button className="btn-annuler" onClick={() => setConfirmerSupprId(null)}>Non</button>
                </div>
              )}

              {enEdition?.id === user.id && (
                <form onSubmit={handleModifier} className="admin-form modifier-form">
                  <div className="form-group">
                    <label>Identifiant</label>
                    <input
                      type="text"
                      value={identifiant}
                      onChange={(e) => setIdentifiant(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label>Rôle</label>
                    <select value={role} onChange={(e) => setRole(e.target.value)}>
                      <option value="enseignant">Enseignant</option>
                      <option value="eleve">Élève</option>
                      <option value="parent">Parent</option>
                    </select>
                  </div>
                  <div className="modifier-actions">
                    <button type="submit" className="btn-creer" disabled={chargement}>
                      {chargement ? "Modification..." : "Enregistrer"}
                    </button>
                    <button type="button" className="btn-annuler" onClick={annulerEdition}>
                      Annuler
                    </button>
                  </div>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default GererUtilisateur;
