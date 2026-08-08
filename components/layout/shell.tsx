import { MobileNav } from "./mobile-nav";
import { Sidebar } from "./sidebar";

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <Sidebar />
      <div className="md:pl-[var(--sidebar)]">
        <MobileNav />
        <main className="page-enter mx-auto max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
          {children}
        </main>
      </div>
    </div>
  );
}
