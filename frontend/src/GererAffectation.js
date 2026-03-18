import { useEffect, useState } from "react";

function GererAffectation() {
  const [onglet, setOnglet] = useState("eleve");
  const [eleves, setEleves] = useState([]);
  const [enseignants, setEnseignants] = useState([]);
  const [classes, setClasses] = useState([]);
  const [affectationsEleves, setAffectationsEleves] = useState([]);
  const [affectationsEnseignants, setAffectationsEnseignants] = useState([]);

  const [eleveId, setEleveId] = useState("");
  const [enseignantId, setEnseignantId] = useState("");
  const [classeId, setClasseId] = useState("");
  const [matiere, setMatiere] = useState("");

  const [confirmerRetraitId, setConfirmerRetraitId] = useState(null);
  const [erreur, setErreur] = useState("");
  const [succes, setSucces] = useState("");

  useEffect(() => {
    chargerClasses();
    chargerEleves();
    chargerEnseignants();
    chargerAffectationsEleves();
    chargerAffectationsEnseignants();
  }, []);

  const chargerClasses = async () => {
    try {
      const res = await fetch("http://127.0.0.1:5000/api/classes");
      setClasses(await res.json());
    } catch (err) { console.error(err); }
  };

  const chargerEleves = async () => {
    try {
      const res = await fetch("http://127.0.0.1:5000/api/eleves");
      setEleves(await res.json());
    } catch (err) { console.error(err); }
  };

  const chargerEnseignants = async () => {
    try {
      const res = await fetch("http://127.0.0.1:5000/api/enseignants");
      setEnseignants(await res.json());
    } catch (err) { console.error(err); }
  };

  const chargerAffectationsEleves = async () => {
    try {
      const res = await fetch("http://127.0.0.1:5000/api/affectations/eleve");
      setAffectationsEleves(await res.json());
    } catch (err) { console.error(err); }
  };

  const chargerAffectationsEnseignants = async () => {
    try {
      const res = await fetch("http://127.0.0.1:5000/api/affectations/enseignant");
      setAffectationsEnseignants(await res.json());
    } catch (err) { console.error(err); }
  };

  const handleAffecter = async () => {
    setErreur("");
    setSucces("");

    if (onglet === "eleve" && (!eleveId || !classeId)) {
      setErreur("Veuillez sélectionner un élève et une classe.");
      return;
    }
    if (onglet === "enseignant" && (!enseignantId || !classeId || !matiere.trim())) {
      setErreur("Veuillez sélectionner un enseignant, une classe et saisir une matière.");
      return;
    }

    try {
      const url = onglet === "eleve"
        ? "http://127.0.0.1:5000/api/affectations/eleve"
        : "http://127.0.0.1:5000/api/affectations/enseignant";

      const body = onglet === "eleve"
        ? { eleve_id: eleveId, classe_id: classeId }
        : { enseignant_id: parseInt(enseignantId), classe_id: parseInt(classeId), matiere: matiere.trim() };

      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await response.json();
      if (!response.ok) { setErreur(data.erreur || "Erreur lors de l'affectation."); return; }

      setSucces(onglet === "eleve" ? "Élève affecté avec succès !" : "Enseignant affecté avec succès !");
      setEleveId(""); setEnseignantId(""); setClasseId(""); setMatiere("");
      onglet === "eleve" ? chargerAffectationsEleves() : chargerAffectationsEnseignants();
    } catch (err) {
      setErreur("Impossible de contacter le serveur.");
    }
  };

  const handleRetirer = async (affectationId) => {
    setErreur("");
    setSucces("");
    try {
      const url = onglet === "eleve"
        ? `http://127.0.0.1:5000/api/affectations/eleve/${affectationId}`
        : `http://127.0.0.1:5000/api/affectations/enseignant/${affectationId}`;

      const response = await fetch(url, { method: "DELETE" });

      if (!response.ok) {
        const data = await response.json();
        setErreur(data.erreur || "Erreur lors du retrait.");
        return;
      }

      setSucces("Affectation retirée avec succès !");
      setConfirmerRetraitId(null);
      onglet === "eleve" ? chargerAffectationsEleves() : chargerAffectationsEnseignants();
    } catch (err) {
      setErreur("Impossible de contacter le serveur.");
    }
  };

  const affectations = onglet === "eleve" ? affectationsEleves : affectationsEnseignants;

  return (
    <div className="admin-card">
      <h2 className="admin-card-title">Gestion des affectations</h2>

      <div className="retirer-onglets">
        <button
          className={`retirer-onglet${onglet === "eleve" ? " actif" : ""}`}
          onClick={() => { setOnglet("eleve"); setErreur(""); setSucces(""); setConfirmerRetraitId(null); }}
        >
          Élève
        </button>
        <button
          className={`retirer-onglet${onglet === "enseignant" ? " actif" : ""}`}
          onClick={() => { setOnglet("enseignant"); setErreur(""); setSucces(""); setConfirmerRetraitId(null); }}
        >
          Enseignant
        </button>
      </div>

      {erreur && <div className="erreur-message">{erreur}</div>}
      {succes && <div className="succes-message">{succes}</div>}

      {/* Formulaire affecter */}
      <div className="affectation-section-titre">Affecter</div>

      {onglet === "eleve" && (
        <div className="form-group">
          <label>Élève</label>
          <select value={eleveId} onChange={(e) => setEleveId(e.target.value)}>
            <option value="">-- Sélectionner un élève --</option>
            {eleves.map((e) => (
              <option key={e.id} value={e.id}>{e.prenom} {e.nom}</option>
            ))}
          </select>
        </div>
      )}

      {onglet === "enseignant" && (
        <>
          <div className="form-group">
            <label>Enseignant</label>
            <select value={enseignantId} onChange={(e) => setEnseignantId(e.target.value)}>
              <option value="">-- Sélectionner un enseignant --</option>
              {enseignants.map((e) => (
                <option key={e.id} value={e.id}>{e.prenom} {e.nom}</option>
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
        </>
      )}

      <div className="form-group">
        <label>Classe</label>
        <select value={classeId} onChange={(e) => setClasseId(e.target.value)}>
          <option value="">-- Sélectionner une classe --</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>{c.nom} ({c.niveau})</option>
          ))}
        </select>
      </div>

      <button className="btn-creer" onClick={handleAffecter}>Affecter</button>

      {/* Liste affectations existantes */}
      <div className="affectation-section-titre" style={{ marginTop: "1.5rem" }}>
        Affectations existantes
      </div>

      <div className="retirer-liste">
        {affectations.length === 0 ? (
          <p className="retirer-vide">Aucune affectation.</p>
        ) : (
          affectations.map((a) => (
            <div key={a.id} className="ligne-utilisateur-col">
              <div className="ligne-utilisateur">
                <span>
                  <strong>{onglet === "eleve" ? a.eleve_nom : a.enseignant_nom}</strong>
                  {" → "}{a.classe_nom}
                  {onglet === "enseignant" && <em> ({a.matiere})</em>}
                </span>
                <button
                  className="btn-supprimer"
                  onClick={() => setConfirmerRetraitId(confirmerRetraitId === a.id ? null : a.id)}
                >
                  Retirer
                </button>
              </div>
              {confirmerRetraitId === a.id && (
                <div className="confirmation-suppression">
                  <span>Confirmer le retrait ?</span>
                  <button className="btn-confirmer" onClick={() => handleRetirer(a.id)}>Oui</button>
                  <button className="btn-annuler" onClick={() => setConfirmerRetraitId(null)}>Non</button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default GererAffectation;
