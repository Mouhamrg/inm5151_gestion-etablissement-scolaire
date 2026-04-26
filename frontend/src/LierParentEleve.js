import { useEffect, useState } from "react";

function LierParentEleve({ rafraichir, onToast }) {
  const [parents, setParents] = useState([]);
  const [eleves, setEleves] = useState([]);
  const [parentId, setParentId] = useState("");
  const [eleveId, setEleveId] = useState("");
  const [elevesLies, setElevesLies] = useState([]);

  const [erreurParent, setErreurParent] = useState("");
  const [erreurEleve, setErreurEleve] = useState("");
  const [erreur, setErreur] = useState("");
  const [succes, setSucces] = useState("");
  const [chargement, setChargement] = useState(false);
  const [chargementListe, setChargementListe] = useState(false);

  // Charger les parents et élèves au montage et à chaque rafraichissement
  useEffect(() => {
    chargerUtilisateurs();
  }, [rafraichir]);

  // Charger les élèves liés quand un parent est sélectionné
  useEffect(() => {
    if (parentId) {
      chargerElevesLies(parentId);
    } else {
      setElevesLies([]);
    }
  }, [parentId]);

  const chargerUtilisateurs = async () => {
    try {
      const response = await fetch("http://127.0.0.1:5000/api/users");
      const data = await response.json();
      setParents(data.filter((u) => u.role === "parent"));
      setEleves(data.filter((u) => u.role === "eleve"));
    } catch (err) {
      setErreur("Impossible de charger les utilisateurs.");
    }
  };

  const chargerElevesLies = async (pid) => {
    setChargementListe(true);
    try {
      const response = await fetch(
        `http://127.0.0.1:5000/api/parents/${pid}/eleves`
      );
      if (response.ok) {
        const data = await response.json();
        setElevesLies(data);
      } else {
        setElevesLies([]);
      }
    } catch (err) {
      setElevesLies([]);
    } finally {
      setChargementListe(false);
    }
  };

  const handleParentChange = (e) => {
    setParentId(e.target.value);
    setErreurParent("");
    setEleveId("");
    setErreur("");
    setSucces("");
  };

  const handleEleveChange = (e) => {
    setEleveId(e.target.value);
    setErreurEleve("");
    setErreur("");
    setSucces("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErreur("");
    setErreurParent("");
    setErreurEleve("");
    setSucces("");

    if (!parentId) {
      setErreurParent("Veuillez sélectionner un parent.");
      return;
    }
    if (!eleveId) {
      setErreurEleve("Veuillez sélectionner un élève.");
      return;
    }

    setChargement(true);

    try {
      const response = await fetch(
        `http://127.0.0.1:5000/api/parents/${parentId}/eleves`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ eleve_id: parseInt(eleveId) }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setErreur(data.erreur || "Erreur lors de la liaison.");
        return;
      }

      const parentLabel = parents.find((p) => p.id === parseInt(parentId))?.identifiant || "";
      const eleveLabel = eleves.find((el) => el.id === parseInt(eleveId))?.identifiant || "";
      onToast(`L'élève « ${eleveLabel} » a été lié au parent « ${parentLabel} » avec succès.`);
      setEleveId("");
      chargerElevesLies(parentId);
    } catch (err) {
      setErreur("Impossible de contacter le serveur. Vérifiez que le backend est démarré.");
    } finally {
      setChargement(false);
    }
  };

  const parentSelectionne = parents.find((p) => p.id === parseInt(parentId));

  return (
    <div className="admin-card">
      <h2 className="admin-card-title">Lier un parent à un élève</h2>

      <form onSubmit={handleSubmit} className="admin-form">
        {/* Sélection du parent */}
        <div className="form-group">
          <label htmlFor="parent">Parent</label>
          <select id="parent" value={parentId} onChange={handleParentChange}>
            <option value="">-- Sélectionner un parent --</option>
            {parents.map((p) => (
              <option key={p.id} value={p.id}>
                {p.identifiant}
              </option>
            ))}
          </select>
          {erreurParent && <span className="erreur-champ">{erreurParent}</span>}
        </div>

        {/* Élèves déjà liés */}
        {parentId && (
          <div className="eleves-lies-section">
            <span className="eleves-lies-label">
              Élèves déjà liés à ce parent :
            </span>
            {chargementListe ? (
              <span className="eleves-lies-vide">Chargement...</span>
            ) : elevesLies.length === 0 ? (
              <span className="eleves-lies-vide">Aucun élève lié pour l'instant.</span>
            ) : (
              <div className="eleves-lies-liste">
                {elevesLies.map((el) => (
                  <span key={el.id} className="eleve-lie-badge">
                    {el.identifiant}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Sélection de l'élève */}
        <div className="form-group">
          <label htmlFor="eleve">Élève à lier</label>
          <select
            id="eleve"
            value={eleveId}
            onChange={handleEleveChange}
            disabled={!parentId}
          >
            <option value="">-- Sélectionner un élève --</option>
            {eleves.map((el) => (
              <option key={el.id} value={el.id}>
                {el.identifiant}
              </option>
            ))}
          </select>
          {erreurEleve && <span className="erreur-champ">{erreurEleve}</span>}
        </div>

        {erreur && <div className="erreur-message">{erreur}</div>}
        {succes && <div className="succes-message">{succes}</div>}

        <button
          type="submit"
          className="btn-creer"
          disabled={chargement || !parentId || !eleveId}
        >
          {chargement ? "Liaison en cours..." : "Lier le parent à l'élève"}
        </button>
      </form>
    </div>
  );
}

export default LierParentEleve;