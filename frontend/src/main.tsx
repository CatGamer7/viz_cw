import { createRoot } from "react-dom/client";
import "bootstrap/dist/css/bootstrap.min.css";
import "./styles.css";
import App from "./App";

// No StrictMode: its double-mount remounts Plotly charts (visible re-animation).
createRoot(document.getElementById("root")!).render(<App />);