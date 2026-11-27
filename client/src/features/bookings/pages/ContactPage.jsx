import { useEffect, useState } from "react";
import { PageHeader } from "../../../components/common";
import { getSettings } from "../../content/contentApi.js";
import TripRequestForm from "../components/TripRequestForm.jsx";
import "../bookings.css";

// Route: /contact (owner: Person 2)
export default function ContactPage() {
  const [settings, setSettings] = useState({});

  useEffect(() => {
    getSettings().then(setSettings).catch(() => setSettings({})); // the form still works if settings fail to load
  }, []);

  return (
    <>
      <PageHeader title="Contact us" subtitle="Questions, a custom trip or a quote? Send us a message." />
      <section className="container py-5">
        <div className="row g-5">
          <div className="col-12 col-lg-7">
            <div className="booking-form-card">
              <TripRequestForm />
            </div>
          </div>
          <div className="col-12 col-lg-5">
            <ul className="contact-info-list">
              {settings.phone && (
                <li><span className="contact-info-label">Phone</span><a href={`tel:${settings.phone.replace(/\s/g, "")}`}>{settings.phone}</a></li>
              )}
              {settings.whatsapp && (
                <li><span className="contact-info-label">WhatsApp</span>
                  <a href={`https://wa.me/${settings.whatsapp}`} target="_blank" rel="noopener noreferrer">Chat with us</a></li>
              )}
              {settings.email && (
                <li><span className="contact-info-label">Email</span><a href={`mailto:${settings.email}`}>{settings.email}</a></li>
              )}
              {settings.address && (
                <li><span className="contact-info-label">Office</span>{settings.address}</li>
              )}
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
