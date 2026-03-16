import { useEffect, useState } from "react";

function ModifierClasse({ rafraichir }) {
  const [classes, setClasses] = useState([]);
  const [enEdition, setEnEdition] = useState(null);
  const [nom, setNom] = useState("");
  const [niveau, setNiveau] = useState("");
  const [anneeScolaire, setAnneeScolaire] = useState("");
  const [erreur, setErreur] = useState("");
  const [succes, setSucces] = useState("");
  const [chargement, setChargement] = useState(false);

  useEffect(() => {
    chargerClasses();
  }, [rafraichir]);

  const chargerClasses = async () => {
    try {
      const response = await fetch("http://127.0.0.1:5000/api/classes");
      const data = await response.json();
      setClasses(data);
    } catch (err) {
      console.error("Erreur chargement classes", err);
    }
  };

  const ouvrirEdition = (classe) => {
    setEnEdition(classe);
    setNom(classe.nom);
    setNiveau(classe.niveau);
    setAnneeScolaire(classe.annee_scolaire);
    setErreur("");
    setSucces("");
  };

  const annuler = () => {
    setEnEdition(null);
    setErreur("");
    setSucces("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErreur("");
    setSucces("");

    if (!nom) { setErreur("Le nom ne peut pas être vide."); return; }
    if (!niveau) { setErreur("Le niveau ne peut pas être vide."); return; }
    if (!anneeScolaire) { setErreur("L'année scolaire ne peut pas être vide."); return; }

    setChargement(true);
    try {
      const response = await fetch(
        `http://127.0.0.1:5000/api/classes/${enEdition.id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nom, niveau, annee_scolaire: anneeScolaire }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setErreur(data.erreur || "Erreur lors de la modification.");
        return;
      }

      setSucces("Classe modifiée avec succès !");
      setEnEdition(null);
      chargerClasses();
    } catch (err) {
      setErreur("Impossible de contacter le serveur.");
    } finally {
      setChargement(false);
    }
  };

  return (
    <div className="admin-card">
      <h2 className="admin-card-title">Modifier une classe</h2>

      {succes && <div className="succes-message">{succes}</div>}

      <ul>
        {classes.map((classe) => (
          <li key={classe.id} className="ligne-utilisateur">
            <div className="info-utilisateur">
              <span className="email-utilisateur">{classe.nom}</span>
              <span className="role-badge">{classe.niveau}</span>
              <span className="role-badge">{classe.annee_scolaire}</span>
            </div>
            <button
              className="btn-modifier"
              onClick={() => ouvrirEdition(classe)}
            >
              Modifier
            </button>
          </li>
        ))}
      </ul>

      {enEdition && (
        <form onSubmit={handleSubmit} className="admin-form modifier-form">
          <h3 className="modifier-titre">
            Modifier : <span>{enEdition.nom}</span>
          </h3>

          <div className="form-group">
            <label htmlFor="mod-nom">Nom de la classe</label>
            <input
              id="mod-nom"
              type="text"
              value={nom}
              onChange={(e) => setNom(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="mod-niveau">Niveau</label>
            <input
              id="mod-niveau"
              type="text"
              value={niveau}
              onChange={(e) => setNiveau(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="mod-annee">Année scolaire</label>
            <input
              id="mod-annee"
              type="text"
              value={anneeScolaire}
              onChange={(e) => setAnneeScolaire(e.target.value)}
            />
          </div>

          {erreur && <div className="erreur-message">{erreur}</div>}

          <div className="modifier-actions">
            <button type="submit" className="btn-creer" disabled={chargement}>
              {chargement ? "Modification..." : "Enregistrer"}
            </button>
            <button
              type="button"
              className="btn-annuler"
              onClick={annuler}
              disabled={chargement}
            >
              Annuler
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default ModifierClasse;
