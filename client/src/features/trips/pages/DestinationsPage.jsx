import { PageHeader, LoadingState, ErrorState, EmptyState } from "../../../components/common";
import { useLang } from "../../../hooks/useLang";
import { useAsync } from "../../../hooks/useAsync";
import { asList } from "../../../utils/format";
import { getDestinations } from "../tripsApi";
import DestinationCard from "../components/DestinationCard";

export default function DestinationsPage() {
  const { t } = useLang();
  const { data: raw, loading, error, reload } = useAsync(getDestinations, []);
  const data = raw ? asList(raw) : null;
  return (
    <>
      <PageHeader title={t("dest.page.title")} subtitle={t("dest.page.subtitle")} />
      <section className="section">
        <div className="container-site">
          {loading && <LoadingState />}
          {error && <ErrorState message={error} onRetry={reload} />}
          {data && data.length === 0 && <EmptyState />}
          {data && data.length > 0 && (
            <div className="row g-4">
              {data.map((d) => <div className="col-6 col-lg-3" key={d._id}><DestinationCard destination={d} /></div>)}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
