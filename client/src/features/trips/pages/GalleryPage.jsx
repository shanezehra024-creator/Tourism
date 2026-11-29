import { PageHeader, LoadingState, ErrorState, EmptyState } from "../../../components/common";
import { useLang } from "../../../hooks/useLang";
import { useAsync } from "../../../hooks/useAsync";
import { getGallery } from "../tripsApi";
import GalleryGrid from "../components/GalleryGrid";

export default function GalleryPage() {
  const { t } = useLang();
  const { data, loading, error, reload } = useAsync(getGallery, []);
  return (
    <>
      <PageHeader title={t("gallery.page.title")} subtitle={t("gallery.page.subtitle")} />
      <section className="section">
        <div className="container-site">
          {loading && <LoadingState />}
          {error && <ErrorState message={error} onRetry={reload} />}
          {data && data.length === 0 && <EmptyState message={t("gallery.empty")} />}
          {data && data.length > 0 && <GalleryGrid images={data} />}
        </div>
      </section>
    </>
  );
}
