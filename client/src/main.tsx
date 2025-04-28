import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// Set the theme from local storage if available
const savedTheme = localStorage.getItem("theme");
if (savedTheme) {
  document.documentElement.classList.toggle("dark", savedTheme === "dark");
}

createRoot(document.getElementById("root")!).render(<App />);
