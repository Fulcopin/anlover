import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import { cargarConfig } from "./config.js";
import "./styles.css";

cargarConfig().then(() => {
  createRoot(document.getElementById("root")).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
});
