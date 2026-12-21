// src/pages/NotFoundPage.jsx — friendly 404 in the site's style (previously unknown URLs silently redirected home).
import React from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { Button } from "@/components/ui/button";
import { Home, CalendarCheck, Phone } from "lucide-react";

export default function NotFoundPage() {
  return (
    <section className="min-h-[60vh] flex items-center justify-center px-4 py-16 bg-[var(--page-bg)]">
      <Helmet>
        <title>Page not found | Sanchez Services</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <div className="max-w-lg w-full text-center bg-white rounded-2xl shadow-md border border-plum/10 p-8 sm:p-10">
        <p className="text-xs uppercase tracking-[0.2em] text-gold font-semibold">Error 404</p>
        <h1 className="mt-2 text-3xl sm:text-4xl font-bold text-plum">We couldn’t find that page</h1>
        <p className="mt-3 text-plum/75">
          The link may be old or mistyped. Here are a few places to go next.
        </p>
        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
          <Button asChild className="rounded-full bg-gold hover:bg-gold/90 text-white">
            <Link to="/book">
              <CalendarCheck className="w-4 h-4 mr-2" aria-hidden="true" />
              Book a cleaning
            </Link>
          </Button>
          <Button asChild variant="outline" className="rounded-full border-plum/30 text-plum">
            <Link to="/">
              <Home className="w-4 h-4 mr-2" aria-hidden="true" />
              Home page
            </Link>
          </Button>
        </div>
        <p className="mt-6 text-sm text-plum/70">
          Need help now?{" "}
          <a href="tel:+14016586708" className="text-plum font-medium underline underline-offset-2 inline-flex items-center gap-1">
            <Phone className="w-3.5 h-3.5" aria-hidden="true" />
            (401) 658-6708
          </a>
        </p>
      </div>
    </section>
  );
}
