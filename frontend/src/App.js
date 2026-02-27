import { useState } from "react";
import LoginPage from "./LoginPage";
import ChangerMotDePasse from "./ChangerMotDePasse";
import Dashboard from "./Dashboard";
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
    <Dashboard
      utilisateur={utilisateur}
      onDeconnexion={() => { setPage("login"); setUtilisateur(null); }}
    />
  );
}

export default App;
