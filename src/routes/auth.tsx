import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/site/Logo";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { redirect?: string } => {
    const r = s["redirect"];
    return typeof r === "string" && r.startsWith("/") && !r.startsWith("//") ? { redirect: r } : {};
  },
  head: () => ({
    meta: [
      { title: "Atelier sign-in — Sarti's Fashion" },
      { name: "description", content: "Sign in to manage appointments, designs and content for Sarti's Fashion." },
      { property: "og:title", content: "Atelier sign-in — Sarti's Fashion" },
      { property: "og:description", content: "Staff sign-in for the Sarti's Fashion atelier dashboard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

function GoogleG() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

function AuthPage() {
  const navigate = useNavigate();
  const { redirect } = Route.useSearch();
  const target = redirect ?? "/admin";
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState<null | "email" | "google" | "lovable">(null);
  const [checkEmail, setCheckEmail] = useState(false);

  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active && data.session) void navigate({ to: target, replace: true });
    });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session) void navigate({ to: target, replace: true });
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [navigate, target]);

  async function onEmail(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || password.length < 8) {
      toast.error("Enter your email and a password of at least 8 characters.");
      return;
    }
    setBusy("email");
    if (mode === "signin") {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) toast.error(error.message === "Invalid login credentials" ? "That email and password don't match." : error.message);
    } else {
      const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: `${window.location.origin}/auth` } });
      if (error) toast.error(error.message);
      else if (!data.session) setCheckEmail(true);
    }
    setBusy(null);
  }

  async function oauth(provider: "google" | "lovable") {
    setBusy(provider);
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: `${window.location.origin}/auth` });
    if (result.error) {
      toast.error("Sign-in didn't complete. Please try again.");
      setBusy(null);
      return;
    }
    if (result.redirected) return;
    setBusy(null);
  }

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm">
        <Logo />
        <p className="eyebrow mt-10">Atelier admin</p>
        <h1 className="display-lg mt-3">{mode === "signin" ? "Sign in" : "Create account"}</h1>
        <p className="mt-3 text-sm text-muted-foreground">For the Sarti's Fashion team: manage appointments, designs, the gallery and site details.</p>

        {checkEmail ? (
          <div className="mt-8 border border-gold/50 bg-card p-6">
            <p className="font-display text-xl">Check your email</p>
            <p className="mt-2 text-sm text-muted-foreground">We sent a confirmation link to {email}. Open it to finish creating your account.</p>
          </div>
        ) : (
          <>
            <div className="mt-8 grid gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => oauth("google")}
                disabled={!!busy}
                className="h-12 gap-2.5 border-[#747775] bg-[#FFFFFF] px-3 text-sm font-medium text-[#1F1F1F] hover:bg-[#FFFFFF]/90"
              >
                {busy === "google" ? <Loader2 className="size-4 animate-spin" /> : <GoogleG />}
                Continue with Google
              </Button>
              <Button type="button" variant="outline" onClick={() => oauth("lovable")} disabled={!!busy} className="h-12 gap-2.5 text-sm">
                {busy === "lovable" ? <Loader2 className="size-4 animate-spin" /> : <LovableMark className="size-[18px]" />}
                Continue with Lovable
              </Button>
            </div>
            <div className="my-7 flex items-center gap-3 text-xs uppercase tracking-[0.14em] text-muted-foreground">
              <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
            </div>
            <form onSubmit={onEmail} className="space-y-4" noValidate>
              <div>
                <Label htmlFor="a-email">Email</Label>
                <Input id="a-email" type="email" autoComplete="email" className="mt-2 h-12 bg-card" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="a-pass">Password</Label>
                <Input
                  id="a-pass"
                  type="password"
                  autoComplete={mode === "signin" ? "current-password" : "new-password"}
                  className="mt-2 h-12 bg-card"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <Button type="submit" variant="luxe" disabled={!!busy} className="h-12 w-full">
                {busy === "email" && <Loader2 className="size-4 animate-spin" />}
                {mode === "signin" ? "Sign in" : "Create account"}
              </Button>
            </form>
            <p className="mt-6 text-center text-sm text-muted-foreground">
              {mode === "signin" ? "New to the team? " : "Already have an account? "}
              <button type="button" onClick={() => setMode(mode === "signin" ? "signup" : "signin")} className="text-foreground underline decoration-gold underline-offset-4">
                {mode === "signin" ? "Create an account" : "Sign in"}
              </button>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
