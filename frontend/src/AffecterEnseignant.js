import { useEffect, useState } from "react";

function AffecterEnseignant() {
  const [enseignants, setEnseignants] = useState([]);
  const [classes, setClasses] = useState([]);

  const [enseignantId, setEnseignantId] = useState("");
  const [classeId, setClasseId] = useState("");
  const [matiere, setMatiere] = useState("");

  useEffect(() => {
    chargerEnseignants();
    chargerClasses();
  }, []);

  const chargerEnseignants = async () => {
    try {
      const response = await fetch("http://127.0.0.1:5000/api/enseignants");
      const data = await response.json();
      setEnseignants(data);
    } catch (err) {
      console.error("Erreur chargement enseignants", err);
    }
  };

  const chargerClasses = async () => {
    try {
      const response = await fetch("http://127.0.0.1:5000/api/classes");
      const data = await response.json();
      setClasses(data);
    } catch (err) {
      console.error("Erreur chargement classes", err);
    }
  };

  const affecter = async () => {
    if (!enseignantId || !classeId || !matiere.trim()) {
      alert("Veuillez sélectionner un enseignant, une classe et saisir une matière");
      return;
    }

    try {
      const response = await fetch("http://127.0.0.1:5000/api/affectations/enseignant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enseignant_id: parseInt(enseignantId),
          classe_id: parseInt(classeId),
          matiere: matiere.trim()
        })
      });

      const data = await response.json();

      if (!response.ok) {
        alert(data.erreur || "Erreur lors de l'affectation");
        return;
      }

      alert("Enseignant affecté avec succès !");
      setEnseignantId("");
      setClasseId("");
      setMatiere("");

    } catch (err) {
      alert("Impossible de contacter le serveur");
    }
  };

  return (
    <div className="admin-card">
      <h2 className="admin-card-title">Affecter un enseignant à une classe</h2>

      <div className="form-group">
        <label>Enseignant</label>
        <select
          value={enseignantId}
          onChange={(e) => setEnseignantId(e.target.value)}
        >
          <option value="">-- Sélectionner un enseignant --</option>
          {enseignants.map((ens) => (
            <option key={ens.id} value={ens.id}>
              {ens.prenom} {ens.nom}
            </option>
          ))}
        </select>
      </div>

      <div className="form-group">
        <label>Classe</label>
        <select
          value={classeId}
          onChange={(e) => setClasseId(e.target.value)}
        >
          <option value="">-- Sélectionner une classe --</option>
          {classes.map((classe) => (
            <option key={classe.id} value={classe.id}>
              {classe.nom} ({classe.niveau})
            </option>
          ))}
        </select>
      </div>

      <div className="form-group">
        <label>Matière</label>
        <input
          type="text"
          placeholder="Ex : Mathématiques"
          value={matiere}
          onChange={(e) => setMatiere(e.target.value)}
        />
      </div>

      <button className="btn-primary" onClick={affecter}>
        Affecter
      </button>
    </div>
  );
}

export default AffecterEnseignant;