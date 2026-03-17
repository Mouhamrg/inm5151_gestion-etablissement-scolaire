import { useEffect, useState } from "react";

function RetirerAffectation() {
  const [affectationsEleves, setAffectationsEleves] = useState([]);
  const [affectationsEnseignants, setAffectationsEnseignants] = useState([]);
  const [onglet, setOnglet] = useState("eleves"); // "eleves" | "enseignants"

  useEffect(() => {
    chargerAffectationsEleves();
    chargerAffectationsEnseignants();
  }, []);

  const chargerAffectationsEleves = async () => {
    try {
      const response = await fetch("http://127.0.0.1:5000/api/affectations/eleve");
      const data = await response.json();
      setAffectationsEleves(data);
    } catch (err) {
      console.error("Erreur chargement affectations élèves", err);
    }
  };

  const chargerAffectationsEnseignants = async () => {
    try {
      const response = await fetch("http://127.0.0.1:5000/api/affectations/enseignant");
      const data = await response.json();
      setAffectationsEnseignants(data);
    } catch (err) {
      console.error("Erreur chargement affectations enseignants", err);
    }
  };

  const retirerEleve = async (affectationId) => {
    if (!window.confirm("Retirer cet élève de la classe ?")) return;
    try {
      const response = await fetch(
        `http://127.0.0.1:5000/api/affectations/eleve/${affectationId}`,
        { method: "DELETE" }
      );
      if (response.ok) {
        setAffectationsEleves((prev) => prev.filter((a) => a.id !== affectationId));
      } else {
        const data = await response.json();
        alert(data.erreur || "Erreur lors du retrait");
      }
    } catch (err) {
      alert("Impossible de contacter le serveur");
    }
  };

  const retirerEnseignant = async (affectationId) => {
    if (!window.confirm("Retirer cet enseignant de la classe ?")) return;
    try {
      const response = await fetch(
        `http://127.0.0.1:5000/api/affectations/enseignant/${affectationId}`,
        { method: "DELETE" }
      );
      if (response.ok) {
        setAffectationsEnseignants((prev) => prev.filter((a) => a.id !== affectationId));
      } else {
        const data = await response.json();
        alert(data.erreur || "Erreur lors du retrait");
      }
    } catch (err) {
      alert("Impossible de contacter le serveur");
    }
  };

  return (
    <div className="admin-card">
      <h2 className="admin-card-title">Retirer une affectation</h2>

      {/* Onglets */}
      <div className="retirer-onglets">
        <button
          className={`retirer-onglet${onglet === "eleves" ? " actif" : ""}`}
          onClick={() => setOnglet("eleves")}
        >
          Élèves
        </button>
        <button
          className={`retirer-onglet${onglet === "enseignants" ? " actif" : ""}`}
          onClick={() => setOnglet("enseignants")}
        >
          Enseignants
        </button>
      </div>

      {/* Liste élèves */}
      {onglet === "eleves" && (
        <div className="retirer-liste">
          {affectationsEleves.length === 0 ? (
            <p className="retirer-vide">Aucune affectation d'élève.</p>
          ) : (
            affectationsEleves.map((a) => (
              <div key={a.id} className="retirer-item">
                <span>
                  <strong>{a.eleve_nom}</strong> → {a.classe_nom}
                </span>
                <button className="btn-retirer" onClick={() => retirerEleve(a.id)}>
                  Retirer
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Liste enseignants */}
      {onglet === "enseignants" && (
        <div className="retirer-liste">
          {affectationsEnseignants.length === 0 ? (
            <p className="retirer-vide">Aucune affectation d'enseignant.</p>
          ) : (
            affectationsEnseignants.map((a) => (
              <div key={a.id} className="retirer-item">
                <span>
                  <strong>{a.enseignant_nom}</strong> → {a.classe_nom}{" "}
                  <em>({a.matiere})</em>
                </span>
                <button className="btn-retirer" onClick={() => retirerEnseignant(a.id)}>
                  Retirer
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export default RetirerAffectation;