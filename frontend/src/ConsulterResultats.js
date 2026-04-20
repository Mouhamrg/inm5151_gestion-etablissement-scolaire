import { useEffect, useState } from "react";

function ConsulterResultats({ utilisateur }) {
  const [resultats, setResultats] = useState([]);
  const [infoEleve, setInfoEleve] = useState({});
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
        `http://127.0.0.1:5000/api/eleves/${utilisateur.user_id}/resultats`
      );

      if (!response.ok) {
        const errorData = await response.json();
        setErreur(errorData.erreur || "Impossible de charger vos résultats.");
        return;
      }

      const data = await response.json();
      
      setInfoEleve({
        nom: data.eleve_nom,
        prenom: data.eleve_prenom,
        code_permanent: data.code_permanent,
        moyenne_generale: data.moyenne_generale
      });
      setResultats(data.resultats || []);
    } catch (err) {
      setErreur("Impossible de contacter le serveur.");
    } finally {
      setChargement(false);
    }
  };

  const getMentionStyle = (note) => {
    if (note >= 90) return { color: "#166534", fontWeight: "700", backgroundColor: "#dcfce7", padding: "0.25rem 0.75rem", borderRadius: "20px" };
    if (note >= 75) return { color: "#1d4ed8", fontWeight: "700", backgroundColor: "#dbeafe", padding: "0.25rem 0.75rem", borderRadius: "20px" };
    if (note >= 60) return { color: "#92400e", fontWeight: "700", backgroundColor: "#ffedd5", padding: "0.25rem 0.75rem", borderRadius: "20px" };
    return { color: "#b91c1c", fontWeight: "700", backgroundColor: "#fee2e2", padding: "0.25rem 0.75rem", borderRadius: "20px" };
  };

  const getMention = (note) => {
    if (note >= 90) return "Excellent ✨";
    if (note >= 75) return "Bien 👍";
    if (note >= 60) return "Passable ⚠️";
    return "Échec ❌";
  };

  return (
    <div className="admin-card">
      <h2 className="admin-card-title">📊 Mes résultats scolaires</h2>

      {chargement && (
        <p style={{ color: "#6b7280", fontStyle: "italic" }}>
          ⏳ Chargement de vos résultats...
        </p>
      )}

      {!chargement && erreur && (
        <div className="erreur-message" style={{ color: "#dc2626", padding: "0.75rem", backgroundColor: "#fee2e2", borderRadius: "8px" }}>
          ❌ {erreur}
        </div>
      )}

      {!chargement && !erreur && resultats.length === 0 && (
        <p style={{ color: "#9ca3af", fontStyle: "italic", textAlign: "center", padding: "2rem" }}>
          📭 Aucun résultat enregistré pour le moment.
        </p>
      )}

      {!chargement && resultats.length > 0 && (
        <>
          {/* Informations de l'élève */}
          <div style={{ 
            background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)", 
            color: "white", 
            padding: "1rem", 
            borderRadius: "12px",
            marginBottom: "1.5rem"
          }}>
            <p style={{ margin: 0, fontSize: "0.8rem", opacity: 0.9 }}>
              {infoEleve.code_permanent}
            </p>
            <h3 style={{ margin: "0.5rem 0 0 0", fontSize: "1.2rem" }}>
              {infoEleve.prenom} {infoEleve.nom}
            </h3>
            {infoEleve.moyenne_generale && (
              <p style={{ margin: "0.5rem 0 0 0", fontSize: "1rem" }}>
                📈 Moyenne générale: <strong>{infoEleve.moyenne_generale}/100</strong>
              </p>
            )}
          </div>
          
          {/* Liste des résultats */}
          <ul style={{ padding: 0, listStyle: "none", marginTop: "1rem" }}>
            {resultats.map((res) => (
              <li key={res.id_resultat} style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "1rem",
                marginBottom: "0.75rem",
                backgroundColor: "white",
                borderRadius: "8px",
                border: "1px solid #e5e7eb"
              }}>
                <div>
                  <span style={{ fontWeight: "600" }}>
                    📚 {res.classe_nom}
                  </span>
                  <span style={{ 
                    fontSize: "0.8rem", 
                    marginLeft: "0.5rem",
                    color: "#6b7280"
                  }}>
                    📅 {res.annee_scolaire}
                  </span>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                  <span style={{ fontSize: "1.1rem", ...getMentionStyle(res.note_finale) }}>
                    {res.note_finale}/100
                  </span>
                  <span
                    style={{ 
                      ...getMentionStyle(res.note_finale), 
                      background: "#f3f4f6",
                      fontSize: "0.85rem"
                    }}
                  >
                    {getMention(res.note_finale)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export default ConsulterResultats;