import { useState } from "react";

function ChangerMotDePasse({ userId, onChangementReussi }) {
  const [nouveauMotDePasse, setNouveauMotDePasse] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [erreur, setErreur] = useState("");
  const [chargement, setChargement] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErreur("");

    if (nouveauMotDePasse.length < 6) {
      setErreur("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }

    if (nouveauMotDePasse !== confirmation) {
      setErreur("Les mots de passe ne correspondent pas.");
      return;
    }

    setChargement(true);

    try {
      const response = await fetch(
        `http://127.0.0.1:5000/api/users/${userId}/password`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nouveau_mot_de_passe: nouveauMotDePasse }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setErreur(data.erreur || "Erreur lors du changement de mot de passe");
        return;
      }

      onChangementReussi();
    } catch (err) {
      setErreur("Impossible de contacter le serveur.");
    } finally {
      setChargement(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <div style={{ fontSize: "3rem", marginBottom: "0.5rem" }}>🔑</div>
          <h1 className="login-title">Première connexion</h1>
          <p className="login-subtitle">Veuillez définir un nouveau mot de passe</p>
        </div>

        <div className="info-message">
          Pour des raisons de sécurité, vous devez changer votre mot de passe
          temporaire avant de continuer.
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label htmlFor="nouveauMdp">Nouveau mot de passe</label>
            <input
              id="nouveauMdp"
              type="password"
              value={nouveauMotDePasse}
              onChange={(e) => setNouveauMotDePasse(e.target.value)}
              placeholder="Au moins 6 caractères"
              required
              autoFocus
            />
          </div>

          <div className="form-group">
            <label htmlFor="confirmation">Confirmer le mot de passe</label>
            <input
              id="confirmation"
              type="password"
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
              placeholder="Répétez le mot de passe"
              required
            />
          </div>

          {erreur && <div className="erreur-message">{erreur}</div>}

          <button type="submit" className="btn-connexion" disabled={chargement}>
            {chargement ? "Enregistrement..." : "Confirmer le mot de passe"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default ChangerMotDePasse;
