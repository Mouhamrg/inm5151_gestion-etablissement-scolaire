import { useEffect, useState } from "react";

function ConsulterResultats({ utilisateur }) {
  const [resultats, setResultats] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    chargerResultats();
  }, []);

  const chargerResultats = async () => {
    setChargement(true);
    setErreur("");
    try {
      const response = await fetch(
        `http://127.0.0.1:5000/api/resultats/eleve/${utilisateur.user_id}`
      );

      if (!response.ok) {
        setErreur("Impossible de charger vos résultats.");
        return;
      }

      const data = await response.json();
      setResultats(data);
    } catch (err) {
      setErreur("Impossible de contacter le serveur.");
    } finally {
      setChargement(false);
    }
  };

  const getMentionStyle = (note) => {
    if (note >= 90) return { color: "#166534", fontWeight: "700" };
    if (note >= 75) return { color: "#1d4ed8", fontWeight: "700" };
    if (note >= 60) return { color: "#92400e", fontWeight: "700" };
    return { color: "#b91c1c", fontWeight: "700" };
  };

  const getMention = (note) => {
    if (note >= 90) return "Excellent";
    if (note >= 75) return "Bien";
    if (note >= 60) return "Passable";
    return "Échec";
  };

  return (
    <div className="admin-card">
      <h2 className="admin-card-title">Mes résultats scolaires</h2>

      {chargement && (
        <p style={{ color: "#6b7280", fontStyle: "italic" }}>
          Chargement de vos résultats...
        </p>
      )}

      {!chargement && erreur && (
        <div className="erreur-message">{erreur}</div>
      )}

      {!chargement && !erreur && resultats.length === 0 && (
        <p style={{ color: "#9ca3af", fontStyle: "italic" }}>
          Aucun résultat enregistré pour le moment.
        </p>
      )}

      {!chargement && resultats.length > 0 && (
        <ul style={{ padding: 0, listStyle: "none", marginTop: "1rem" }}>
          {resultats.map((res) => (
            <li key={res.id} className="ligne-utilisateur">
              <div className="info-utilisateur">
                <span className="email-utilisateur">
                  {res.nom_classe}
                </span>
                <span className="role-badge">
                  {res.matiere}
                </span>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                <span style={{ fontSize: "1.1rem", ...getMentionStyle(res.note_finale) }}>
                  {res.note_finale} %
                </span>
                <span
                  className="role-badge"
                  style={{ ...getMentionStyle(res.note_finale), background: "#f3f4f6" }}
                >
                  {getMention(res.note_finale)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default ConsulterResultats;