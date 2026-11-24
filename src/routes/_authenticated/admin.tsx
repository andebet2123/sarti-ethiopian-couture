import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, Images, LayoutGrid, LogOut, Mail, NotebookPen, Settings } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AppointmentsPanel } from "@/components/admin/AppointmentsPanel";
import { InquiriesPanel } from "@/components/admin/InquiriesPanel";
import { DesignsPanel } from "@/components/admin/DesignsPanel";
import { GalleryPanel } from "@/components/admin/GalleryPanel";
import { ContentPanel } from "@/components/admin/ContentPanel";
import { SettingsPanel } from "@/components/admin/SettingsPanel";

const TABS = ["appointments", "inquiries", "designs", "gallery", "content", "settings"] as const;
type Tab = (typeof TABS)[number];

export const Route = createFileRoute("/_authenticated/admin")({
  validateSearch: (s: Record<string, unknown>): { tab?: Tab } => (TABS as readonly unknown[]).includes(s["tab"]) ? { tab: s["tab"] as Tab } : {},
  head: () => ({
    meta: [
      { title: "Atelier dashboard — Sarti's Fashion" },
      { name: "description", content: "Manage appointments, inquiries, designs, the portfolio and site details." },
      { property: "og:title", content: "Atelier dashboard — Sarti's Fashion" },
      { property: "og:description", content: "Staff dashboard for Sarti's Fashion." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const { user } = Route.useRouteContext();
  const { tab = "appointments" } = Route.useSearch();
  const navigate = useNavigate({ from: "/admin" });
  const qc = useQueryClient();
  const role = useQuery({
    queryKey: ["admin", "is-admin", user.id],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
      if (error) throw error;
      return data === true;
    },
  });

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  }

  const header = (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="eyebrow">Atelier admin</p>
        <h1 className="display-lg mt-3">Dashboard</h1>
        <p className="mt-2 text-sm text-muted-foreground">Signed in as {user.email}</p>
      </div>
      <Button variant="outline" onClick={signOut}>
        <LogOut className="size-4" /> Sign out
      </Button>
    </div>
  );

  if (role.isPending) {
    return (
      <div className="mx-auto max-w-7xl px-6 py-12 md:px-8">
        {header}
        <div className="mt-10 h-64 skeleton-silk" />
      </div>
    );
  }
  if (role.isError || !role.data) {
    return (
      <div className="mx-auto max-w-7xl px-6 py-12 md:px-8">
        {header}
        <div className="mt-10 max-w-xl border border-border bg-card p-8">
          <h2 className="font-display text-2xl">This account isn't an atelier admin</h2>
          <p className="mt-3 text-muted-foreground">Only the atelier team can open the dashboard. Ask the owner to give your account admin access, or sign in with the admin account.</p>
          <Link to="/" className="mt-6 inline-block text-sm underline decoration-gold underline-offset-4">
            Back to the website
          </Link>
        </div>
      </div>
    );
  }

  const items: { id: Tab; label: string; Icon: typeof Mail }[] = [
    { id: "appointments", label: "Appointments", Icon: CalendarDays },
    { id: "inquiries", label: "Messages", Icon: Mail },
    { id: "designs", label: "Designs", Icon: LayoutGrid },
    { id: "gallery", label: "Portfolio", Icon: Images },
    { id: "content", label: "Services & reviews", Icon: NotebookPen },
    { id: "settings", label: "Site details", Icon: Settings },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:px-8 md:py-12">
      {header}
      <Tabs value={tab} onValueChange={(v) => void navigate({ search: { tab: v as Tab }, replace: true })} className="mt-10">
        <TabsList className="no-scrollbar flex h-auto w-full justify-start gap-1 overflow-x-auto rounded-none border-b border-border bg-transparent p-0">
          {items.map(({ id, label, Icon }) => (
            <TabsTrigger
              key={id}
              value={id}
              className="shrink-0 gap-2 rounded-none border-b-2 border-transparent px-4 py-3 text-sm data-[state=active]:border-gold data-[state=active]:bg-transparent data-[state=active]:shadow-none"
            >
              <Icon className="size-4" /> {label}
            </TabsTrigger>
          ))}
        </TabsList>
        <div className="pt-8">
          <TabsContent value="appointments">
            <AppointmentsPanel />
          </TabsContent>
          <TabsContent value="inquiries">
            <InquiriesPanel />
          </TabsContent>
          <TabsContent value="designs">
            <DesignsPanel />
          </TabsContent>
          <TabsContent value="gallery">
            <GalleryPanel />
          </TabsContent>
          <TabsContent value="content">
            <ContentPanel />
          </TabsContent>
          <TabsContent value="settings">
            <SettingsPanel />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
