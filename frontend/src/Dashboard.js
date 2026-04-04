import { useState } from "react";
import CreerUtilisateur from "./CreerUtilisateur";
import LierParentEleve from "./LierParentEleve";
import GererUtilisateur from "./GererUtilisateur";
import CreerClasse from "./CreerClasse";
import GererClasse from "./GererClasse";
import logo from "./logoblanc.png";
import GererAffectation from "./GererAffectation";
import ModifierResultats from "./ModifierResultats";
import ConsulterResultats from "./ConsulterResultats";

const MENU_ADMIN = [
  {
    groupe: "Utilisateurs",
    icone: "👤",
    items: [
      { id: "creer-utilisateur", label: "Créer" },
      { id: "gerer-utilisateur", label: "Modifier / Supprimer" },
    ],
  },
  {
    groupe: "Classes",
    icone: "🏫",
    items: [
      { id: "creer-classe", label: "Créer" },
      { id: "gerer-classe", label: "Gérer" },
      { id: "gerer-affectation", label: "Affectations" },
    ],
  },
  {
    groupe: "Parents",
    icone: "👨‍👩‍👧",
    items: [
      { id: "lier-parent", label: "Lier parent-élève" },
    ],
  },
  {
    groupe: "Résultats",
    icone: "📊",
    items: [
      { id: "modifier-resultats", label: "Modifier les résultats" },
    ],
  },
];

const MENU_ENSEIGNANT = [
  {
    groupe: "Résultats",
    icone: "📊",
    items: [
      { id: "modifier-resultats", label: "Modifier les résultats" },
    ],
  },
];

const MENU_ELEVE = [
  {
    groupe: "Résultats",
    icone: "📊",
    items: [
      { id: "consulter-resultats", label: "Mes résultats" }
    ],
  },
];

const getMenu = (role) => {
  switch (role) {
    case "admin":       return MENU_ADMIN;
    case "enseignant":  return MENU_ENSEIGNANT;
    case "eleve":       return MENU_ELEVE;
    default:            return [];
  }
};

const getGroupeDefaut = (role) => {
  switch (role) {
    case "admin":       return "Utilisateurs";
    case "enseignant":  return "Résultats";
    case "eleve":       return "Résultats";
    default :           return null; 
  }
}

function Dashboard({ utilisateur, onDeconnexion }) {
  const [rafraichir, setRafraichir] = useState(0);
  const [sectionActive, setSectionActive] = useState(null);
  const [groupeOuvert, setGroupeOuvert] = useState(
    getGroupeDefaut(utilisateur.role)
  );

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
      case "gerer-utilisateur":
        return <GererUtilisateur utilisateurConnecte={utilisateur} rafraichir={rafraichir} onUtilisateurModifie={() => setRafraichir(r => r + 1)} />;
      case "creer-classe":
        return <CreerClasse onClasseCree={() => setRafraichir(r => r + 1)} />;
      case "gerer-classe":
        return <GererClasse rafraichir={rafraichir} />;
      case "gerer-affectation":
        return <GererAffectation />;
      case "lier-parent":
        return <LierParentEleve rafraichir={rafraichir} />;
      case "modifier-resultats":
        return <ModifierResultats utilisateur={utilisateur} />;
      case "consulter-resultats":
        return <ConsulterResultats utilisateur={utilisateur} />
      default:
        return (
          <div className="dashboard-accueil">
            <h2>Bienvenue sur AGES</h2>
            <p>Sélectionnez une action dans le menu pour commencer.</p>
          </div>
        );
    }
  };

  const menu = getMenu(utilisateur.role);
  const afficherSidebar = menu.length > 0;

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
        {afficherSidebar && (
          <aside className="sidebar">
            {menu.map(({ groupe, icone, items }) => (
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