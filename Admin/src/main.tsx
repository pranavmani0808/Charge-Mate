import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { StationStatusProvider } from "./lib/StationStatusProvider";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <StationStatusProvider>
      <App />
    </StationStatusProvider>
  </React.StrictMode>
);
