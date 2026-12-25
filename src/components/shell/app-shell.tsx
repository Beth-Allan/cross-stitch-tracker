import type { ActiveProjectForPicker } from "@/types/session";
import { Sidebar } from "./sidebar";
import { TopBar } from "./top-bar";

interface AppShellProps {
  children: React.ReactNode;
  user: { name: string; email: string };
  activeProjects: ActiveProjectForPicker[];
  projectsUnavailable: boolean;
  imageUrls: Record<string, string>;
}

/**
 * The frame round every signed-in page: only `main` scrolls, never the page itself.
 *
 * `main` is `relative` for that reason. An absolutely positioned descendant with no positioned
 * ancestor (every `sr-only` label is one) is otherwise placed against the page, escapes `main`'s
 * clipping, and makes the whole page scroll past the frame into blank space.
 *
 * `--sidebar-width` tells a bar fixed to the window where the content column starts. It is unset
 * on a phone, which has no sidebar, and must match the widths in `Sidebar`. Such a bar stays below
 * `z-50`, the layer menus, dialogs and the phone navigation open on.
 */
export function AppShell({
  children,
  user,
  activeProjects,
  projectsUnavailable,
  imageUrls,
}: AppShellProps) {
  return (
    <div className="bg-background flex h-screen overflow-hidden">
      <a
        href="#main-content"
        className="focus:bg-primary focus:text-primary-foreground sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:shadow-lg"
      >
        Skip to content
      </a>
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden md:[--sidebar-width:15rem] md:peer-data-collapsed/sidebar:[--sidebar-width:4rem]">
        <TopBar
          user={user}
          activeProjects={activeProjects}
          projectsUnavailable={projectsUnavailable}
          imageUrls={imageUrls}
        />
        <main
          id="main-content"
          className="relative flex-1 overflow-y-auto p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
        >
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
