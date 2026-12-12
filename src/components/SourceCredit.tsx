import { useTranslation } from "react-i18next";

export default function SourceCredit({ year, page, compact = false }: { year: string; page?: number; compact?: boolean }) {
  const { t } = useTranslation();
  const url = `https://www.imo.net/files/data/calendar/cal${year}.pdf${page ? "#page=" + page : ""}`;
  return (
    <span className="source-credit">
      <a href="https://www.imo.net/" target="_blank" rel="noreferrer">
        IMO
      </a>
      {" · "}
      <a href={url} target="_blank" rel="noreferrer">
        {year} {t("atlas.source")}
      </a>
      {!compact && ` · ${t("atlas.estimate")}`}
    </span>
  );
}
