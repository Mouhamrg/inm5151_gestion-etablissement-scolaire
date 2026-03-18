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

const MENU = [
  {
    groupe: "Utilisateurs",
    icone: "👤",
    items: [
      { id: "creer-utilisateur", label: "Créer" },
      { id: "modifier-utilisateur", label: "Modifier" },
      { id: "supprimer-utilisateur", label: "Supprimer" },
    ],
  },
  {
    groupe: "Classes",
    icone: "🏫",
    items: [
      { id: "creer-classe", label: "Créer" },
      { id: "modifier-classe", label: "Modifier" },
      { id: "supprimer-classe", label: "Supprimer" },
      { id: "affecter-eleve", label: "Affecter un élève" },
      { id: "affecter-enseignant", label: "Affecter un enseignant" },
      { id: "retirer-affectation", label: "Retirer affectation" },
    ],
  },
  {
    groupe: "Parents",
    icone: "👨‍👩‍👧",
    items: [
      { id: "lier-parent", label: "Lier parent-élève" },
    ],
  },
];

function Dashboard({ utilisateur, onDeconnexion }) {
  const [rafraichir, setRafraichir] = useState(0);
  const [sectionActive, setSectionActive] = useState(null);
  const [groupeOuvert, setGroupeOuvert] = useState("Utilisateurs");

  const rolesLabels = {
    admin: "Administrateur",
    enseignant: "Enseignant",
    eleve: "Élève",
    parent: "Parent",
  };

  const handleDeconnexion = async () => {
    try {
      await fetch("http://127.0.0.1:5000/api/logout", { method: "POST" });
    } catch (err) {}
    onDeconnexion();
  };

  const toggleGroupe = (groupe) => {
    setGroupeOuvert(groupeOuvert === groupe ? null : groupe);
  };

  const renderContenu = () => {
    switch (sectionActive) {
      case "creer-utilisateur":
        return <CreerUtilisateur onUtilisateurCree={() => setRafraichir(r => r + 1)} />;
      case "modifier-utilisateur":
        return <ModifierUtilisateur utilisateurConnecte={utilisateur} rafraichir={rafraichir} onUtilisateurModifie={() => setRafraichir(r => r + 1)} />;
      case "supprimer-utilisateur":
        return <SupprimerUtilisateur utilisateurConnecte={utilisateur} rafraichir={rafraichir} />;
      case "creer-classe":
        return <CreerClasse onClasseCree={() => setRafraichir(r => r + 1)} />;
      case "modifier-classe":
        return <ModifierClasse rafraichir={rafraichir} />;
      case "supprimer-classe":
        return <SupprimerClasse />;
      case "affecter-eleve":
        return <AffecterClasse />;
      case "affecter-enseignant":
        return <AffecterEnseignant />;
      case "retirer-affectation":
        return <RetirerAffectation />;
      case "lier-parent":
        return <LierParentEleve rafraichir={rafraichir} />;
      default:
        return (
          <div className="dashboard-accueil">
            <h2>Bienvenue sur AGES</h2>
            <p>Sélectionnez une action dans le menu pour commencer.</p>
          </div>
        );
    }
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

      <div className="dashboard-body">
        {utilisateur.role === "admin" && (
          <aside className="sidebar">
            {MENU.map(({ groupe, icone, items }) => (
              <div key={groupe} className="sidebar-groupe">
                <button
                  className={`sidebar-groupe-titre ${groupeOuvert === groupe ? "ouvert" : ""}`}
                  onClick={() => toggleGroupe(groupe)}
                >
                  <span>{icone} {groupe}</span>
                  <span className="sidebar-chevron">{groupeOuvert === groupe ? "▾" : "▸"}</span>
                </button>
                {groupeOuvert === groupe && (
                  <ul className="sidebar-items">
                    {items.map(({ id, label }) => (
                      <li key={id}>
                        <button
                          className={`sidebar-item ${sectionActive === id ? "actif" : ""}`}
                          onClick={() => setSectionActive(id)}
                        >
                          {label}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </aside>
        )}

        <main className="dashboard-main">
          {renderContenu()}
        </main>
      </div>
    </div>
  );
}

export default Dashboard;
