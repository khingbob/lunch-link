import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { LunchLink } from "./ui/LunchLink";
import "./ui/interface.css";

const root = document.getElementById("root");
if (!root) throw new Error("Missing LunchLink mount point");
createRoot(root).render(<StrictMode><LunchLink /></StrictMode>);
