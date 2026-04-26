import { useState, useEffect } from "react";
import { FiUserPlus, FiBook, FiUsers, FiEdit, FiBarChart2, FiClipboard } from "react-icons/fi";
import { PieChart, Pie, Tooltip, Legend, ResponsiveContainer } from "recharts";
import CreerUtilisateur from "./CreerUtilisateur";
import LierParentEleve from "./LierParentEleve";
import GererUtilisateur from "./GererUtilisateur";
import CreerClasse from "./CreerClasse";
import GererClasse from "./GererClasse";
import logo from "./logoblanc.png";
import GererAffectation from "./GererAffectation";
import SaisirResultats from "./SaisirResultats";
import ModifierResultats from "./ModifierResultats";
import ConsulterResultats from "./ConsulterResultats";
import Toast from "./Toast";
import ConsulterResultatsParent from "./ConsulterResultatsParent";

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
      { id: "saisir-resultats", label: "Saisir les résultats" },
      { id: "modifier-resultats", label: "Modifier les résultats" },
    ],
  },
];

const MENU_ENSEIGNANT = [
  {
    groupe: "Résultats",
    icone: "📊",
    items: [
      { id: "saisir-resultats", label: "Saisir les résultats" },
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

const MENU_PARENT = [
  {
    groupe: "Résultats",
    icone: "📊",
    items: [
      { id: "consulter-resultats-parent", label: "Résultats de mes enfants" },
    ],
  },
];

const getMenu = (role) => {
  switch (role) {
    case "admin":       return MENU_ADMIN;
    case "enseignant":  return MENU_ENSEIGNANT;
    case "eleve":       return MENU_ELEVE;
    case "parent":     return MENU_PARENT;
    default:            return [];
  }
};

const getGroupeDefaut = (role) => {
  switch (role) {
    case "admin":       return "Utilisateurs";
    case "enseignant":  return "Résultats";
    case "eleve":       return "Résultats";
    case "parent":     return "Résultats"; 
    default :           return null; 
  }
}

function Dashboard({ utilisateur, onDeconnexion }) {
  const [rafraichir, setRafraichir] = useState(0);
  const [sectionActive, setSectionActive] = useState(null);
  const [groupeOuvert, setGroupeOuvert] = useState(
    getGroupeDefaut(utilisateur.role)
  );
  const [stats, setStats] = useState({ eleves: 0, enseignants: 0, parents: 0, classes: 0 });
  const [toast, setToast] = useState({ message: "", type: "succes" });

  const showToast = (message, type = "succes") => {
    setToast({ message, type });
  };

  useEffect(() => {
    if (utilisateur.role === "admin") {
      chargerStats();
    }
  }, [rafraichir, utilisateur.role]);

  const chargerStats = async () => {
    try {
      const [usersRes, classesRes] = await Promise.all([
        fetch("http://127.0.0.1:5000/api/users"),
        fetch("http://127.0.0.1:5000/api/classes"),
      ]);
      const users = await usersRes.json();
      const classes = await classesRes.json();
      setStats({
        eleves: users.filter(u => u.role === "eleve").length,
        enseignants: users.filter(u => u.role === "enseignant").length,
        parents: users.filter(u => u.role === "parent").length,
        classes: classes.length,
      });
    } catch (err) {
      console.error("Erreur chargement stats", err);
    }
  };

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
        return <CreerUtilisateur onUtilisateurCree={() => { setRafraichir(r => r + 1); showToast("Utilisateur créé avec succès !"); }} />;
      case "gerer-utilisateur":
        return <GererUtilisateur utilisateurConnecte={utilisateur} rafraichir={rafraichir} onUtilisateurModifie={() => { setRafraichir(r => r + 1); showToast("Utilisateur modifié avec succès !"); }} />;
      case "creer-classe":
        return <CreerClasse onClasseCree={() => { setRafraichir(r => r + 1); showToast("Classe créée avec succès !"); }} />;
      case "gerer-classe":
        return <GererClasse rafraichir={rafraichir} onToast={showToast} />;
      case "gerer-affectation":
        return <GererAffectation onToast={showToast} />;
      case "lier-parent":
        return <LierParentEleve rafraichir={rafraichir} onToast={showToast} />;
      case "saisir-resultats":
        return <SaisirResultats onToast={showToast} />;
      case "modifier-resultats":
        return <ModifierResultats utilisateur={utilisateur} onToast={showToast} />;
      case "consulter-resultats":
        return <ConsulterResultats utilisateur={utilisateur} />;
      case "consulter-resultats-parent":
        return <ConsulterResultatsParent utilisateur={utilisateur} />
      default:
        return (
          <div className="dashboard-accueil">
            {utilisateur.role === "admin" && (
              <div className="stats-header">
                <div className="stats-container">
                  <div className="stat-card">
                    <span className="stat-nombre">{stats.eleves}</span>
                    <span className="stat-label">Élèves</span>
                  </div>
                  <div className="stat-card">
                    <span className="stat-nombre">{stats.enseignants}</span>
                    <span className="stat-label">Enseignants</span>
                  </div>
                  <div className="stat-card">
                    <span className="stat-nombre">{stats.parents}</span>
                    <span className="stat-label">Parents</span>
                  </div>
                  <div className="stat-card">
                    <span className="stat-nombre">{stats.classes}</span>
                    <span className="stat-label">Classes</span>
                  </div>
                </div>
                {(stats.eleves + stats.enseignants + stats.parents) > 0 && (
                  <div className="stats-graphique">
                    <p className="stats-graphique-titre">Répartition des utilisateurs</p>
                    <ResponsiveContainer width={220} height={200}>
                      <PieChart>
                        <Pie
                          data={[
                            { name: "Élèves", value: stats.eleves, fill: "#2e6da4" },
                            { name: "Enseignants", value: stats.enseignants, fill: "#60a5fa" },
                            { name: "Parents", value: stats.parents, fill: "#93c5fd" },
                          ].filter(d => d.value > 0)}
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={75}
                          dataKey="value"
                        />
                        <Tooltip />
                        <Legend iconSize={10} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            )}
            <div className="accueil-centre">
              <h2>Bienvenue, {rolesLabels[utilisateur.role]}</h2>
              <p>Sélectionnez une action dans le menu ou utilisez un raccourci ci-dessous.</p>
              <div className="accueil-raccourcis">
                {utilisateur.role === "admin" && (
                  <>
                    <button className="raccourci-card" onClick={() => setSectionActive("creer-utilisateur")}>
                      <FiUserPlus className="raccourci-icone" />
                      <span className="raccourci-label">Créer un utilisateur</span>
                    </button>
                    <button className="raccourci-card" onClick={() => setSectionActive("creer-classe")}>
                      <FiBook className="raccourci-icone" />
                      <span className="raccourci-label">Créer une classe</span>
                    </button>
                    <button className="raccourci-card" onClick={() => setSectionActive("gerer-affectation")}>
                      <FiUsers className="raccourci-icone" />
                      <span className="raccourci-label">Gérer les affectations</span>
                    </button>
                    <button className="raccourci-card" onClick={() => setSectionActive("saisir-resultats")}>
                      <FiClipboard className="raccourci-icone" />
                      <span className="raccourci-label">Saisir les résultats</span>
                    </button>
                  </>
                )}
                {utilisateur.role === "enseignant" && (
                  <>
                    <button className="raccourci-card" onClick={() => setSectionActive("saisir-resultats")}>
                      <FiClipboard className="raccourci-icone" />
                      <span className="raccourci-label">Saisir les résultats</span>
                    </button>
                    <button className="raccourci-card" onClick={() => setSectionActive("modifier-resultats")}>
                      <FiEdit className="raccourci-icone" />
                      <span className="raccourci-label">Modifier les résultats</span>
                    </button>
                  </>
                )}
                {utilisateur.role === "eleve" && (
                  <button className="raccourci-card" onClick={() => setSectionActive("consulter-resultats")}>
                    <FiBarChart2 className="raccourci-icone" />
                    <span className="raccourci-label">Mes résultats</span>
                  </button>
                )}
                {utilisateur.role === "parent" && (
                  <button className="raccourci-card" onClick={() => setSectionActive("consulter-resultats-parent")}>
                    <FiBarChart2 className="raccourci-icone" />
                    <span className="raccourci-label">Résultats de mes enfants</span>
                  </button>
                )}
              </div>
            </div>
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
            {menu.map(({ groupe, items }) => (
              <div key={groupe} className="sidebar-groupe">
                <button
                  className={`sidebar-groupe-titre ${groupeOuvert === groupe ? "ouvert" : ""}`}
                  onClick={() => toggleGroupe(groupe)}
                >
                  <span>{groupe}</span>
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

      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: "", type: "succes" })}
      />
    </div>
  );
}

export default Dashboard;