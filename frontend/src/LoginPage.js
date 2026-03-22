import { useState } from "react";
import logo from "./logoblanc.png";

function LoginPage({ onLoginSuccess }) {
  const [identifiant, setIdentifiant] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [erreur, setErreur] = useState("");
  const [erreurIdentifiant, setErreurIdentifiant] = useState("");
  const [erreurMotDePasse, setErreurMotDePasse] = useState("");
  const [chargement, setChargement] = useState(false);

  const validerIdentifiant = (val) => {
    const estEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
    const estCodePermanent = /^[A-Za-z]{4}\d{8}$/.test(val);
    return estEmail || estCodePermanent;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErreur("");
    setErreurIdentifiant("");
    setErreurMotDePasse("");

    if (!identifiant) {
      setErreurIdentifiant("Veuillez renseigner ce champ.");
      return;
    }

    if (!validerIdentifiant(identifiant)) {
      setErreurIdentifiant("Veuillez entrer une adresse courriel ou un code permanent valide (ex: ABCD12345678).");
      return;
    }

    if (!motDePasse) {
      setErreurMotDePasse("Veuillez renseigner ce champ.");
      return;
    }

    setChargement(true);

    try {
      const response = await fetch("http://127.0.0.1:5000/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifiant, mot_de_passe: motDePasse }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErreur(data.erreur || "Erreur de connexion");
        return;
      }

      onLoginSuccess(data);
    } catch (err) {
      setErreur("Impossible de contacter le serveur. Vérifiez que le backend est démarré.");
    } finally {
      setChargement(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <img src={logo} alt="AGES" className="login-logo" />
          <h1 className="login-title">AGES</h1>
          <p className="login-subtitle">Connectez-vous à votre espace</p>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label htmlFor="identifiant">Adresse courriel ou code permanent</label>
            <input
              id="identifiant"
              type="text"
              value={identifiant}
              onChange={(e) => { setIdentifiant(e.target.value); setErreurIdentifiant(""); }}
              placeholder="exemple@domaine.com ou ABCD12345678"
              autoFocus
            />
            {erreurIdentifiant && <span className="erreur-champ">{erreurIdentifiant}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="motDePasse">Mot de passe</label>
            <input
              id="motDePasse"
              type="password"
              value={motDePasse}
              onChange={(e) => { setMotDePasse(e.target.value); setErreurMotDePasse(""); }}
              placeholder="Entrez votre mot de passe"
            />
            {erreurMotDePasse && <span className="erreur-champ">{erreurMotDePasse}</span>}
          </div>

          {erreur && <div className="erreur-message">{erreur}</div>}

          <button type="submit" className="btn-connexion" disabled={chargement}>
            {chargement ? "Connexion en cours..." : "Se connecter"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default LoginPage;
