import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

// A deliberately tiny router: the app has a handful of screens and no nested layouts.
export type Route =
  | { name: "campaigns" }
  | { name: "campaign"; campaignId: string }
  | { name: "invite"; token: string }
  | { name: "not-found" };

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

export function parseRoute(pathname: string): Route {
  if (pathname === "/" || pathname === "") return { name: "campaigns" };
  const campaign = new RegExp(`^/campanhas/(${UUID})/?$`, "i").exec(pathname);
  if (campaign) return { name: "campaign", campaignId: campaign[1].toLowerCase() };
  const invite = /^\/convite\/([0-9a-f]{64})\/?$/i.exec(pathname);
  if (invite) return { name: "invite", token: invite[1].toLowerCase() };
  return { name: "not-found" };
}

interface RouterValue {
  route: Route;
  path: string;
  navigate: (path: string) => void;
}

const RouterContext = createContext<RouterValue | null>(null);

export function RouterProvider({ children }: { children: ReactNode }) {
  const [path, setPath] = useState(() => window.location.pathname);

  useEffect(() => {
    const onPop = () => setPath(window.location.pathname);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const navigate = useCallback((next: string) => {
    if (next !== window.location.pathname) window.history.pushState(null, "", next);
    setPath(next);
    window.scrollTo(0, 0);
  }, []);

  const value = useMemo(() => ({ route: parseRoute(path), path, navigate }), [path, navigate]);
  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

export function useRouter(): RouterValue {
  const value = useContext(RouterContext);
  if (!value) throw new Error("useRouter must be used inside RouterProvider");
  return value;
}

export function Link({ to, children, className }: { to: string; children: ReactNode; className?: string }) {
  const { navigate } = useRouter();
  return (
    <a
      href={to}
      className={className}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
        event.preventDefault();
        navigate(to);
      }}
    >
      {children}
    </a>
  );
}
