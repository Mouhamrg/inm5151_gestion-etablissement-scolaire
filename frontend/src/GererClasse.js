import { useEffect, useState } from "react";

function GererClasse({ rafraichir }) {
  const [classes, setClasses] = useState([]);
  const [enEdition, setEnEdition] = useState(null);
  const [nom, setNom] = useState("");
  const [niveau, setNiveau] = useState("");
  const [anneeScolaire, setAnneeScolaire] = useState("");
  const [confirmerSupprId, setConfirmerSupprId] = useState(null);
  const [erreur, setErreur] = useState("");
  const [succes, setSucces] = useState("");
  const [chargement, setChargement] = useState(false);

  useEffect(() => {
    chargerClasses();
  }, [rafraichir]);

  const chargerClasses = async () => {
    try {
      const res = await fetch("http://127.0.0.1:5000/api/classes");
      setClasses(await res.json());
    } catch (err) {
      console.error("Erreur chargement classes", err);
    }
  };

  const ouvrirEdition = (classe) => {
    setEnEdition(classe);
    setNom(classe.nom);
    setNiveau(classe.niveau);
    setAnneeScolaire(classe.annee_scolaire);
    setConfirmerSupprId(null);
    setErreur("");
    setSucces("");
  };

  const annulerEdition = () => {
    setEnEdition(null);
    setErreur("");
    setSucces("");
  };

  const handleModifier = async (e) => {
    e.preventDefault();
    setErreur("");
    setSucces("");

    if (!nom) { setErreur("Le nom ne peut pas être vide."); return; }
    if (!niveau) { setErreur("Le niveau ne peut pas être vide."); return; }
    if (!anneeScolaire) { setErreur("L'année scolaire ne peut pas être vide."); return; }

    setChargement(true);
    try {
      const response = await fetch(`http://127.0.0.1:5000/api/classes/${enEdition.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nom, niveau, annee_scolaire: anneeScolaire }),
      });

      const data = await response.json();
      if (!response.ok) { setErreur(data.erreur || "Erreur lors de la modification."); return; }

      setSucces("Classe modifiée avec succès !");
      setEnEdition(null);
      chargerClasses();
    } catch (err) {
      setErreur("Impossible de contacter le serveur.");
    } finally {
      setChargement(false);
    }
  };

  const handleSupprimer = async (classeId) => {
    setErreur("");
    setSucces("");
    try {
      const response = await fetch(`http://127.0.0.1:5000/api/classes/${classeId}`, {
        method: "DELETE",
      });

      const data = await response.json();
      if (!response.ok) { setErreur(data.erreur || "Erreur lors de la suppression."); return; }

      setSucces("Classe supprimée avec succès !");
      setConfirmerSupprId(null);
      chargerClasses();
    } catch (err) {
      setErreur("Impossible de contacter le serveur.");
    }
  };

  return (
    <div className="admin-card">
      <h2 className="admin-card-title">Gérer les classes</h2>

      {erreur && <div className="erreur-message">{erreur}</div>}
      {succes && <div className="succes-message">{succes}</div>}

      <ul>
        {classes.map((classe) => (
          <li key={classe.id} className="ligne-utilisateur-col">
            <div className="ligne-utilisateur">
              <div className="info-utilisateur">
                <span className="nom-utilisateur">{classe.nom}</span>
                <span className="role-badge">{classe.niveau}</span>
                <span className="role-badge">{classe.annee_scolaire}</span>
              </div>
              <div className="actions-utilisateur">
                <button
                  className="btn-modifier"
                  onClick={() => enEdition?.id === classe.id ? annulerEdition() : ouvrirEdition(classe)}
                >
                  {enEdition?.id === classe.id ? "Annuler" : "Modifier"}
                </button>
                <button
                  className="btn-supprimer"
                  onClick={() => setConfirmerSupprId(confirmerSupprId === classe.id ? null : classe.id)}
                >
                  Supprimer
                </button>
              </div>
            </div>

            {confirmerSupprId === classe.id && (
              <div className="confirmation-suppression">
                <span>Confirmer la suppression ?</span>
                <button className="btn-confirmer" onClick={() => handleSupprimer(classe.id)}>Oui</button>
                <button className="btn-annuler" onClick={() => setConfirmerSupprId(null)}>Non</button>
              </div>
            )}

            {enEdition?.id === classe.id && (
              <form onSubmit={handleModifier} className="admin-form modifier-form">
                <div className="form-group">
                  <label>Nom de la classe</label>
                  <input type="text" value={nom} onChange={(e) => setNom(e.target.value)} />
                </div>
                <div className="form-group">
                  <label>Niveau</label>
                  <input type="text" value={niveau} onChange={(e) => setNiveau(e.target.value)} />
                </div>
                <div className="form-group">
                  <label>Année scolaire</label>
                  <input type="text" value={anneeScolaire} onChange={(e) => setAnneeScolaire(e.target.value)} />
                </div>
                <div className="modifier-actions">
                  <button type="submit" className="btn-creer" disabled={chargement}>
                    {chargement ? "Modification..." : "Enregistrer"}
                  </button>
                  <button type="button" className="btn-annuler" onClick={annulerEdition}>
                    Annuler
                  </button>
                </div>
              </form>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default GererClasse;
