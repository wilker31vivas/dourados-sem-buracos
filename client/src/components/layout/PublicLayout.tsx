import { Outlet } from "react-router-dom";
import { Footer } from "./Footer.tsx";
import { Header } from "./Header.tsx";

// Shared shell for every public screen. The flex column with min-h-dvh and
// the pages' `flex-1` main keep the footer at the bottom even when a page has
// little content, and never floating over it.
export function PublicLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <Outlet />
      <Footer />
    </div>
  );
}
