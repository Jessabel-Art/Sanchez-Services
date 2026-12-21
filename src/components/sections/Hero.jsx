// src/components/sections/Hero.jsx
import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ShieldCheck, Users, MapPin, BadgeCheck, UserCheck, CalendarCheck, CreditCard } from 'lucide-react';
import heroImg from '@/assets/images/hero.jpeg';

const Hero = () => {
  const prefersReducedMotion = useReducedMotion();
  const fade = (delay) =>
    prefersReducedMotion
      ? { initial: false, animate: { opacity: 1 } }
      : { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.6, delay } };

  return (
    <>
      <section className="relative isolate overflow-hidden min-h-[clamp(460px,46vw,680px)] flex items-center">
        {/* Background image with a left-weighted overlay so the copy stays readable */}
        <div className="absolute inset-0 -z-10">
          <img
            className="w-full h-full object-cover object-center block"
            alt="Clean, airy living space with soft pink accents"
            loading="eager"
            decoding="async"
            {...{ fetchpriority: 'high' }}
            src={heroImg}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#2A0820]/90 via-[#2A0820]/65 to-[#2A0820]/20" aria-hidden="true" />
        </div>

        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <div className="max-w-2xl text-left">
            <motion.p {...fade(0)} className="text-gold text-xs sm:text-sm font-semibold uppercase tracking-[0.18em] mb-4">
              Residential &amp; Commercial Cleaning<span className="hidden sm:inline"> · Rhode Island &amp; Massachusetts</span>
            </motion.p>
            <motion.h1
              {...fade(0.05)}
              className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white tracking-tight leading-[1.1] mb-5"
            >
              Where Clean Meets Care
            </motion.h1>
            <motion.p {...fade(0.15)} className="text-base sm:text-lg text-white/85 leading-relaxed mb-8 max-w-xl">
              Reliable home, move-in/move-out and office cleaning from a local, insured team. See your price instantly,
              book online in minutes, and get the same friendly faces every visit.
            </motion.p>

            <motion.div {...fade(0.25)} className="flex flex-col sm:flex-row gap-3 sm:gap-4">
              <Button
                asChild
                size="lg"
                className="bg-gold hover:bg-gold/90 text-white rounded-full px-8 h-12 text-base font-semibold shadow-lg shadow-black/20 w-full sm:w-auto"
              >
                <Link to="/book">Book a Cleaning</Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="bg-transparent hover:bg-white/10 border-white/70 text-white hover:text-white rounded-full px-8 h-12 text-base font-semibold w-full sm:w-auto"
              >
                <Link to="/contact">Request an Estimate</Link>
              </Button>
            </motion.div>

            <motion.ul {...fade(0.35)} className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/85">
              <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-gold" aria-hidden="true" />Fully insured</li>
              <li className="flex items-center gap-2"><Users className="h-4 w-4 text-gold" aria-hidden="true" />100+ happy clients</li>
              <li className="flex items-center gap-2"><MapPin className="h-4 w-4 text-gold" aria-hidden="true" />All of RI &amp; MA</li>
            </motion.ul>
          </div>
        </div>
      </section>

      {/* Credentials strip */}
      <section aria-label="Why clients choose us" className="bg-white border-b border-plum/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {[
            [BadgeCheck, 'Registered & insured', 'Fully insured local business'],
            [UserCheck, 'Background-checked', 'Vetted, trained professionals'],
            [CalendarCheck, 'Book online', 'Instant pricing, real-time availability'],
            [CreditCard, 'Secure payments', 'Card, Zelle or Cash App'],
          ].map(([Icon, title, text]) => (
            <div key={title} className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold/10">
                <Icon className="h-5 w-5 text-gold" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-sm font-semibold text-plum">{title}</span>
                <span className="block text-xs text-plum/65 leading-snug">{text}</span>
              </span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
};

export default Hero;
