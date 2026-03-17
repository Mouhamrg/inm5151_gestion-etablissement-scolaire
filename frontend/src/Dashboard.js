import { useState } from "react";
import CreerUtilisateur from "./CreerUtilisateur";
import LierParentEleve from "./LierParentEleve";
import ModifierUtilisateur from "./ModifierUtilisateur";
import SupprimerUtilisateur from "./SupprimerUtilisateur";
import CreerClasse from "./CreerClasse";
import ModifierClasse from "./ModifierClasse";
import logo from "./logoblanc.png";
import SupprimerClasse from "./SupprimerClasse";
import AffecterClasse from "./AffecterClasse";
import AffecterEnseignant from "./AffecterEnseignant";
import RetirerAffectation from "./RetirerAffectation";

function Dashboard({ utilisateur, onDeconnexion }) {
  const [rafraichir, setRafraichir] = useState(0);
  const rolesLabels = {
    admin: "Administrateur",
    enseignant: "Enseignant",
    eleve: "Élève",
    parent: "Parent",
  };

  const handleDeconnexion = async () => {
    try {
      await fetch("http://127.0.0.1:5000/api/logout", { method: "POST" });
    } catch (err) {
      // Déconnexion côté client même si le serveur est inaccessible
    }
    onDeconnexion();
  };

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div className="dashboard-brand">
          <img src={logo} alt="AGES" className="dashboard-logo" />
          <span className="dashboard-nom">AGES</span>
        </div>
        <div className="dashboard-user">
          <span className="dashboard-role-badge">
            {rolesLabels[utilisateur.role] || utilisateur.role}
          </span>
          <button className="btn-deconnexion" onClick={handleDeconnexion}>
            Se déconnecter
          </button>
        </div>
      </header>

      <main className="dashboard-main">
        <div className="dashboard-welcome">
          <h2>Bienvenue sur AGES</h2>
          <p>
            Vous êtes connecté en tant que{" "}
            <strong>{rolesLabels[utilisateur.role] || utilisateur.role}</strong>.
          </p>
        </div>

        {utilisateur.role === "admin" && (
          <>
            <div className="admin-section-title">Gestion des utilisateurs</div>
            <div className="admin-grid">
              <CreerUtilisateur onUtilisateurCree={() => setRafraichir(r => r + 1)} />
              <ModifierUtilisateur utilisateurConnecte={utilisateur} rafraichir={rafraichir} onUtilisateurModifie={() => setRafraichir(r => r + 1)} />
              <SupprimerUtilisateur utilisateurConnecte={utilisateur} rafraichir={rafraichir} />
            </div>

            <div className="admin-section-title">Gestion des classes</div>
            <div className="admin-grid">
              <CreerClasse onClasseCree={() => setRafraichir(r => r + 1)} />
              <ModifierClasse rafraichir={rafraichir} />
              <SupprimerClasse />
              <AffecterClasse />
              <AffecterEnseignant />
              <RetirerAffectation />
            </div>

            <div className="admin-section-title">Liens parent-élève</div>
            <div className="admin-grid">
              <LierParentEleve rafraichir={rafraichir} />
            </div>
          </>
          )}
      </main>
    </div>
  );
}

export default Dashboard;
