import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import ShowerDetailPage from "../src/pages/ShowerDetailPage";
import { LocationProvider } from "../src/context/LocationContext";
import { CITIES } from "../src/data/cities";
import { LOCATION_KEY } from "../src/lib/location";
import i18n from "../src/i18n";
import { resolveShower } from "../src/lib/showers";
import { nightRateSeries } from "../src/lib/astro";

vi.mock("../src/components/MeteorMap", () => ({ default: () => null }));

async function detail(locale: "zh" | "en", city: string, id = "geminids", year = "2026") {
  await i18n.changeLanguage(locale);
  const site = CITIES.find((item) => item.id === city)!;
  localStorage.setItem(LOCATION_KEY, JSON.stringify({ ...site, name: site.names }));
  const page = render(
    <MemoryRouter initialEntries={[`/${locale}/showers/${id}?year=${year}`]}>
      <LocationProvider>
        <Routes><Route path="/:locale/showers/:id" element={<ShowerDetailPage />} /></Routes>
      </LocationProvider>
    </MemoryRouter>
  );
  await screen.findByRole("heading", { level: 1 });
  return { site, ...page };
}

afterEach(() => localStorage.removeItem(LOCATION_KEY));

describe("2026 Geminids in Beijing", () => {
  it.each(["zh", "en"] as const)("displays the local editorial choice, not the first tied night (%s)", async locale => {
    const { container, site } = await detail(locale, "beijing");
    const guide = screen.getByRole("region", { name: /首选 12 月 14 日晚至 15 日天亮前|evening of 14 December to dawn on 15 December/ });
    expect(guide).toHaveTextContent(/22:00 左右|around 22:00/);
    expect(guide).toHaveTextContent(/13 日晚至 14 日凌晨|13–14 December/);
    expect(guide).toHaveTextContent(/云量|cloud cover/);
    expect(container.querySelector(".info-grid")).toHaveTextContent("14:00");
    expect(container.querySelector(".info-grid")).toHaveTextContent("22:00");
    expect(container.querySelector(".row-best")).toBeNull();
    expect(within(guide).getAllByRole("link").map(link => new URL(link.getAttribute("href")!).hostname))
      .toEqual(["www.imo.net", "www.bjp.org.cn"]);
    const model = guide.querySelector("details")!;
    expect(model.open).toBe(false);
    fireEvent.click(model.querySelector("summary")!);
    expect(model.open).toBe(true);
    expect(guide).not.toHaveTextContent(/最佳|best time|best night/i);
    const rows = Array.from(guide.querySelectorAll("tbody tr"));
    expect(rows.map(row => row.firstElementChild?.textContent)).toEqual(["13","14","15","16"].map(d => "2026-12-" + d));
    expect(rows.map(row => row.lastElementChild?.textContent)).toEqual(Array(4).fill("6.7"));
    const chart = within(guide).getByRole("img", { name: /逐时几何估算|Hourly geometric estimates/ });
    const samples = nightRateSeries(resolveShower("geminids", "2026")!, site.lat, site.lng, new Date(2026,11,14), site.bortleClass);
    expect([...chart.querySelectorAll("title")].map(el => el.textContent?.slice(0,5))).toEqual(
      samples.map(point => new Intl.DateTimeFormat("en-GB", { timeZone:"Asia/Shanghai", hour:"2-digit",minute:"2-digit",hourCycle:"h23" }).format(point.time))
    );
  });

  it.each([["guangzhou", "geminids", "2026"], ["beijing", "geminids", "2027"], ["beijing","perseids","2026"]])(
    "preserves the existing %s %s %s window and plot", async (city,id,year) => {
      const { container } = await detail("en", city, id, year);
      expect(container.querySelector(".bj-gem")).toBeNull();
      expect(screen.getByRole("heading", { name: /Best local observing window/ })).toBeInTheDocument();
      expect(container.querySelectorAll(".row-best")).toHaveLength(1);
      expect(screen.getByRole("img", { name: "Hourly expected rates on the best night" })).toBeInTheDocument();
    }
  );
});
