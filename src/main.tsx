import { setPresentation } from "../packages/lunch-core/src/clock";
import React from "react";
import ReactDOM from "react-dom/client";
const App = React.lazy(() => import("./App"));
const GuestPage = React.lazy(() => import("./GuestPage").then(module => ({ default: module.GuestPage })));
import "./styles.css";

setPresentation(new URLSearchParams(location.search).get("demo") === "1");
const guest = new URLSearchParams(location.search).get("guest");
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <React.Suspense fallback={<p role="status">Opening LunchLink…</p>}>
      {guest ? <GuestPage token={guest}/> : <App />}
    </React.Suspense>
  </React.StrictMode>,
);
