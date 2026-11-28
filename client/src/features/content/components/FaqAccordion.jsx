import { useId, useState } from "react";
import "../content.css";

// Question list that opens and closes. Reusable: <FaqAccordion items={faqs} />
// items: [{ _id, question, answer }]
export default function FaqAccordion({ items }) {
  const uid = useId();
  const [openId, setOpenId] = useState(null);

  return (
    <div className="faq-accordion">
      {items.map((item) => {
        const isOpen = openId === item._id;
        const panelId = `${uid}-${item._id}`;
        return (
          <div key={item._id} className={`faq-item${isOpen ? " is-open" : ""}`}>
            <h3 className="faq-question">
              <button type="button" className="faq-toggle" aria-expanded={isOpen} aria-controls={panelId}
                onClick={() => setOpenId(isOpen ? null : item._id)}>
                <span>{item.question}</span>
                <span className="faq-icon" aria-hidden="true">{isOpen ? "−" : "+"}</span>
              </button>
            </h3>
            <div id={panelId} role="region" hidden={!isOpen} className="faq-answer">{item.answer}</div>
          </div>
        );
      })}
    </div>
  );
}
