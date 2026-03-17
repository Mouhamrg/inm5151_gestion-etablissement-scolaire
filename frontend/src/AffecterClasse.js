import { useEffect, useState } from "react";

function AffecterClasse() {

  const [eleves, setEleves] = useState([]);
  const [classes, setClasses] = useState([]);

  const [eleveId, setEleveId] = useState("");
  const [classeId, setClasseId] = useState("");

  useEffect(() => {
    chargerEleves();
    chargerClasses();
  }, []);

  const chargerEleves = async () => {
    try {
      const response = await fetch("http://127.0.0.1:5000/api/eleves");
      const data = await response.json();
      setEleves(data);
    } catch (err) {
      console.error("Erreur chargement élèves", err);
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

    if (!eleveId || !classeId) {
      alert("Veuillez sélectionner un élève et une classe");
      return;
    }

    try {
      const response = await fetch(
        "http://127.0.0.1:5000/api/affectations/eleve",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            eleve_id: eleveId,
            classe_id: classeId
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        alert(data.erreur || "Erreur lors de l'affectation");
        return;
      }

      alert("Élève affecté avec succès !");
      setEleveId("");
      setClasseId("");

    } catch (err) {
      alert("Impossible de contacter le serveur");
    }
  };

  return (
    <div className="admin-card">

      <h2 className="admin-card-title">Affecter un élève à une classe</h2>

      <div className="form-group">
        <label>Élève</label>
        <select
          value={eleveId}
          onChange={(e) => setEleveId(e.target.value)}
        >
          <option value="">-- Sélectionner un élève --</option>
          {eleves.map((eleve) => (
            <option key={eleve.id} value={eleve.id}>
              {eleve.nom} {eleve.prenom}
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

      <button className="btn-primary" onClick={affecter}>
        Affecter
      </button>

    </div>
  );
}

export default AffecterClasse;