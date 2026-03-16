import { useEffect, useState } from "react";

function SupprimerUtilisateur({ utilisateurConnecte, rafraichir} ) {

  const [utilisateurs, setUtilisateurs] = useState([]);
  const [recherche, setRecherche] = useState("");
  const [filtreRole, setFiltreRole] = useState("");
  const [confirmerSupprId, setConfirmerSupprId] = useState(null);
  const [erreur, setErreur] = useState("");
  const [succes, setSucces] = useState("");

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

  const supprimerUtilisateur = async (userId) => {
    setErreur("");
    setSucces("");
    try {
      const response = await fetch(
        `http://127.0.0.1:5000/api/users/${userId}`,
        { method: "DELETE"}
      );

      const data = await response.json();

      if (!response.ok) {
        setErreur(data.erreur || "Erreur suppression");
        return;
      }

      setSucces("Utilisateur supprimé avec succès !");
      setConfirmerSupprId(null);
      chargerUtilisateurs();

    } catch (err) {
      setErreur("Impossible de contacter le serveur.");
    }
  };

  return(
    <div className="admin-card">
      <h2 className="admin-card-title">Supprimer un compte utilisateur</h2>

      {erreur && <div className="erreur-message">{erreur}</div>}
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
          placeholder="Rechercher par identifiant..."
          value={recherche}
          onChange={(e) => { setRecherche(e.target.value); setConfirmerSupprId(null); setErreur(""); setSucces(""); }}
        />
      </div>

      {recherche && utilisateurs.filter((user) =>
          (!filtreRole || user.role === filtreRole) &&
          user.identifiant.toLowerCase().includes(recherche.toLowerCase())
        ).length === 0 && (
          <p className="aucun-resultat">Utilisateur inexistant.</p>
        )}

      {recherche && utilisateurs.filter((user) =>
          (!filtreRole || user.role === filtreRole) &&
          user.identifiant.toLowerCase().includes(recherche.toLowerCase())
        ).length > 0 && (
        <ul>
          {utilisateurs
            .filter((user) =>
              (!filtreRole || user.role === filtreRole) &&
              user.identifiant.toLowerCase().includes(recherche.toLowerCase())
            )
            .map((user) => (
            <li key={user.id} className="ligne-utilisateur-col">
              <div className="info-utilisateur">
                <span className="nom-utilisateur">
                  {user.nom && user.prenom ? `${user.prenom} ${user.nom}` : user.identifiant}
                </span>
                <span className="role-badge">{user.role}</span>
                {utilisateurConnecte.user_id === user.id && (
                  <span className="self-badge">vous</span>
                )}
              </div>

              {utilisateurConnecte?.user_id !== user.id &&
               user.role !== "admin" && (
                confirmerSupprId === user.id ? (
                  <div className="confirmation-suppression">
                    <span>Confirmer la suppression ?</span>
                    <button className="btn-confirmer" onClick={() => supprimerUtilisateur(user.id)}>Oui</button>
                    <button className="btn-annuler" onClick={() => setConfirmerSupprId(null)}>Non</button>
                  </div>
                ) : (
                  <button
                    className="btn-supprimer"
                    onClick={() => { setConfirmerSupprId(user.id); setErreur(""); setSucces(""); }}
                  >
                    Supprimer
                  </button>
                )
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default SupprimerUtilisateur;
