import { useEffect, useState } from "react";

function SaisirResultats({ onToast }) {
  const [classes, setClasses] = useState([]);
  const [eleves, setEleves] = useState([]);
  const [classeId, setClasseId] = useState("");
  const [eleveId, setEleveId] = useState("");
  const [note, setNote] = useState("");
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    chargerClasses();
  }, []);

  useEffect(() => {
    if (classeId) {
      chargerElevesParClasse(classeId);
      setEleveId("");
    } else {
      setEleves([]);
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

  const chargerElevesParClasse = async (id) => {
    try {
      const response = await fetch("http://127.0.0.1:5000/api/affectations/eleve");
      const data = await response.json();
      const elevesClasse = data
        .filter((a) => a.classe_id === parseInt(id))
        .map((a) => ({ id: a.eleve_id, nom: a.eleve_nom }));
      setEleves(elevesClasse);
    } catch (err) {
      console.error("Erreur chargement élèves par classe", err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErreur("");

    if (!classeId || !eleveId || note === "") {
      setErreur("Veuillez remplir tous les champs.");
      return;
    }

    try {
      const response = await fetch("http://127.0.0.1:5000/api/resultats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eleve_id: parseInt(eleveId),
          classe_id: parseInt(classeId),
          note_finale: parseFloat(note),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErreur(data.erreur || "Erreur lors de la saisie.");
        return;
      }

      onToast("Résultat enregistré avec succès !");
      setClasseId("");
      setEleveId("");
      setNote("");
    } catch (err) {
      setErreur("Impossible de contacter le serveur.");
    }
  };

  return (
    <div className="admin-card">
      <h2 className="admin-card-title">Saisir les résultats scolaires</h2>

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Classe</label>
          <select value={classeId} onChange={(e) => setClasseId(e.target.value)}>
            <option value="">-- Sélectionner une classe --</option>
            {classes.map((classe) => (
              <option key={classe.id} value={classe.id}>
                {classe.nom}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>Élève</label>
          <select value={eleveId} onChange={(e) => setEleveId(e.target.value)}>
            <option value="">-- Sélectionner un élève --</option>
            {eleves.map((eleve) => (
              <option key={eleve.id} value={eleve.id}>
                {eleve.nom}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>Note finale (%)</label>
          <input
            type="number"
            min="0"
            max="100"
            step="0.1"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ex: 85.5"
          />
        </div>

        {erreur && <div className="erreur-message">{erreur}</div>}

        <button type="submit" className="btn-creer">
          Enregistrer le résultat
        </button>
      </form>
    </div>
  );
}

export default SaisirResultats;
