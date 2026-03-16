import { useEffect, useState } from "react";

function SupprimerUtilisateur({ utilisateurConnecte, rafraichir} ) {

  const [utilisateurs, setUtilisateurs] = useState([]);
  const [recherche, setRecherche] = useState("");
  const [filtreRole, setFiltreRole] = useState("");
  const [selectionne, setSelectionne] = useState(null);
  const [confirmer, setConfirmer] = useState(false);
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

  const selectionnerUtilisateur = (user) => {
    setSelectionne(user);
    setConfirmer(false);
    setErreur("");
    setSucces("");
  };

  const supprimerUtilisateur = async () => {
    setErreur("");
    setSucces("");
    try {
      const response = await fetch(
        `http://127.0.0.1:5000/api/users/${selectionne.id}`,
        { method: "DELETE" }
      );

      const data = await response.json();

      if (!response.ok) {
        setErreur(data.erreur || "Erreur suppression");
        return;
      }

      setSucces("Utilisateur supprimé avec succès !");
      setSelectionne(null);
      setConfirmer(false);
      chargerUtilisateurs();

    } catch (err) {
      setErreur("Impossible de contacter le serveur.");
    }
  };

  const filtrer = (user) => {
    const nom = user.nom && user.prenom ? `${user.prenom} ${user.nom}`.toLowerCase() : user.identifiant.toLowerCase();
    const matchRole = !filtreRole || user.role === filtreRole;
    const matchRecherche = !recherche || nom.startsWith(recherche.toLowerCase());
    return matchRole && matchRecherche;
  };

  const resultats = utilisateurs.filter(filtrer).slice(0, filtreRole ? undefined : 3);

  return(
    <div className="admin-card">
      <h2 className="admin-card-title">Supprimer un compte utilisateur</h2>

      {erreur && <div className="erreur-message">{erreur}</div>}
      {succes && <div className="succes-message">{succes}</div>}

      <div className="filtres-utilisateurs">
        <select value={filtreRole} onChange={(e) => { setFiltreRole(e.target.value); setSelectionne(null); setConfirmer(false); }}>
          <option value="">Tous les rôles</option>
          <option value="enseignant">Enseignant</option>
          <option value="eleve">Élève</option>
          <option value="parent">Parent</option>
        </select>
        <input
          type="text"
          placeholder="Rechercher par nom..."
          value={recherche}
          onChange={(e) => { setRecherche(e.target.value); setSelectionne(null); setConfirmer(false); setErreur(""); setSucces(""); }}
        />
      </div>

      {recherche && resultats.length === 0 && (
        <p className="aucun-resultat">Utilisateur inexistant.</p>
      )}

      {!recherche && !filtreRole && resultats.length === 0 && (
        <p className="aucun-resultat">Aucun utilisateur trouvé.</p>
      )}

      {resultats.length > 0 && (
        <ul>
          {resultats.map((user) => (
            <li
              key={user.id}
              className={`ligne-utilisateur ${selectionne?.id === user.id ? "ligne-selectionnee" : ""}`}
              onClick={() => {
                if (utilisateurConnecte?.user_id !== user.id && user.role !== "admin") {
                  selectionnerUtilisateur(user);
                }
              }}
            >
              <div className="info-utilisateur">
                <span className="nom-utilisateur">
                  {user.nom && user.prenom ? `${user.prenom} ${user.nom}` : user.identifiant}
                </span>
                <span className="role-badge">{user.role}</span>
                {utilisateurConnecte.user_id === user.id && (
                  <span className="self-badge">vous</span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {selectionne && (
        <div className="suppression-zone">
          {confirmer ? (
            <div className="confirmation-suppression">
              <span>Confirmer la suppression de <strong>{selectionne.prenom} {selectionne.nom || selectionne.identifiant}</strong> ?</span>
              <button className="btn-confirmer" onClick={supprimerUtilisateur}>Oui</button>
              <button className="btn-annuler" onClick={() => setConfirmer(false)}>Non</button>
            </div>
          ) : (
            <button className="btn-supprimer" onClick={() => setConfirmer(true)}>
              Supprimer
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default SupprimerUtilisateur;
