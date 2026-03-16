import { useEffect, useState} from "react";

function SupprimerClasse () {
  
  const [classes, setClasses] = useState([]);

  useEffect(() => {
    chargerClasses();
  }, []);

  const chargerClasses = async () => {
    try {
      const response = await fetch("http://127.0.0.1:5000/api/classes");
      const data = await response.json();
      setClasses(data);
    } catch (err) {
      console.error("Erreur du chargement classes", err);
    }
  };

  const supprimerClasse = async (classeId) => {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer cette classe ?"))
      return;

    try {

      const response = await fetch(
        `http://127.0.0.1:5000/api/classes/${classeId}`,
        { method: "DELETE" }
      );

      const data = await response.json();

      if (!response.ok) {
        alert(data.erreur || "Erreur lors de la suppression");
        return;
      }

      alert("Classe supprimée avec succès !");
      chargerClasses();
    } catch (err) {
      alert("Impossible de contacter le serveur");
    }
  };

  return (
    <div className="admin-card">

      <h2 className="admin-card-title">Supprimer une classe</h2>

      <ul>
        {classes.map((classe) => (

          <li key={classe.id} className="ligne-utilisateur">

            <div className="info-utilisateur">

              <span className="email-utilisateur">
                {classe.nom}
              </span>

              <span className="role-badge">
                {classe.niveau}
              </span>

              <span className="role-badge">
                {classe.annee_scolaire}
              </span>

            </div>

            <button
              className="btn-supprimer"
              onClick={() => supprimerClasse(classe.id)}
            >
              Supprimer
            </button>

          </li>

        ))}
      </ul>

    </div>
  );
}

export default SupprimerClasse;