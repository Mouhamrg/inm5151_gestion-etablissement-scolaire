import { useState } from "react";
import LoginPage from "./LoginPage";
import ChangerMotDePasse from "./ChangerMotDePasse";
import "./App.css";

function App() {
  const [page, setPage] = useState("login");
  const [utilisateur, setUtilisateur] = useState(null);

  const handleLoginSuccess = (data) => {
    setUtilisateur(data);
    if (data.premiere_connexion) {
      setPage("changer_mdp");
    } else {
      setPage("dashboard");
    }
  };

  const handleChangementReussi = () => {
    setPage("dashboard");
  };

  if (page === "login") {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  if (page === "changer_mdp") {
    return (
      <ChangerMotDePasse
        userId={utilisateur.user_id}
        onChangementReussi={handleChangementReussi}
      />
    );
  }

  return (
    <div style={{ padding: "2rem", textAlign: "center" }}>
      <h2>Connexion réussie ✅</h2>
      <p>Rôle : <strong>{utilisateur.role}</strong></p>
      <button onClick={() => { setPage("login"); setUtilisateur(null); }}>
        Se déconnecter
      </button>
    </div>
  );
}

export default App;
