import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "../../../components/common";
import { getFaqs } from "../contentApi.js";
import FaqAccordion from "../components/FaqAccordion.jsx";
import "../content.css";

// Route: /faq (owner: Person 2). The owner edits these questions in the admin panel.
export default function FaqPage() {
  const [faqs, setFaqs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      setFaqs(await getFaqs());
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? faqs.filter((f) => f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q)) : faqs;
  }, [faqs, search]);

  return (
    <>
      <PageHeader title="Frequently asked questions" subtitle="Quick answers about planning, booking and prices." />
      <section className="container py-5 faq-page">
        {isLoading ? <LoadingState message="Loading questions..." />
          : error ? <ErrorState message={error} onRetry={load} />
          : faqs.length === 0 ? <EmptyState message="No questions yet. Check back soon." />
          : (
            <>
              <label htmlFor="faq-search" className="visually-hidden">Search the questions</label>
              <input id="faq-search" type="search" className="form-control mb-4" placeholder="Search the questions..."
                value={search} onChange={(e) => setSearch(e.target.value)} />
              {shown.length === 0 ? <EmptyState message="No question matches your search." /> : <FaqAccordion items={shown} />}
            </>
          )}
        <p className="text-center mt-5 mb-0">
          Still have a question? <Link to="/contact">Send us a message</Link>.
        </p>
      </section>
    </>
  );
}
