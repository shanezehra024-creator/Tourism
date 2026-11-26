import { Link } from "react-router-dom";
import { PageHeader } from "../../../components/common";
import { useLang } from "../../../hooks/useLang";

export default function NotFoundPage() {
  const { t } = useLang();
  return (
    <>
      <PageHeader title={t("notFound.title")} subtitle={t("notFound.text")} />
      <section className="section">
        <div className="container-site">
          <Link className="btn btn-primary" to="/">{t("notFound.home")}</Link>
        </div>
      </section>
    </>
  );
}
