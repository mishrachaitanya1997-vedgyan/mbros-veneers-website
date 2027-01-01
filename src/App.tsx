import * as React from 'react';
import { useState, useEffect } from 'react';
import Catalogue from './Catalogue';
import VeneerCategoryPage from './VeneerCategoryPage';
import SharedProjectPage from './SharedProjectPage';
import GuidePage from './GuidePage';
import VeneerPage from './VeneerPage';
import { GUIDES } from './content/guides';
import { GUIDE_GROUPS, SiteLinks, useVeneerLinks } from './SiteLinks';
import { navigate, spaClick } from './navigate';
import { PrivacyPolicyPage, PrivacyChoicesPage, TermsOfUsePage, SupportPage } from './LegalPages';
import { motion, AnimatePresence } from 'motion/react';
import {
  Menu,
  X,
  Instagram,
  MapPin,
  Phone,
  Mail,
  ArrowRight,
  Award,
  ShieldCheck,
  Trees,
  Clock,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EnquiryDialog } from '@/components/EnquiryDialog';
import { TurnstileWidget } from '@/components/TurnstileWidget';
import { submitPublicLead } from './catalog/api';
import { captureAttribution, getAttribution } from './attribution';
import { initAnalytics, trackEvent, trackPageView } from './analytics';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { SITE_SETTINGS } from './content/siteSettings';
import { applyRouteSeo } from './content/seo';
import { getRouteSeo, LEGAL_ROUTES } from './content/routeSeo';
import { fetchCatalogCategories, getInitialCatalogCategories, type CatalogCategory } from './catalog/api';
import { thumbnailUrlFor } from './catalog/imageUrl';

// --- Types & Constants ---

const appointmentSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  phone: z.string().min(10, "Invalid phone number"),
  date: z.string().min(1, "Please select a date"),
  message: z.string().optional(),
});

const contactSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  phone: z.string().trim().min(8, "Invalid phone number"),
  subject: z.string().min(2, "Subject is required"),
  message: z.string().min(10, "Message must be at least 10 characters"),
});

// --- Components ---

const Navbar = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { name: 'Home', href: '/' },
    { name: 'Catalogue', href: '/catalogue' },
    { name: 'Showroom', href: '#showroom' },
    { name: 'Contact', href: '#contact' },
  ];

  return (
    <nav
      role="navigation"
      aria-label="Main navigation"
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${isScrolled ? 'bg-wood-cream/95 backdrop-blur-md py-3 shadow-md' : 'bg-transparent py-8'}`}
    >
      <div className="container mx-auto px-6 flex justify-between items-center">
        <a href="/" className="flex items-center shrink-0" aria-label="M Bros Veneers — Home">
          <img 
            src="https://pub-7357fd3d80834c06ae56c110336d6783.r2.dev/logo/M%20BROS%20VENEERS%20%26%20PLY%20LOGO.PNG" 
            alt="M Bros Veneers Logo" 
            width="160"
            height="64"
            className={`transition-all duration-500 ${isScrolled ? 'h-10' : 'h-16'} object-contain`}
            loading="eager"
            decoding="async"
          />
        </a>

        {/* Desktop Nav */}
        <div className="hidden lg:flex items-center gap-10">
          {navLinks.map((link) => {
            // Anchor-links (#collections etc.) scroll in-page; path links use SPA nav
            const isPathLink = link.href.startsWith('/');
            return (
              <a
                key={link.name}
                href={link.href}
                onClick={isPathLink ? (e) => { e.preventDefault(); navigate(link.href); } : undefined}
                className={`text-sm uppercase tracking-widest font-medium transition-colors hover:text-gold ${isScrolled ? 'text-wood-dark' : 'text-white'}`}
              >
                {link.name}
              </a>
            );
          })}
          <AppointmentDialog>
            <Button className={`${isScrolled ? 'bg-wood-dark text-wood-cream' : 'bg-gold text-wood-dark'} hover:bg-wood-medium hover:text-wood-cream rounded-none px-6 uppercase tracking-widest text-xs transition-all duration-300`}>
              Book Viewing
            </Button>
          </AppointmentDialog>
        </div>

        {/* Mobile Menu Toggle */}
        <button
          className={`${isScrolled ? 'text-wood-dark' : 'text-white'} md:hidden`}
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={isMobileMenuOpen}
          aria-controls="mobile-navigation"
        >
          {isMobileMenuOpen ? <X size={28} aria-hidden="true" /> : <Menu size={28} aria-hidden="true" />}
        </button>
      </div>

      {/* Mobile Nav */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div 
            id="mobile-navigation"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute top-full left-0 right-0 bg-wood-cream border-t border-wood-light/20 p-6 md:hidden shadow-xl"
          >
            <div className="flex flex-col gap-6">
              {navLinks.map((link) => {
                const isPathLink = link.href.startsWith('/');
                return (
                  <a
                    key={link.name}
                    href={link.href}
                    onClick={isPathLink ? (e) => { e.preventDefault(); navigate(link.href); setIsMobileMenuOpen(false); } : (() => setIsMobileMenuOpen(false))}
                    className="text-lg font-serif text-wood-dark"
                  >
                    {link.name}
                  </a>
                );
              })}
              <AppointmentDialog>
                <Button className="w-full bg-wood-dark text-wood-cream rounded-none uppercase tracking-widest">
                  Book Private Viewing
                </Button>
              </AppointmentDialog>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

const AppointmentDialog = ({ children }: { children: React.ReactElement }) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<{ type: 'success' | 'error' | null, message: string }>({ type: null, message: '' });
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const form = useForm<z.infer<typeof appointmentSchema>>({
    resolver: zodResolver(appointmentSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      date: "",
      message: "",
    },
  });

  async function onSubmit(values: z.infer<typeof appointmentSchema>) {
    setIsSubmitting(true);
    setSubmitStatus({ type: null, message: '' });
    if (!turnstileToken) {
      setSubmitStatus({ type: 'error', message: 'Please complete the verification checkbox above.' });
      setIsSubmitting(false);
      return;
    }
    try {
      // Phone is always required on this form, so it always creates a CRM
      // lead too -- the token is verified once, server-side, by this call
      // (see EnquiryDialog.tsx for why it must not also be verified client-side).
      await submitPublicLead({
        name: values.name,
        phone: values.phone,
        email: values.email,
        projectName: 'Private viewing request',
        message: values.message?.trim()
          ? values.message.trim()
          : `Requested a private showroom viewing for ${values.date}.`,
        botToken: turnstileToken,
        attribution: getAttribution(),
      });
      trackEvent('generate_lead', { form: 'appointment' });
      setSubmitStatus({ type: 'success', message: 'Appointment request sent! We will contact you shortly.' });
      form.reset();
    } catch (error) {
      console.error(error);
      setSubmitStatus({ type: 'error', message: 'Failed to send the request, please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog>
      <DialogTrigger render={children} />
      <DialogContent className="sm:max-w-[425px] bg-wood-cream border-wood-light/20">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl text-wood-dark">Book a Private Viewing</DialogTitle>
          <DialogDescription className="text-wood-medium">
            Experience our exotic collections in person at our Nagpur showroom.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-wood-dark">Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Your Name" {...field} className="rounded-none border-wood-light/40" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-wood-dark">Email</FormLabel>
                  <FormControl>
                    <Input placeholder="email@example.com" {...field} className="rounded-none border-wood-light/40" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-wood-dark">Phone</FormLabel>
                  <FormControl>
                    <Input placeholder="+91 00000 00000" {...field} className="rounded-none border-wood-light/40" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-wood-dark">Preferred Date</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} className="rounded-none border-wood-light/40" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <TurnstileWidget onToken={setTurnstileToken} />
            <Button disabled={isSubmitting || !turnstileToken} type="submit" className="w-full bg-wood-dark text-wood-cream hover:bg-wood-medium rounded-none uppercase tracking-widest">
              {isSubmitting ? "Sending..." : "Confirm Request"}
            </Button>
            {submitStatus.type && (
              <div className={`px-4 py-2 mt-4 text-sm font-medium border-l-4 ${submitStatus.type === 'success' ? 'border-green-500 text-green-700 bg-green-50' : 'border-red-500 text-red-700 bg-red-50'}`}>
                {submitStatus.message}
              </div>
            )}
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

type HeroSlide = {
  src: string;
  srcSet?: string;
  sizes?: string;
  alt: string;
  width: number;
  height: number;
  isExternalR2?: boolean;
};

const HERO_SLIDES: HeroSlide[] = [
  {
    src: "/images/hero-walnut-burl.webp",
    srcSet: "/images/hero-walnut-burl-768.webp 768w, /images/hero-walnut-burl-1280.webp 1280w, /images/hero-walnut-burl.webp 1344w",
    sizes: "100vw",
    alt: "Luxury architectural interior featuring book-matched smoked walnut and exotic walnut burl veneer wall paneling with brushed brass inlays",
    width: 1344,
    height: 756,
  },
  {
    src: "https://pub-7357fd3d80834c06ae56c110336d6783.r2.dev/fluted%20veneer%20.jpeg",
    alt: "Modern living space finished with warm vertical fluted wood veneer wall paneling",
    width: 1376,
    height: 768,
    isExternalR2: true,
  },
  {
    src: "https://pub-7357fd3d80834c06ae56c110336d6783.r2.dev/full%20room%20view%20with%20lobby%20and%20wide%20window%20pane%20and%20dark%20colored%20veneer.jpeg",
    alt: "Double-height architectural interior featuring rich dark wood veneer panels and cove lighting",
    width: 1376,
    height: 768,
    isExternalR2: true,
  },
];

const HERO_AUTO_SCROLL_MS = 5000;

const Hero = () => {
  const sectionRef = React.useRef<HTMLElement>(null);
  const trackRef = React.useRef<HTMLDivElement>(null);
  const activeSlideRef = React.useRef(0);
  const wrapTimeoutRef = React.useRef<number | null>(null);
  const dragStateRef = React.useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startScrollLeft: number;
    didDrag: boolean;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startScrollLeft: 0,
    didDrag: false,
  });

  const [activeSlide, setActiveSlide] = useState(0);
  const [isInView, setIsInView] = useState(true);
  const [isInteracting, setIsInteracting] = useState(false);
  const [isControlsHovered, setIsControlsHovered] = useState(false);
  const [isControlsFocused, setIsControlsFocused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(
    typeof document !== 'undefined' ? document.visibilityState === 'hidden' : false
  );
  const [resetTick, setResetTick] = useState(0);

  const slideCount = HERO_SLIDES.length;
  // Append a clone of slide 0 at the end so forward auto-scroll wraps seamlessly.
  const renderedSlides = [...HERO_SLIDES, HERO_SLIDES[0]];

  const clearWrapTimeout = React.useCallback(() => {
    if (wrapTimeoutRef.current !== null) {
      window.clearTimeout(wrapTimeoutRef.current);
      wrapTimeoutRef.current = null;
    }
  }, []);

  const settleLoopClone = React.useCallback(() => {
    const track = trackRef.current;
    if (!track || !track.clientWidth) return;
    const width = track.clientWidth;
    if (Math.abs(track.scrollLeft - slideCount * width) <= 3) {
      track.scrollLeft = 0;
      activeSlideRef.current = 0;
      setActiveSlide(0);
    }
  }, [slideCount]);

  const scrollToRawIndex = React.useCallback(
    (rawIndex: number, behavior: ScrollBehavior = 'smooth') => {
      const track = trackRef.current;
      if (!track || !track.clientWidth) return;
      track.scrollTo({ left: rawIndex * track.clientWidth, behavior });
    },
    []
  );

  const goToSlide = React.useCallback(
    (index: number) => {
      clearWrapTimeout();
      const normalized = ((index % slideCount) + slideCount) % slideCount;
      setResetTick((t) => t + 1);
      scrollToRawIndex(normalized, 'smooth');
    },
    [clearWrapTimeout, slideCount, scrollToRawIndex]
  );

  const goNext = React.useCallback(
    (isManual = false) => {
      const track = trackRef.current;
      if (!track || !track.clientWidth) return;
      clearWrapTimeout();
      if (isManual) setResetTick((t) => t + 1);

      const width = track.clientWidth;
      const currentRaw = Math.round(track.scrollLeft / width);
      if (currentRaw >= slideCount) {
        track.scrollLeft = 0;
        requestAnimationFrame(() => scrollToRawIndex(1, 'smooth'));
      } else {
        scrollToRawIndex(currentRaw + 1, 'smooth');
      }
    },
    [clearWrapTimeout, slideCount, scrollToRawIndex]
  );

  const goPrev = React.useCallback(() => {
    const track = trackRef.current;
    if (!track || !track.clientWidth) return;
    clearWrapTimeout();
    setResetTick((t) => t + 1);

    const width = track.clientWidth;
    const currentRaw = Math.round(track.scrollLeft / width);
    if (currentRaw <= 0) {
      track.scrollLeft = slideCount * width;
      requestAnimationFrame(() => scrollToRawIndex(slideCount - 1, 'smooth'));
    } else {
      scrollToRawIndex(currentRaw - 1, 'smooth');
    }
  }, [clearWrapTimeout, slideCount, scrollToRawIndex]);

  const handleTrackScroll = () => {
    const track = trackRef.current;
    if (!track || !track.clientWidth) return;

    const width = track.clientWidth;
    const rawIndex = Math.round(track.scrollLeft / width);
    const nextLogical = rawIndex >= slideCount ? 0 : Math.max(0, rawIndex);

    if (nextLogical !== activeSlideRef.current) {
      activeSlideRef.current = nextLogical;
      setActiveSlide(nextLogical);
    }

    clearWrapTimeout();

    if (rawIndex >= slideCount && !dragStateRef.current.active) {
      wrapTimeoutRef.current = window.setTimeout(() => {
        settleLoopClone();
      }, 150);
    }
  };

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const onScrollEnd = () => settleLoopClone();
    track.addEventListener('scrollend', onScrollEnd);

    const resizeObserver = new ResizeObserver(() => {
      if (!track.clientWidth) return;
      track.scrollLeft = activeSlideRef.current * track.clientWidth;
    });
    resizeObserver.observe(track);

    return () => {
      track.removeEventListener('scrollend', onScrollEnd);
      resizeObserver.disconnect();
      if (wrapTimeoutRef.current !== null) {
        window.clearTimeout(wrapTimeoutRef.current);
      }
    };
  }, [settleLoopClone]);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotionPref = () => setPrefersReducedMotion(mediaQuery.matches);
    syncMotionPref();
    mediaQuery.addEventListener('change', syncMotionPref);
    return () => mediaQuery.removeEventListener('change', syncMotionPref);
  }, []);

  useEffect(() => {
    const onVisibilityChange = () => setIsTabHidden(document.visibilityState === 'hidden');
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsInView(entry.isIntersecting),
      { threshold: 0.25 }
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (
      prefersReducedMotion ||
      !isInView ||
      isTabHidden ||
      isInteracting ||
      isControlsHovered ||
      isControlsFocused
    ) {
      return;
    }

    const intervalId = window.setInterval(() => {
      goNext(false);
    }, HERO_AUTO_SCROLL_MS);

    return () => window.clearInterval(intervalId);
  }, [
    prefersReducedMotion,
    isInView,
    isTabHidden,
    isInteracting,
    isControlsHovered,
    isControlsFocused,
    resetTick,
    goNext,
  ]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const track = trackRef.current;
    if (!track) return;
    clearWrapTimeout();

    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startScrollLeft: track.scrollLeft,
      didDrag: false,
    };
    setIsInteracting(true);
    track.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    const track = trackRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId || !track) return;

    const dx = e.clientX - drag.startX;
    if (!drag.didDrag && Math.abs(dx) > 6) {
      drag.didDrag = true;
      track.style.scrollSnapType = 'none';
    }
    if (drag.didDrag) {
      track.scrollLeft = drag.startScrollLeft - dx;
    }
  };

  const finishMouseDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    const track = trackRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId || !track) return;

    drag.active = false;
    drag.pointerId = null;
    if (track.hasPointerCapture(e.pointerId)) {
      track.releasePointerCapture(e.pointerId);
    }
    track.style.scrollSnapType = '';

    if (drag.didDrag && track.clientWidth) {
      const targetIndex = Math.round(track.scrollLeft / track.clientWidth);
      scrollToRawIndex(targetIndex, 'smooth');
      setResetTick((t) => t + 1);
    }
    setIsInteracting(false);
  };

  return (
    <section
      ref={sectionRef}
      className="relative h-screen w-full overflow-hidden flex items-center"
      aria-label="Hero"
      aria-roledescription="carousel"
    >
      {/* Scrollable Background Gallery — Slide 1 is the LCP candidate (eager + fetchpriority high) */}
      <div
        ref={trackRef}
        onScroll={handleTrackScroll}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishMouseDrag}
        onPointerCancel={finishMouseDrag}
        onTouchStart={() => setIsInteracting(true)}
        onTouchEnd={() => {
          setIsInteracting(false);
          setResetTick((t) => t + 1);
        }}
        onTouchCancel={() => setIsInteracting(false)}
        className="absolute inset-0 z-0 flex overflow-x-auto overflow-y-hidden snap-x snap-mandatory [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden select-none"
        aria-label="Featured veneer interiors"
      >
        {renderedSlides.map((slide, idx) => {
          const isClone = idx === slideCount;
          const isLcp = idx === 0;
          return (
            <div
              key={`${slide.src}-${idx}`}
              className="relative w-full h-full shrink-0 snap-start snap-always overflow-hidden"
              aria-hidden={isClone ? true : undefined}
            >
              <img
                src={slide.src}
                srcSet={slide.srcSet}
                sizes={slide.sizes}
                alt={isClone ? "" : slide.alt}
                className="w-full h-full object-cover scale-105 pointer-events-none"
                draggable={false}
                loading={isClone ? "lazy" : "eager"}
                fetchPriority={isLcp ? "high" : "low"}
                decoding="async"
                width={slide.width}
                height={slide.height}
                referrerPolicy={slide.isExternalR2 ? "no-referrer" : undefined}
              />
            </div>
          );
        })}
      </div>

      {/* Stationary contrast scrim over scrolling slides */}
      <div className="absolute inset-0 z-[1] pointer-events-none bg-gradient-to-r from-black/75 via-black/45 to-black/10" />
      <div className="absolute inset-0 z-[1] pointer-events-none bg-gradient-to-b from-black/30 via-transparent to-black/30" />

      <div className="container mx-auto px-6 relative z-10 pointer-events-none">
        <div className="max-w-4xl">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 1, ease: "easeOut" }}
          >
            <span className="text-gold uppercase tracking-[0.5em] text-xs font-bold mb-6 block">
              Veneer Showroom • Lakadganj, Nagpur
            </span>
            <h1 className="text-6xl md:text-9xl font-serif text-white leading-[0.9] mb-10 premium-text-shadow">
              Wood <br />
              <span className="italic text-gold">Veneers</span>
              <span className="text-3xl md:text-6xl">{' '}in Nagpur</span>
            </h1>
            <p className="text-lg md:text-2xl text-white/90 mb-12 font-light max-w-2xl leading-relaxed">
              Nagpur's best veneer shop for natural and decorative veneer sheets — teak, oak, burl, walnut, and fluted panels. Trusted by architects and interior designers across Central India.
            </p>
            <div className="flex flex-col sm:flex-row gap-6 pointer-events-auto">
              <a href="/catalogue" onClick={(e) => { e.preventDefault(); navigate('/catalogue'); }}>
                <Button className="bg-gold text-wood-dark hover:bg-white transition-all rounded-none px-10 py-8 text-sm uppercase tracking-[0.2em] font-bold shadow-2xl w-full sm:w-auto">
                  View Catalogue
                </Button>
              </a>
              <AppointmentDialog>
                <Button variant="outline" className="border-white/60 text-white hover:bg-white hover:text-wood-dark transition-all rounded-none px-10 py-8 text-sm uppercase tracking-[0.2em] font-bold backdrop-blur-md bg-transparent">
                  Book Viewing
                </Button>
              </AppointmentDialog>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Hero Carousel Controls */}
      <div
        className="absolute bottom-8 right-6 md:bottom-10 md:right-12 z-20 flex items-center gap-4 pointer-events-auto"
        onMouseEnter={() => setIsControlsHovered(true)}
        onMouseLeave={() => setIsControlsHovered(false)}
        onFocus={() => setIsControlsFocused(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) {
            setIsControlsFocused(false);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            goPrev();
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            goNext(true);
          }
        }}
      >
        <span className="hidden sm:inline text-[11px] font-mono tracking-[0.2em] text-white/75 tabular-nums">
          0{activeSlide + 1} / 0{slideCount}
        </span>

        <div className="flex items-center gap-2" role="group" aria-label="Hero slides">
          {HERO_SLIDES.map((_, idx) => {
            const isActive = activeSlide === idx;
            return (
              <button
                key={idx}
                type="button"
                aria-pressed={isActive}
                aria-label={`View slide ${idx + 1} of ${slideCount}`}
                onClick={() => goToSlide(idx)}
                className="py-2 px-0.5 cursor-pointer group focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-gold"
              >
                <span
                  className={`block h-[2px] transition-all duration-500 ${
                    isActive ? 'w-9 bg-gold' : 'w-4 bg-white/40 group-hover:bg-white/75'
                  }`}
                />
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous hero image"
            className="w-9 h-9 border border-white/25 hover:border-gold bg-black/25 backdrop-blur-sm text-white/85 hover:text-gold flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-gold"
          >
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => goNext(true)}
            aria-label="Next hero image"
            className="w-9 h-9 border border-white/25 hover:border-gold bg-black/25 backdrop-blur-sm text-white/85 hover:text-gold flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-gold"
          >
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Scroll Indicator */}
      <motion.div
        animate={{ y: [0, 10, 0] }}
        transition={{ repeat: Infinity, duration: 2 }}
        className="absolute bottom-8 left-6 sm:bottom-10 sm:left-1/2 sm:-translate-x-1/2 z-10 pointer-events-none text-white/50 flex flex-col items-center gap-2"
      >
        <span className="text-[10px] uppercase tracking-[0.2em]">Scroll</span>
        <div className="w-[1px] h-10 sm:h-12 bg-white/30" />
      </motion.div>
    </section>
  );
};

/**
 * "Browse by Veneer Type" strip — the live catalogue categories managed from
 * the showroom app (Website → Catalogue Categories). Inventory published to a
 * category appears on its /veneers/<id> page and in the catalogue filter.
 */
const VeneerTypes = () => {
  const [categories, setCategories] = useState<CatalogCategory[]>(() => getInitialCatalogCategories());

  useEffect(() => {
    let cancelled = false;
    fetchCatalogCategories()
      .then((list) => {
        if (!cancelled && list.length > 0) setCategories(list);
      })
      .catch(() => {
        // Keep seeded/cached categories if the API is unreachable or cold.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (categories.length === 0) return null;

  return (
    <section aria-labelledby="veneer-types-heading" className="py-24 bg-wood-dark border-y border-wood-light/10">
      <div className="container mx-auto px-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-14 gap-6">
          <div className="max-w-2xl">
            <span className="text-gold uppercase tracking-[0.3em] text-xs font-bold mb-4 block">Browse Collections</span>
            <h2 id="veneer-types-heading" className="text-4xl md:text-5xl font-serif text-white">
              The Catalogue, <span className="italic text-gold">by Collection</span>
            </h2>
          </div>
          <a href="/catalogue" onClick={(e) => { e.preventDefault(); navigate('/catalogue'); }}>
            <Button variant="link" className="text-gold p-0 h-auto uppercase tracking-[0.2em] text-xs font-bold group">
              View Full Catalogue <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-2" />
            </Button>
          </a>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6 md:gap-8">
          {categories.map((category, index) => (
            <a
              key={category.id}
              href={category.href}
              onClick={(e) => { e.preventDefault(); navigate(category.href); }}
              className="group flex flex-col items-center text-center"
              aria-label={`Browse ${category.title}`}
            >
              <div className="w-full aspect-square overflow-hidden bg-wood-medium/10 border border-wood-light/10 mb-4">
                {category.image ? (
                  <img
                    src={thumbnailUrlFor(category.image)}
                    alt={category.title}
                    width={800}
                    height={800}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    loading={index < 6 ? 'eager' : 'lazy'}
                    fetchPriority={index < 6 ? 'low' : undefined}
                    decoding="async"
                    referrerPolicy="no-referrer"
                  />
                ) : null}
              </div>
              <h3 className="text-sm md:text-base font-serif text-white group-hover:text-gold transition-colors">
                {category.title}
              </h3>
              <p className="text-[10px] uppercase tracking-[0.25em] text-wood-light mt-1">
                {category.productCount > 0 ? `${category.productCount} in stock` : category.tag || 'Enquire'}
              </p>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
};

const Showroom = () => {
  return (
    <section id="showroom" className="py-32 md:py-48 bg-wood-dark text-wood-cream overflow-hidden relative">
      <div className="container mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-24 items-center">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
          >
            <span className="text-gold uppercase tracking-[0.4em] text-xs font-bold mb-6 block">
              The Experience Center
            </span>
            <h2 className="text-5xl md:text-7xl font-serif mb-10 leading-tight">
              Nagpur's Premier <br />
              <span className="italic text-gold">Veneer Gallery</span>
            </h2>
            <p className="text-wood-light text-xl mb-12 leading-relaxed font-light">
              Located in the heart of Lakadganj, Nagpur, our showroom is home to Central India's largest collection of natural wood veneers — over 200 varieties spanning exotic burls, smoked walnut, teak crown cuts, fluted panels, and more. With 30+ years of trusted service, we're Nagpur's go-to partner for architects, interior designers, and bespoke construction projects.
            </p>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-10 mb-16">
              <div className="flex gap-4">
                <div className="w-12 h-12 rounded-full bg-wood-medium flex items-center justify-center shrink-0">
                  <Trees className="text-gold" size={24} />
                </div>
                <div>
                  <h4 className="font-serif text-xl mb-1">200+ Veneer Varieties</h4>
                  <p className="text-wood-light text-sm">Teak, oak, walnut, burl, fluted &amp; exotic — Central India's largest natural veneer collection.</p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-12 h-12 rounded-full bg-wood-medium flex items-center justify-center shrink-0">
                  <ShieldCheck className="text-gold" size={24} />
                </div>
                <div>
                  <h4 className="font-serif text-xl mb-1">Premium Quality</h4>
                  <p className="text-wood-light text-sm">Premium veneer sheets sourced from certified, sustainable forests worldwide.</p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-12 h-12 rounded-full bg-wood-medium flex items-center justify-center shrink-0">
                  <Award className="text-gold" size={24} />
                </div>
                <div>
                  <h4 className="font-serif text-xl mb-1">Expert Guidance</h4>
                  <p className="text-wood-light text-sm">Dedicated support for architects, interior designers &amp; commercial veneer buyers.</p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-12 h-12 rounded-full bg-wood-medium flex items-center justify-center shrink-0">
                  <Clock className="text-gold" size={24} />
                </div>
                <div>
                  <h4 className="font-serif text-xl mb-1">30+ Years in Nagpur</h4>
                  <p className="text-wood-light text-sm">Nagpur's most trusted natural veneer dealer since 1990.</p>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-6">
              <div className="flex items-center gap-4">
                <MapPin className="text-gold" />
                <span className="text-sm font-light">81, Queta Colony, Lakadganj, Nagpur</span>
              </div>
              <a 
                href="https://maps.app.goo.gl/uYq6NxYmGsNvMEaT7" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-gold text-sm uppercase tracking-widest font-bold hover:underline"
              >
                Get Directions
              </a>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className="relative"
          >
            <div className="aspect-square relative z-10">
              <img 
                src="https://pub-7357fd3d80834c06ae56c110336d6783.r2.dev/showroom_images/DSC06721.JPG" 
                alt="M Bros Veneers showroom exterior at 81 Queta Colony, Lakadganj, Nagpur" 
                className="w-full h-full object-cover rounded-sm border border-wood-light/10"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
              />
            </div>
            {/* Decorative Elements */}
            <div className="absolute -top-10 -right-10 w-64 h-64 border border-gold/20 z-0" />
            <div className="absolute -bottom-10 -left-10 w-64 h-64 bg-wood-medium/30 z-0" />
          </motion.div>
        </div>
      </div>
    </section>
  );
};

const ShowroomGallery = () => {
  const images = [
    "https://pub-7357fd3d80834c06ae56c110336d6783.r2.dev/showroom_images/IMG_5678.JPG",
    "https://pub-7357fd3d80834c06ae56c110336d6783.r2.dev/showroom_images/IMG_5665.JPG",
    "https://pub-7357fd3d80834c06ae56c110336d6783.r2.dev/showroom_images/IMG_5680.JPG",
    "https://pub-7357fd3d80834c06ae56c110336d6783.r2.dev/showroom_images/DSC06641.JPG",
    "https://pub-7357fd3d80834c06ae56c110336d6783.r2.dev/showroom_images/IMG_5679.JPG",
    "https://pub-7357fd3d80834c06ae56c110336d6783.r2.dev/showroom_images/IMG_5688.JPG"
  ];

  // Pause animation when section is out of viewport — saves CPU/battery
  const sectionRef = React.useRef<HTMLElement>(null);

  return (
    <section
      ref={sectionRef}
      aria-label="M Bros Veneers showroom gallery"
      className="py-20 bg-wood-dark overflow-hidden border-t border-wood-light/10"
    >
      <div className="container mx-auto px-6 mb-12">
        <span className="text-gold uppercase tracking-[0.4em] text-[10px] font-bold block text-center">Inside The Gallery</span>
      </div>
      <div className="relative w-full flex overflow-x-hidden">
        <motion.div
          className="flex whitespace-nowrap gap-6 px-3"
          animate={{ x: ["0%", "-50%"] }}
          transition={{
            repeat: Infinity,
            ease: "linear",
            duration: 40,
          }}
          style={{ willChange: 'transform' }}
        >
          {[...images, ...images].map((img, index) => (
            <div
              key={index}
              className="relative w-[300px] md:w-[450px] lg:w-[600px] aspect-[4/3] shrink-0 overflow-hidden bg-black rounded-sm group"
            >
              <img
                src={img}
                alt={`M Bros Veneers Nagpur showroom interior view ${(index % images.length) + 1}`}
                className="w-full h-full object-cover transition-transform duration-[2s] group-hover:scale-110 opacity-80 group-hover:opacity-100"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-black/20 group-hover:bg-black/0 transition-colors duration-500" />
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
};



const Offers = () => {
  return (
    <section className="py-32 bg-wood-cream border-y border-wood-light/10">
      <div className="container mx-auto px-6">
        <div className="bg-wood-dark text-wood-cream p-12 md:p-24 relative overflow-hidden">
          {/* Decorative background */}
          <div className="absolute top-0 right-0 w-1/2 h-full opacity-20" aria-hidden="true">
            <img 
              src="https://pub-7357fd3d80834c06ae56c110336d6783.r2.dev/fluted%20dark%20colored%20veneer%20in%20the%20background%20with%20light%20colored%20veneer%20in%20the%20rest%20of%20the%20area.jpeg" 
              alt="" 
              role="presentation"
              className="w-full h-full object-cover grayscale opacity-50 mix-blend-overlay"
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
            />
          </div>
          
          <div className="relative z-10 max-w-2xl">
            <span className="text-gold uppercase tracking-[0.4em] text-xs font-bold mb-6 block">New Arrivals — Burl Veneer Sheets</span>
            <h2 className="text-4xl md:text-6xl font-serif mb-8 leading-tight">
              The <span className="italic">Spring</span> <br />
              Burl Collection
            </h2>
            <p className="text-wood-light text-lg mb-10 font-light leading-relaxed">
              Exclusive early access to our newly arrived Italian Walnut burl veneer sheets — one of the rarest decorative veneers available in India. Limited stock for bespoke architectural projects. Architects receive up to 15% off on bulk orders.
            </p>
            <div className="flex flex-col sm:flex-row gap-6 items-start sm:items-center">
              <a href="#contact">
                <Button className="bg-gold text-wood-dark hover:bg-white transition-all rounded-none px-10 py-6 text-xs uppercase tracking-widest font-bold">
                  Inquire Now
                </Button>
              </a>
              <a href="/veneers/burl" onClick={spaClick('/veneers/burl')} className="text-gold font-serif italic text-xl hover:underline">
                View Burl Veneers →
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

const CuratedPalettes = () => {
  const pallets = [
    "https://pub-7357fd3d80834c06ae56c110336d6783.r2.dev/pallets/8c18080c-d49a-4f71-9a4f-ed9a0c72ab2e.jpg",
    "https://pub-7357fd3d80834c06ae56c110336d6783.r2.dev/pallets/DSC06764.JPG",
    "https://pub-7357fd3d80834c06ae56c110336d6783.r2.dev/pallets/DSC06783.JPG",
    "https://pub-7357fd3d80834c06ae56c110336d6783.r2.dev/pallets/IMG_5695.JPG"
  ];
  
  return (
    <section className="py-24 md:py-32 bg-wood-cream border-t border-wood-light/10 overflow-hidden">
      <div className="container mx-auto px-6">
        <div className="flex flex-col md:flex-row justify-between items-end mb-16 gap-8">
          <div className="max-w-2xl">
            <span className="text-wood-medium uppercase tracking-[0.3em] text-xs font-bold mb-4 block">Veneer Finishes &amp; Applications</span>
            <h2 className="text-4xl md:text-5xl font-serif text-wood-dark mb-6">
              Decorative <span className="italic">Veneer Panels</span>
            </h2>
            <p className="text-wood-medium text-lg font-light leading-relaxed">
              Explore the full spectrum of decorative wall veneer panels, veneer sheets for doors, veneer sheets for cabinets, and bespoke furniture surfaces. Visit our Nagpur showroom to see every finish in person before you decide.
            </p>
          </div>
          <a href="/catalogue">
            <Button variant="outline" className="border-wood-dark text-wood-dark hover:bg-wood-dark hover:text-wood-cream transition-all rounded-none px-8 py-6 text-xs uppercase tracking-[0.2em] font-bold">
              Explore Full Catalog
            </Button>
          </a>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {pallets.map((img, idx) => (
             <motion.div
               key={idx}
               initial={{ opacity: 0, scale: 0.97 }}
               whileInView={{ opacity: 1, scale: 1 }}
               transition={{ duration: 0.5, delay: idx * 0.08 }}
               viewport={{ once: true }}
               className="group relative w-full aspect-[4/3] overflow-hidden bg-wood-dark rounded-sm shadow-xl"
             >
               <img 
                 src={img} 
                 alt={`M Bros Veneers curated wood palette swatch board ${idx + 1} — colour and grain variations`}
                 className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105 opacity-90 group-hover:opacity-100"
                 loading="lazy"
                 decoding="async"
                 referrerPolicy="no-referrer"
               />
               <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-500" />
             </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

const ContactSection = () => {
  const settings = SITE_SETTINGS;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<{ type: 'success' | 'error' | null, message: string }>({ type: null, message: '' });
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const form = useForm<z.infer<typeof contactSchema>>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      subject: "",
      message: "",
    },
  });

  async function onSubmit(values: z.infer<typeof contactSchema>) {
    setIsSubmitting(true);
    setSubmitStatus({ type: null, message: '' });
    if (!turnstileToken) {
      setSubmitStatus({ type: 'error', message: 'Please complete the verification checkbox above.' });
      setIsSubmitting(false);
      return;
    }
    // Phone is required on this form, so every submission also creates a CRM
    // lead -- the token is verified once, server-side, by that call (a
    // Turnstile token is single-use, so it must not also be verified here).
    try {
      await submitPublicLead({
        name: values.name,
        phone: values.phone,
        email: values.email,
        projectName: values.subject,
        message: values.message,
        botToken: turnstileToken,
        attribution: getAttribution(),
      });
      trackEvent('generate_lead', { form: 'contact' });
      setSubmitStatus({ type: 'success', message: 'Message sent! We will get back to you soon.' });
      form.reset();
    } catch (error) {
      console.error(error);
      setSubmitStatus({ type: 'error', message: 'Failed to send the message, please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section id="contact" className="py-24 bg-white">
      <div className="container mx-auto px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <span className="text-wood-medium uppercase tracking-[0.3em] text-xs font-bold mb-4 block">Veneer Showroom Near Me — Nagpur</span>
            <h2 className="text-4xl md:text-6xl font-serif text-wood-dark mb-6">Get in <span className="italic">Touch</span></h2>
            <p className="text-wood-medium max-w-2xl mx-auto">
              Looking for a veneer supplier near you in Nagpur? Visit our showroom at Lakadganj — close to Sitabuldi and Dharampeth — or send us your project requirements and we'll respond within 24 hours.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
            <div className="lg:col-span-2">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Your Name" {...field} className="rounded-none border-wood-light/40 h-12" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email</FormLabel>
                          <FormControl>
                            <Input placeholder="email@example.com" {...field} className="rounded-none border-wood-light/40 h-12" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone</FormLabel>
                        <FormControl>
                          <Input placeholder="+91 00000 00000" {...field} className="rounded-none border-wood-light/40 h-12" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="subject"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Subject</FormLabel>
                        <FormControl>
                          <Input placeholder="Inquiry about Exotic Veneers" {...field} className="rounded-none border-wood-light/40 h-12" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="message"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Message</FormLabel>
                        <FormControl>
                          <Textarea placeholder="Tell us about your project..." {...field} className="rounded-none border-wood-light/40 min-h-[150px]" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <TurnstileWidget onToken={setTurnstileToken} />
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                    <Button
                      disabled={isSubmitting || !turnstileToken}
                      type="submit"
                      className="w-full md:w-auto rounded-lg px-12 py-6 bg-wood-dark text-wood-cream font-bold uppercase tracking-widest shadow-sm transition-all duration-300 hover:bg-gold hover:text-wood-dark hover:shadow-md hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 disabled:opacity-50 disabled:shadow-none disabled:translate-y-0 disabled:cursor-not-allowed"
                    >
                      {isSubmitting ? "Sending..." : "Send Message"}
                    </Button>
                    {submitStatus.type && (
                      <div
                        role="status"
                        aria-live="polite"
                        className={`flex items-start gap-2 rounded-lg px-4 py-3 text-sm font-medium ring-1 ${
                          submitStatus.type === 'success'
                            ? 'bg-green-50 text-green-800 ring-green-200'
                            : 'bg-red-50 text-red-800 ring-red-200'
                        }`}
                      >
                        <span aria-hidden="true">{submitStatus.type === 'success' ? '✓' : '!'}</span>
                        <span>{submitStatus.message}</span>
                      </div>
                    )}
                  </div>
                </form>
              </Form>
            </div>

            <div className="space-y-10">
              <div>
                <h4 className="font-serif text-2xl text-wood-dark mb-4">Contact Info</h4>
                <div className="space-y-4">
                  <div className="flex items-start gap-4">
                    <Phone className="text-gold shrink-0 mt-1" size={20} aria-hidden="true" />
                    <div>
                      <p className="text-xs uppercase tracking-widest text-wood-medium mb-1">Call Us</p>
                      <a href={`tel:${settings.phone}`} className="text-wood-dark font-medium hover:text-gold transition-colors">{settings.phoneDisplay}</a>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <Mail className="text-gold shrink-0 mt-1" size={20} aria-hidden="true" />
                    <div>
                      <p className="text-xs uppercase tracking-widest text-wood-medium mb-1">Email Us</p>
                      <a href={`mailto:${settings.email}`} className="text-wood-dark font-medium hover:text-gold transition-colors">{settings.email}</a>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-serif text-2xl text-wood-dark mb-4">Showroom Hours</h4>
                <div className="space-y-2 text-sm text-wood-medium">
                  <div className="flex justify-between border-b border-wood-light/20 pb-2">
                    <span>Mon - Sat</span>
                    <span className="text-wood-dark font-medium">10:30 AM - 8:00 PM</span>
                  </div>
                  <div className="flex justify-between border-b border-wood-light/20 pb-2">
                    <span>Sunday</span>
                    <span className="text-wood-dark font-medium">Closed</span>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-serif text-2xl text-wood-dark mb-4">Follow Us</h4>
                <div className="flex gap-4">
                  <a href={settings.instagramUrl} target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full border border-wood-light/40 flex items-center justify-center text-wood-dark hover:bg-wood-dark hover:text-wood-cream transition-all">
                    <Instagram size={20} />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

/** Links to the planning guides, so visitors and crawlers can reach them from home. */
const GuideLinks = () => {
  const { ref, links: veneers } = useVeneerLinks<HTMLElement>();
  return (
  <section ref={ref} aria-labelledby="guides-heading" className="py-24 bg-wood-dark text-wood-cream">
    <div className="container mx-auto px-6 grid lg:grid-cols-3 gap-12">
      <div>
        <h2 id="guides-heading" className="text-4xl md:text-5xl font-serif text-white mb-6">
          Plan your <span className="italic text-gold">project</span>
        </h2>
        <p className="text-wood-cream/80 leading-relaxed">Prices, wood types, plywood grades and practical advice before you visit.</p>
      </div>
      <div className="lg:col-span-2 space-y-12">
        {[
          ...(veneers.length ? [{ heading: 'Veneers in stock in Nagpur', links: veneers }] : []),
          ...GUIDE_GROUPS,
        ].map((group) => (
          <div key={group.heading}>
            <h3 className="text-2xl font-serif text-gold mb-2">{group.heading}</h3>
            <ul className="grid sm:grid-cols-2 gap-x-12">
              {group.links.map(({ path, name }) => (
                <li key={path} className="border-b border-wood-light/20">
                  <a href={path} onClick={spaClick(path)} className="flex justify-between items-center py-4 text-xl font-serif hover:text-gold transition-colors">
                    {name} <ArrowRight className="w-4 h-4 text-gold shrink-0" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  </section>
  );
};

const Footer = () => {
  return (
    <footer className="bg-wood-cream border-t border-wood-light/20 pt-20 pb-10">
      <div className="container mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-16">
          <div className="lg:col-span-2">
            <div className="flex items-center mb-6">
              <img 
                src="https://pub-7357fd3d80834c06ae56c110336d6783.r2.dev/logo/M%20BROS%20VENEERS%20%26%20PLY%20LOGO.PNG" 
                alt="M Bros Veneers Logo" 
                className="h-24 md:h-32 object-contain"
              />
            </div>
            <p className="text-wood-medium max-w-md mb-8 leading-relaxed">
              Nagpur's premier destination for luxury wood veneers. We bring the world's finest timber textures to your doorstep, ensuring every architectural vision is realized with perfection.
            </p>
            <div className="flex gap-4 items-center">
              <a
                href="https://www.instagram.com/mbrosveneers"
                target="_blank"
                rel="noopener noreferrer"
                className="text-wood-dark hover:text-gold transition-colors"
                aria-label="Follow M Bros Veneers on Instagram"
              >
                <Instagram size={24} aria-hidden="true" />
              </a>
              {/* @ts-ignore - Google Preferred Source Button */}
              <div google-add-preferred-source-btn=""></div>
            </div>
          </div>

          <div>
            <h4 className="font-serif text-xl text-wood-dark mb-6">Quick Links</h4>
            <ul className="space-y-4 text-sm text-wood-medium">
              <li><a href="/" className="hover:text-gold transition-colors">Home</a></li>
              <li><a href="/catalogue" className="hover:text-gold transition-colors">Catalogue</a></li>
              <li><a href="#showroom" className="hover:text-gold transition-colors">Showroom</a></li>
              <li><a href="#contact" className="hover:text-gold transition-colors">Contact</a></li>
              <li>
                <a href="/privacy" onClick={(e) => { e.preventDefault(); navigate('/privacy'); }} className="hover:text-gold transition-colors">
                  Privacy Policy
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-serif text-xl text-wood-dark mb-6">Newsletter</h4>
            <p className="text-sm text-wood-medium mb-4">Subscribe to receive updates on new arrivals and special offers.</p>
            <div className="flex gap-2">
              <Input placeholder="Email Address" className="rounded-none border-wood-light/40 bg-white" />
              <Button className="bg-wood-dark text-wood-cream hover:bg-wood-medium rounded-none px-4">
                Join
              </Button>
            </div>
          </div>
        </div>

        <div className="border-t border-wood-light/20 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-xs text-wood-medium uppercase tracking-widest">
            © {new Date().getFullYear()} M Bros Veneers. All Rights Reserved.
          </p>
          <p className="text-xs text-wood-medium uppercase tracking-widest">
            Designed for Luxury
          </p>
        </div>
      </div>
    </footer>
  );
};

const NotFoundPage = () => (
  <div className="min-h-screen bg-wood-dark text-wood-cream font-sans flex items-center">
    <div className="container mx-auto px-6 text-center">
      <span className="text-gold uppercase tracking-[0.4em] text-xs font-bold mb-6 block">404</span>
      <h1 className="text-4xl md:text-6xl font-serif text-white mb-6">Page not found</h1>
      <p className="text-wood-light text-lg font-light mb-10">
        This page doesn't exist or has moved. Our full veneer collection is in the catalogue.
      </p>
      <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
        <a href="/catalogue" className="bg-gold text-wood-dark hover:bg-white transition-all px-10 py-4 text-sm uppercase tracking-widest font-bold">
          Browse the Catalogue
        </a>
        <a href="/" className="text-gold hover:underline">Go to the homepage</a>
      </div>
    </div>
  </div>
);

/** `initialPath` is only passed at build time, when there is no window. */
export default function App({ initialPath }: { initialPath?: string } = {}) {
  const [currentPath, setCurrentPath] = useState(() => initialPath ?? window.location.pathname);

  useEffect(() => {
    const onNavigation = () => {
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener('popstate', onNavigation);
    return () => window.removeEventListener('popstate', onNavigation);
  }, []);

  // First-touch marketing attribution (utm_*, referrer, landing page) --
  // captured once per browser and replayed on whichever enquiry form the
  // visitor eventually submits.
  useEffect(() => {
    captureAttribution();
    initAnalytics();
  }, []);

  const isCatalogue = currentPath === '/catalogue' || currentPath.startsWith('/catalogue/');
  // Any /veneers/<slug> renders the category page; unknown slugs get a 404
  // inside it once the live category list has loaded.
  const isGuide = currentPath in GUIDES;
  const veneerSlug = !isGuide && currentPath.startsWith('/veneers/')
    ? currentPath.split('/veneers/')[1]?.replace(/\/$/, '') || undefined
    : undefined;
  const isVeneerPage = Boolean(veneerSlug);
  // One veneer design, e.g. /veneer/sanddune-engineered-veneer.
  const lotSlug = currentPath.startsWith('/veneer/')
    ? currentPath.slice('/veneer/'.length).replace(/\/$/, '') || undefined
    : undefined;
  const isLegalPage = currentPath in LEGAL_ROUTES;
  const isHome = currentPath === '/';
  // A Design Partner's client-facing project board — see SharedProjectPage.
  // Sets its own title/robots meta, so it opts out of the SEO effect below.
  const shareToken = currentPath.startsWith('/shared/')
    ? currentPath.split('/shared/')[1]?.replace(/\/$/, '') || undefined
    : undefined;
  const isSharedPage = Boolean(shareToken);

  // Keep the head in sync on SPA navigation. Category and veneer pages do this themselves
  // (they wait for live categories); shared boards set their own private head.
  useEffect(() => {
    if (isVeneerPage || lotSlug || isSharedPage) return;
    applyRouteSeo(getRouteSeo(currentPath, getInitialCatalogCategories()));
  }, [currentPath, isVeneerPage, lotSlug, isSharedPage]);

  // GA4 page_view -- sent manually per SPA navigation (see analytics.ts for
  // why). Runs after the title-update effect above so page_title is current.
  useEffect(() => {
    trackPageView(currentPath);
  }, [currentPath]);

  return (
    <div className="min-h-screen selection:bg-gold selection:text-wood-dark">
      {isHome && <Navbar />}
      {isSharedPage && shareToken ? (
        <SharedProjectPage token={shareToken} />
      ) : lotSlug ? (
        <VeneerPage key={lotSlug} slug={lotSlug} />
      ) : isGuide ? (
        <GuidePage key={currentPath} path={currentPath} />
      ) : isCatalogue ? (
        <Catalogue />
      ) : isVeneerPage && veneerSlug ? (
        <VeneerCategoryPage key={veneerSlug} slug={veneerSlug} />
      ) : currentPath === '/privacy' ? (
        <PrivacyPolicyPage />
      ) : currentPath === '/account-deletion' ? (
        <PrivacyChoicesPage />
      ) : currentPath === '/terms' ? (
        <TermsOfUsePage />
      ) : currentPath === '/support' ? (
        <SupportPage />
      ) : !isHome ? (
        <NotFoundPage />
      ) : (
        <>
          <main>
            <Hero />
            <VeneerTypes />
            <Offers />
            <Showroom />
            <ShowroomGallery />
            <CuratedPalettes />
            <GuideLinks />
            <ContactSection />
          </main>
          <Footer />
        </>
      )}
      {(isGuide || isCatalogue || isVeneerPage || lotSlug) && <SiteLinks currentPath={currentPath} />}
    </div>
  );
}
