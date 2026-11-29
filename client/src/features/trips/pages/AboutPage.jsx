import { PageHeader } from "../../../components/common";
import { useLang } from "../../../hooks/useLang";
import { useAsync } from "../../../hooks/useAsync";
import { loadSettings } from "../homeData";
import AboutSection from "../components/AboutSection";

export default function AboutPage() {
  const { t } = useLang();
  const { data: settings } = useAsync(loadSettings, []);
  return (
    <>
      <PageHeader title={t("about.page.title")} subtitle={t("about.page.subtitle")} />
      <section className="section">
        <div className="container-site"><AboutSection stats={settings?.stats} /></div>
      </section>
    </>
  );
}
