import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Link, MemoryRouter, Route, Routes, useNavigate } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RouteTop } from "../src/App";
import Layout from "../src/components/Layout";
import { safeToRefresh, watchRelease } from "../src/lib/release";
import { loadFavorites, saveFavorites } from "../src/lib/favorites";
import { isLoggedIn } from "../src/auth";
import "../src/i18n";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function HistoryLinks() {
  const navigate = useNavigate();
  return <>
    <Link to="/zh#sky">Anchor</Link>
    <button onClick={() => navigate(-1)}>Back</button>
  </>;
}

describe("returning to the sky", () => {
  it("brings the cover back for same-page Home (desktop and mobile) and the brand", async () => {
    const scroll = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    render(<MemoryRouter initialEntries={["/zh"]}>
      <RouteTop />
      <Routes><Route path="/:locale" element={<Layout />}>
        <Route index element={<HistoryLinks />} />
      </Route></Routes>
    </MemoryRouter>);
    expect(scroll).not.toHaveBeenCalled();
    const home = screen.getAllByRole("link", { name: /首页|Home/ });
    expect(home).toHaveLength(2);
    for (const link of [...home, screen.getByRole("link", { name: /NOCTURNE/ })]) {
      scroll.mockClear();
      fireEvent.click(link);
      await waitFor(() => expect(scroll).toHaveBeenCalledWith({ top: 0, left: 0, behavior: "instant" }));
    }
    scroll.mockClear();
    fireEvent.click(screen.getByRole("link", { name: "Anchor" }));
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(scroll).not.toHaveBeenCalled();
  });

  it("rechecks an installed app on resume without losing session or legacy favorites", async () => {
    const session = JSON.stringify({ token: "test", expiresAt: Date.now() + 100000 });
    localStorage.setItem("mss.session", session);
    saveFavorites({ showers: ["geminids"], sites: ["example"] });
    const update = vi.fn().mockResolvedValue({});
    const stop = watchRelease({ active: {}, update } as unknown as ServiceWorkerRegistration);
    try {
      const clock = vi.spyOn(Date, "now").mockReturnValue(10000);
      window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
      await Promise.resolve();
      document.dispatchEvent(new Event("visibilitychange"));
      expect(update).toHaveBeenCalledTimes(1);
      clock.mockReturnValue(71000);
      window.dispatchEvent(new Event("online"));
      expect(update).toHaveBeenCalledTimes(2);
      clock.mockRestore();
      expect(isLoggedIn()).toBe(true);
      expect(localStorage.getItem("mss.session")).toBe(session);
      expect(loadFavorites()).toEqual({ showers: ["geminids"], sites: ["example"] });
    } finally {
      stop();
      localStorage.removeItem("mss.session");
      localStorage.removeItem("mss.favorites");
    }
  });

  it("does not interrupt sign-in, draft logs, or an active sky session", () => {
    for (const ui of [<dialog open />, <form className="log-form"/>,
      <div className="atlas-hero immersive"/>, <div className="atlas cinema"/>]) {
      const view = render(ui);
      expect(safeToRefresh()).toBe(false);
      view.unmount();
    }
    expect(safeToRefresh()).toBe(true);
  });

  it("keeps offline content when the network fails and retries once online", async () => {
    const update = vi.fn().mockRejectedValueOnce(new Error("unreachable")).mockResolvedValue({});
    const stop = watchRelease({ active: {}, update } as unknown as ServiceWorkerRegistration);
    const online = vi.spyOn(window.navigator, "onLine", "get").mockReturnValue(false);
    try {
      document.dispatchEvent(new Event("visibilitychange"));
      expect(update).not.toHaveBeenCalled();
      online.mockReturnValue(true);
      window.dispatchEvent(new Event("online"));
      await Promise.resolve();
      window.dispatchEvent(new Event("online"));
      expect(update).toHaveBeenCalledTimes(2);
    } finally {
      stop();
    }
  });
});
