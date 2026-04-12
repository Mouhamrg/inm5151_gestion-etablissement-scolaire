import { useEffect, useState } from "react";

function ConsulterResultatsParent({ utilisateur }) {
  const [enfants, setEnfants] = useState([]);
  const [enfantSelectionne, setEnfantSelectionne] = useState(null);
  const [resultats, setResultats] = useState([]);
  const [nomEnfant, setNomEnfant] = useState("");

  const [chargementEnfants, setChargementEnfants] = useState(true);
  const [chargementResultats, setChargementResultats] = useState(false);
  const [erreurEnfants, setErreurEnfants] = useState("");
  const [erreurResultats, setErreurResultats] = useState("");

  /* ── Chargement de la liste des enfants ── */
  useEffect(() => {
    const chargerEnfants = async () => {
      setChargementEnfants(true);
      setErreurEnfants("");
      try {
        const res = await fetch(
          `http://127.0.0.1:5000/api/parents/${utilisateur.user_id}/eleves`
        );
        if (!res.ok) {
          setErreurEnfants("Impossible de charger la liste de vos enfants.");
          return;
        }
        const data = await res.json();
        setEnfants(data);
      } catch {
        setErreurEnfants("Impossible de contacter le serveur.");
      } finally {
        setChargementEnfants(false);
      }
    };
    chargerEnfants();
  }, [utilisateur.user_id]);

  /* ── Chargement des résultats d'un enfant sélectionné ── */
  const selectionnerEnfant = async (enfant) => {
    if (enfantSelectionne?.id === enfant.id) return;
    setEnfantSelectionne(enfant);
    setResultats([]);
    setNomEnfant("");
    setErreurResultats("");
    setChargementResultats(true);
    try {
      const res = await fetch(
        `http://127.0.0.1:5000/api/parents/${utilisateur.user_id}/enfants/${enfant.id}/resultats`
      );
      if (!res.ok) {
        setErreurResultats("Impossible de charger les résultats de cet enfant.");
        return;
      }
      const data = await res.json();
      setNomEnfant(data.enfant);
      setResultats(data.resultats);
    } catch {
      setErreurResultats("Impossible de contacter le serveur.");
    } finally {
      setChargementResultats(false);
    }
  };

  /* ── Helpers mention ── */
  const getMention = (note) => {
    if (note >= 90) return "Excellent";
    if (note >= 75) return "Bien";
    if (note >= 60) return "Passable";
    return "Échec";
  };

  const getMentionStyle = (note) => {
    if (note >= 90) return { color: "#166534" };
    if (note >= 75) return { color: "#1d4ed8" };
    if (note >= 60) return { color: "#92400e" };
    return { color: "#b91c1c" };
  };

  /* ── Initiales pour l'avatar ── */
  const initiales = (identifiant) =>
    identifiant ? identifiant.slice(0, 2).toUpperCase() : "?";

  /* ── Rendu ── */
  return (
    <div style={{ display: "flex", gap: "1.5rem", flexWrap: "wrap", alignItems: "flex-start" }}>

      {/* ── Colonne gauche : liste des enfants ── */}
      <div className="admin-card" style={{ minWidth: "220px", flex: "0 0 220px" }}>
        <h2 className="admin-card-title" style={{ marginBottom: "1rem" }}>
          Mes enfants
        </h2>

        {chargementEnfants && (
          <p style={{ color: "#6b7280", fontStyle: "italic", fontSize: "0.9rem" }}>
            Chargement…
          </p>
        )}

        {!chargementEnfants && erreurEnfants && (
          <div className="erreur-message">{erreurEnfants}</div>
        )}

        {!chargementEnfants && !erreurEnfants && enfants.length === 0 && (
          <p style={{ color: "#9ca3af", fontStyle: "italic", fontSize: "0.9rem" }}>
            Aucun enfant associé à votre compte.
          </p>
        )}

        {!chargementEnfants && enfants.length > 0 && (
          <ul style={{ padding: 0, listStyle: "none", margin: 0, display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            {enfants.map((enfant) => {
              const estSelectionne = enfantSelectionne?.id === enfant.id;
              return (
                <li key={enfant.id}>
                  <button
                    onClick={() => selectionnerEnfant(enfant)}
                    style={{
                      width: "100%",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.65rem",
                      padding: "0.6rem 0.75rem",
                      border: estSelectionne
                        ? "2px solid #2e6da4"
                        : "1.5px solid #e5e7eb",
                      borderRadius: "8px",
                      background: estSelectionne ? "#eff6ff" : "#fff",
                      cursor: "pointer",
                      transition: "all 0.15s",
                      textAlign: "left",
                    }}
                  >
                    {/* Avatar circulaire */}
                    <span
                      style={{
                        width: "34px",
                        height: "34px",
                        borderRadius: "50%",
                        background: estSelectionne ? "#2e6da4" : "#dbeafe",
                        color: estSelectionne ? "#fff" : "#1d4ed8",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: "700",
                        fontSize: "0.75rem",
                        flexShrink: 0,
                      }}
                    >
                      {initiales(enfant.identifiant)}
                    </span>
                    <span
                      style={{
                        fontSize: "0.88rem",
                        fontWeight: estSelectionne ? "700" : "500",
                        color: estSelectionne ? "#1d4ed8" : "#374151",
                        wordBreak: "break-all",
                      }}
                    >
                      {enfant.identifiant}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* ── Colonne droite : résultats ── */}
      <div className="admin-card" style={{ flex: "1 1 320px" }}>
        {/* État initial : aucun enfant sélectionné */}
        {!enfantSelectionne && !chargementEnfants && enfants.length > 0 && (
          <div style={{ textAlign: "center", padding: "2rem 1rem", color: "#9ca3af" }}>
            <div style={{ fontSize: "2.5rem", marginBottom: "0.5rem" }}>📋</div>
            <p style={{ margin: 0, fontStyle: "italic" }}>
              Sélectionnez un enfant pour afficher ses résultats.
            </p>
          </div>
        )}

        {/* Chargement des résultats */}
        {chargementResultats && (
          <p style={{ color: "#6b7280", fontStyle: "italic", fontSize: "0.9rem" }}>
            Chargement des résultats…
          </p>
        )}

        {/* Erreur résultats */}
        {!chargementResultats && erreurResultats && (
          <>
            <h2 className="admin-card-title">Résultats</h2>
            <div className="erreur-message">{erreurResultats}</div>
          </>
        )}

        {/* Résultats chargés */}
        {!chargementResultats && enfantSelectionne && !erreurResultats && (
          <>
            <h2 className="admin-card-title" style={{ marginBottom: "0.4rem" }}>
              Bulletin de {nomEnfant || enfantSelectionne.identifiant}
            </h2>

            {resultats.length === 0 ? (
              <p style={{ color: "#9ca3af", fontStyle: "italic", marginTop: "1rem" }}>
                Aucun résultat enregistré pour le moment.
              </p>
            ) : (
              <>
                {/* Résumé moyenne */}
                {(() => {
                  const moyenne =
                    resultats.reduce((s, r) => s + r.note_finale, 0) /
                    resultats.length;
                  return (
                    <div
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.5rem",
                        background: "#f0f9ff",
                        border: "1px solid #bae6fd",
                        borderRadius: "8px",
                        padding: "0.4rem 0.9rem",
                        marginBottom: "1.25rem",
                      }}
                    >
                      <span style={{ fontSize: "0.82rem", color: "#0369a1", fontWeight: "600" }}>
                        Moyenne générale :
                      </span>
                      <span
                        style={{
                          fontSize: "1rem",
                          fontWeight: "800",
                          ...getMentionStyle(moyenne),
                        }}
                      >
                        {moyenne.toFixed(1)} %
                      </span>
                    </div>
                  );
                })()}

                {/* Liste résultats */}
                <ul style={{ padding: 0, listStyle: "none", margin: 0 }}>
                  {resultats.map((res) => (
                    <li key={res.id_resultat} className="ligne-utilisateur">
                      {/* Infos classe */}
                      <div className="info-utilisateur">
                        <span className="email-utilisateur">{res.classe_nom}</span>
                        <span className="role-badge" style={{ fontSize: "0.75rem" }}>
                          {res.annee_scolaire}
                        </span>
                      </div>

                      {/* Note + mention */}
                      <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                        <span
                          style={{
                            fontSize: "1.1rem",
                            fontWeight: "700",
                            ...getMentionStyle(res.note_finale),
                          }}
                        >
                          {res.note_finale} %
                        </span>
                        <span
                          className="role-badge"
                          style={{
                            background: "#f3f4f6",
                            fontWeight: "700",
                            ...getMentionStyle(res.note_finale),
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
          </>
        )}

        {/* Pas d'enfants du tout */}
        {!chargementEnfants && enfants.length === 0 && !erreurEnfants && (
          <div style={{ textAlign: "center", padding: "2rem 1rem", color: "#9ca3af" }}>
            <div style={{ fontSize: "2.5rem", marginBottom: "0.5rem" }}>👨‍👩‍👧</div>
            <p style={{ margin: 0, fontStyle: "italic" }}>
              Aucun enfant n'est associé à votre compte.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default ConsulterResultatsParent;