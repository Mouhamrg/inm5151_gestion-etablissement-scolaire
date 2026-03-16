import { useEffect, useState } from "react";

function SupprimerUtilisateur({ utilisateurConnecte, rafraichir} ) {

  const [utilisateurs, setUtilisateurs] = useState([]);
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

  const supprimerUtilisateur = async (userId) => {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer cet utilisateur ?"))
      return;

    try {
      const response = await fetch(
        `http://127.0.0.1:5000/api/users/${userId}`,
        { method: "DELETE"}
      );

      const data = await response.json();

      if (!response.ok) {
        alert(data.erreur || "Erreur suppression");
        return;
      }

      alert("Utilisateur supprimé avec succès !");
      chargerUtilisateurs();

    } catch (err) {
      alert("Impossible de contacter le serveur.")
    }
  };

  return(
    <div className="admin-card">
      <h2 className="admin-card-title">Supprimer un compte utilisateur</h2>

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
          onChange={(e) => setRecherche(e.target.value)}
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
            <li key={user.id} className="ligne-utilisateur">
              <div className="info-utilisateur">
                <span className="email-utilisateur">{user.identifiant}</span>
                {user.nom && user.prenom && (
                  <span className="nom-utilisateur">{user.prenom} {user.nom}</span>
                )}
                <span className="role-badge">{user.role}</span>
                {utilisateurConnecte.user_id === user.id && (
                  <span className="self-badge">vous</span>
                )}
              </div>

              {utilisateurConnecte?.user_id !== user.id &&
               user.role !== "admin" && (
                <button
                  className="btn-supprimer"
                  onClick={() => supprimerUtilisateur(user.id)}
                >
                  Supprimer
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default SupprimerUtilisateur;