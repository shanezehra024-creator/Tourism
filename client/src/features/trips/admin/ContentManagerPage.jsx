import { useState } from "react";
import DestinationsAdmin from "./DestinationsAdmin.jsx";
import GalleryAdmin from "./GalleryAdmin.jsx";
import "./tripsAdmin.css";

// "Destinations & gallery" screen: two tabs, one page.
export default function ContentManagerPage() {
  const [tab, setTab] = useState("destinations");
  return (
    <div>
      <h1 className="admin-page-title">Destinations &amp; gallery</h1>
      <div className="tadmin-tabs" role="tablist">
        {[["destinations", "Destinations"], ["gallery", "Gallery"]].map(([value, label]) => (
          <button key={value} type="button" role="tab" aria-selected={tab === value} className={`btn btn-sm ${tab === value ? "btn-primary" : "btn-outline-secondary"}`} onClick={() => setTab(value)}>{label}</button>
        ))}
      </div>
      {tab === "destinations" ? <DestinationsAdmin /> : <GalleryAdmin />}
    </div>
  );
}
