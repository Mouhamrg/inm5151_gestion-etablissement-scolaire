import { useState } from "react";

function CreerClasse({ onClasseCree }) {
  const [nom, setNom] = useState("");
  const [niveau, setNiveau] = useState("");
  const [anneeScolaire, setAnneeScolaire] = useState("");
  const [erreurNom, setErreurNom] = useState("");
  const [erreurNiveau, setErreurNiveau] = useState("");
  const [erreurAnnee, setErreurAnnee] = useState("");
  const [erreur, setErreur] = useState("");
  const [succes, setSucces] = useState("");
  const [chargement, setChargement] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErreur("");
    setErreurNom("");
    setErreurNiveau("");
    setErreurAnnee("");
    setSucces("");

    let valide = true;
    if (!nom) { setErreurNom("Veuillez renseigner le nom de la classe."); valide = false; }
    if (!niveau) { setErreurNiveau("Veuillez renseigner le niveau."); valide = false; }
    if (!anneeScolaire) { setErreurAnnee("Veuillez renseigner l'année scolaire."); valide = false; }
    if (!valide) return;

    setChargement(true);
    try {
      const response = await fetch("http://127.0.0.1:5000/api/classes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nom, niveau, annee_scolaire: anneeScolaire }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErreur(data.erreur || "Erreur lors de la création de la classe.");
        return;
      }

      setSucces("Classe créée avec succès !");
      setNom("");
      setNiveau("");
      setAnneeScolaire("");
      if (onClasseCree) onClasseCree();
    } catch (err) {
      setErreur("Impossible de contacter le serveur. Vérifiez que le backend est démarré.");
    } finally {
      setChargement(false);
    }
  };

  return (
    <div className="admin-card">
      <h2 className="admin-card-title">Créer une classe</h2>

      <form onSubmit={handleSubmit} className="admin-form">
        <div className="form-group">
          <label htmlFor="nom-classe">Nom de la classe</label>
          <input
            id="nom-classe"
            type="text"
            value={nom}
            onChange={(e) => { setNom(e.target.value); setErreurNom(""); }}
            placeholder="ex: Classe A"
          />
          {erreurNom && <span className="erreur-champ">{erreurNom}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="niveau-classe">Niveau</label>
          <input
            id="niveau-classe"
            type="text"
            value={niveau}
            onChange={(e) => { setNiveau(e.target.value); setErreurNiveau(""); }}
            placeholder="ex: 6e année primaire"
          />
          {erreurNiveau && <span className="erreur-champ">{erreurNiveau}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="annee-classe">Année scolaire</label>
          <input
            id="annee-classe"
            type="text"
            value={anneeScolaire}
            onChange={(e) => { setAnneeScolaire(e.target.value); setErreurAnnee(""); }}
            placeholder="ex: 2025-2026"
          />
          {erreurAnnee && <span className="erreur-champ">{erreurAnnee}</span>}
        </div>

        {erreur && <div className="erreur-message">{erreur}</div>}
        {succes && <div className="succes-message">{succes}</div>}

        <button type="submit" className="btn-creer" disabled={chargement}>
          {chargement ? "Création en cours..." : "Créer la classe"}
        </button>
      </form>
    </div>
  );
}

export default CreerClasse;
