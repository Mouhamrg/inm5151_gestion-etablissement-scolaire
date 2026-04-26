import { useEffect, useState } from "react";

function ModifierResultats({ utilisateur, onToast }) {

  const [classes, setClasses] = useState([]);
  const [classeId, setClasseId] = useState("");
  const [resultats, setResultats] = useState([]);
  const [chargement, setChargement] = useState(false);
  const [classeChargee, setClasseChargee] = useState(false);

  useEffect(() => {
    chargerClasses();
  }, []);

  useEffect(() => {
    if (classeId) {
      chargerResultats(classeId);
    } else {
      setResultats([]);
      setClasseChargee(false);
    }
  }, [classeId]);

  const chargerClasses = async () => {
    try {
      const response = await fetch("http://127.0.0.1:5000/api/classes");
      const data = await response.json();
      setClasses(data);
    } catch (err) {
      console.error("Erreur chargement classes", err);
    }
  };

  const chargerResultats = async (id) => {
    setChargement(true);
    setClasseChargee(false);
    try {
      const response = await fetch(
        `http://127.0.0.1:5000/api/resultats?classe_id=${id}`
      );
      const data = await response.json();
      setResultats(data);
    } catch (err) {
      console.error("Erreur chargement résultats", err);
      setResultats([]);
    } finally {
      setChargement(false);
      setClasseChargee(true);
    }
  };

  const modifierNote = async (resultatId, nouvelleNote) => {
    try {
      const response = await fetch(
        `http://127.0.0.1:5000/api/resultats/${resultatId}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ note_finale: parseFloat(nouvelleNote) }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        onToast(data.erreur || "Erreur lors de la modification", "erreur");
        return;
      }

      onToast("Note mise à jour avec succès !");
      chargerResultats(classeId);

    } catch (err) {
      onToast("Impossible de contacter le serveur.", "erreur");
    }
  };

  const handleChange = (index, value) => {
    const newResultats = [...resultats];
    newResultats[index].note_finale = value;
    setResultats(newResultats);
  };

  return (
    <div className="admin-card">
      <h2 className="admin-card-title">Modifier les résultats scolaires</h2>

      <div className="form-group">
        <label>Classe</label>
        <select
          value={classeId}
          onChange={(e) => setClasseId(e.target.value)}
        >
          <option value="">-- Sélectionner une classe --</option>
          {classes.map((classe) => (
            <option key={classe.id} value={classe.id}>
              {classe.nom}
            </option>
          ))}
        </select>
      </div>

      {chargement && (
        <p style={{ color: "#6b7280", fontStyle: "italic" }}>Chargement des résultats...</p>
      )}

      {!chargement && classeChargee && resultats.length === 0 && (
        <p style={{ color: "#9ca3af", fontStyle: "italic" }}>
          Aucun résultat enregistré pour cette classe.
        </p>
      )}

      {!chargement && resultats.length > 0 && (
        <ul style={{ padding: 0, listStyle: "none", marginTop: "1rem" }}>
          {resultats.map((res, index) => (
            <li key={res.id} className="ligne-utilisateur">
              <div className="info-utilisateur">
                <span className="email-utilisateur">{res.nom_eleve}</span>
              </div>

              <input
                type="number"
                min="0"
                max="100"
                value={res.note_finale}
                onChange={(e) => handleChange(index, e.target.value)}
                style={{ width: "80px", marginRight: "10px" }}
              />

              <button
                className="btn-creer"
                style={{ padding: "0.4rem 0.85rem", fontSize: "0.9rem", marginTop: 0 }}
                onClick={() => modifierNote(res.id, res.note_finale)}
              >
                Enregistrer
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default ModifierResultats;