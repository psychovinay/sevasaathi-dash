import { Link } from "react-router-dom";
import { ArrowRight, BadgeCheck, Users, UserRound, LayoutGrid, Smartphone, PhoneCall, Search, Handshake, ShieldCheck, Wrench, Briefcase, Navigation, Compass, HeartHandshake } from "lucide-react";
import PublicNavbar from "@/components/layout/PublicNavbar";
import PublicFooter from "@/components/layout/PublicFooter";
import ServiceGrid from "@/components/common/ServiceGrid";
import { IMAGES } from "@/config/assets";
import { PLACEHOLDER_PLATFORM_STATS } from "@/data/placeholders";
import SampleDataBadge from "@/components/common/SampleDataBadge";

const STAT_ICONS = [Users, UserRound, LayoutGrid];

const STEPS = [
  { icon: Compass, title: "Hyperlocal 25 KM Discovery", desc: "Customers and workers connect across precision distances. See genuine travel distance and nearest verified help first." },
  { icon: Users, title: "Proxy-Powered Access", desc: "Skilled workers without smartphones participate via trusted community representatives while retaining their own identity and earnings." },
  { icon: Handshake, title: "Fair Transparent Negotiation", desc: "Agree on rates through transparent offer rounds with zero hidden middlemen commissions. Complete jobs with verified ratings." },
];

function Hero() {
  return (
    <section id="home" className="relative overflow-hidden bg-white" data-testid="landing-hero">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-[1fr_1.05fr] lg:gap-6 lg:px-8 lg:pb-20 lg:pt-14">
        <div className="animate-fade-up">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-sm font-semibold text-blue-700 ring-1 ring-blue-100" data-testid="hero-badge">
            <BadgeCheck className="h-4 w-4" /> Inclusive Local Services Platform
          </span>
          <h1 className="mt-5 text-[40px] font-extrabold leading-[1.08] text-slate-900 sm:text-5xl lg:text-[56px]" data-testid="hero-title">
            Skills Over Smartphones.<br />Opportunities for<br />Everyone.
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-slate-600 sm:text-lg">
            Connect with skilled local tradespeople within 25 KM. Workers without smartphones participate with dignity through trusted proxy representatives.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/register" className="inline-flex h-12 items-center gap-2 rounded-lg bg-blue-600 px-6 text-[15px] font-semibold text-white shadow-md shadow-blue-600/20 transition-colors duration-150 hover:bg-blue-700" data-testid="hero-get-started-button">
              Get Started <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/register/proxy" className="inline-flex h-12 items-center gap-2 rounded-lg border border-purple-200 bg-purple-50 px-5 text-[15px] font-semibold text-purple-700 transition-colors duration-150 hover:bg-purple-100" data-testid="hero-proxy-button">
              <Users className="h-4 w-4" /> Act as a Proxy
            </Link>
            <a href="#how-it-works" className="inline-flex h-12 items-center rounded-lg border border-slate-300 bg-white px-5 text-[15px] font-semibold text-slate-800 transition-colors duration-150 hover:border-blue-300 hover:text-blue-700" data-testid="hero-how-it-works-button">
              How It Works
            </a>
          </div>
          <div className="relative mt-10 inline-flex flex-wrap items-center gap-x-8 gap-y-4 rounded-2xl border border-slate-200/80 bg-white px-6 py-4 shadow-[var(--shadow-card)]" data-testid="hero-stats">
            {PLACEHOLDER_PLATFORM_STATS.map((s, i) => {
              const Icon = STAT_ICONS[i];
              return (
                <div key={s.label} className="flex items-center gap-2.5">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-blue-600"><Icon className="h-[18px] w-[18px]" /></span>
                  <div>
                    <p className="text-lg font-bold leading-tight text-slate-900">{s.value}</p>
                    <p className="text-xs text-slate-500">{s.label}</p>
                  </div>
                </div>
              );
            })}
            <SampleDataBadge label="Platform Metrics" className="absolute -top-2.5 right-4 bg-amber-50" />
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[640px] lg:max-w-none">
          <div className="absolute inset-x-[6%] bottom-0 top-[8%] rounded-[48%_52%_10%_10%/60%_60%_8%_8%] bg-gradient-to-b from-blue-100 to-blue-50" aria-hidden="true" />
          <div className="absolute right-[4%] top-[2%] h-24 w-24 rounded-full bg-sky-100/80" aria-hidden="true" />
          <img
            src={IMAGES.heroWorkers}
            alt="A housekeeper, a technician in a hard hat and a senior carpenter — SevaSaathi service partners"
            className="relative z-10 w-full mix-blend-multiply [filter:brightness(1.05)]"
            data-testid="hero-image"
          />
          <div className="absolute bottom-6 left-2 z-20 hidden items-center gap-2.5 rounded-xl border border-slate-200 bg-white/95 px-3.5 py-2.5 shadow-lg sm:flex">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><ShieldCheck className="h-5 w-5" /></span>
            <div>
              <p className="text-sm font-semibold text-slate-900">Verified workers</p>
              <p className="text-xs text-slate-500">ID-checked & community rated</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Services() {
  return (
    <section id="services" className="scroll-mt-20 py-16 sm:py-20" data-testid="landing-services">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-2xl">
          <p className="text-sm font-semibold text-blue-600">Services</p>
          <h2 className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl">Everyday help, from people nearby</h2>
          <p className="mt-3 text-slate-600">From daily housekeeping to urgent repairs — skilled local workers across your neighbourhood.</p>
        </div>
        <ServiceGrid variant="detailed" />
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20 bg-white py-16 sm:py-20" data-testid="landing-how-it-works">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-2xl">
          <p className="text-sm font-semibold text-blue-600">How It Works</p>
          <h2 className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl">Three simple steps</h2>
        </div>
        <ol className="grid gap-5 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="relative rounded-2xl border border-slate-200/80 bg-slate-50/60 p-6" data-testid={`how-step-${i + 1}`}>
              <div className="flex items-center justify-between">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-600/20"><s.icon className="h-6 w-6" /></span>
                <span className="text-4xl font-extrabold text-slate-200">0{i + 1}</span>
              </div>
              <h3 className="mt-5 text-lg font-bold text-slate-900">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.desc}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function ProxyAndLocationFeatures() {
  return (
    <section className="bg-slate-50 py-16 sm:py-24 border-y border-slate-200" data-testid="proxy-location-features">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-800">
            Differentiating Innovations
          </span>
          <h2 className="mt-3 text-3xl font-extrabold text-slate-900 sm:text-4xl">
            Bridging the Digital Divide with Genuine Proximity
          </h2>
          <p className="mt-3 text-base text-slate-600 sm:text-lg">
            "Skills over smartphones. Opportunities for everyone." — SevaSaathi ensures that lack of a mobile app never locks an artisan or technician out of their local economy.
          </p>
        </div>

        <div className="mt-14 grid gap-8 md:grid-cols-2">
          {/* Feature 1: Proxy-Powered Access */}
          <div className="rounded-3xl border border-purple-200/80 bg-white p-8 shadow-sm relative overflow-hidden">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-100 text-purple-700 mb-6">
              <Users className="h-6 w-6" />
            </div>
            <h3 className="text-xl font-bold text-slate-900">1. Proxy-Powered Access</h3>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-purple-700">
              Representative Management for Workers Without Smartphones
            </p>
            <p className="mt-4 text-sm leading-relaxed text-slate-600">
              Over 40% of micro-contractors and skilled laborers in urban clusters use basic feature phones or shared family devices. Through SevaSaathi's verified Proxy architecture:
            </p>
            <ul className="mt-5 space-y-3 text-sm text-slate-700">
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="h-5 w-5 text-purple-600 shrink-0 mt-0.5" />
                <span><strong>Worker Owns Identity:</strong> The profile, star ratings, and job records belong exclusively to the actual worker, not the representative.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="h-5 w-5 text-purple-600 shrink-0 mt-0.5" />
                <span><strong>Recorded Worker Consent:</strong> Formal verbal or written consent is audited before an administrator reviews and approves representation.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="h-5 w-5 text-purple-600 shrink-0 mt-0.5" />
                <span><strong>Dedicated Representative Dashboard:</strong> Proxies update availability, negotiate fair rates, and record genuine job completions.</span>
              </li>
            </ul>
            <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500">Zero smartphone required for the artisan</span>
              <Link to="/register/proxy" className="text-xs font-bold text-purple-700 hover:text-purple-800 inline-flex items-center gap-1">
                Register as Representative →
              </Link>
            </div>
          </div>

          {/* Feature 2: Hyperlocal 25 KM Radius Discovery */}
          <div className="rounded-3xl border border-blue-200/80 bg-white p-8 shadow-sm relative overflow-hidden">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-700 mb-6">
              <Compass className="h-6 w-6" />
            </div>
            <h3 className="text-xl font-bold text-slate-900">2. Hyperlocal 25 KM Job Discovery</h3>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-blue-700">
              Accurate Distance-Sorted Geospatial Matching
            </p>
            <p className="mt-4 text-sm leading-relaxed text-slate-600">
              Local service work requires fast travel, minimal transit costs, and prompt arrivals. Our platform eliminates arbitrary city-wide listings in favor of accurate proximity:
            </p>
            <ul className="mt-5 space-y-3 text-sm text-slate-700">
              <li className="flex items-start gap-2.5">
                <Navigation className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                <span><strong>Precision Geocoding & GPS:</strong> Coordinates are derived from browser geolocation or offline local PIN and locality indexes across Mumbai, Thane, Kalyan & Dombivli.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Navigation className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                <span><strong>Default 25 KM Radius:</strong> Customers only see workers within 25 KM by default, sorted nearest-distance first using Haversine calculation.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Navigation className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                <span><strong>Expandable Boundary:</strong> If fewer nearby specialists are online, one tap expands search to 100 KM without leaving the screen.</span>
              </li>
            </ul>
            <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500">Live distance calculated on every card</span>
              <Link to="/customer/find-workers" className="text-xs font-bold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1">
                Explore Nearby Workers →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function About() {
  return (
    <section id="about" className="scroll-mt-20 py-16 sm:py-20" data-testid="landing-about">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_1.2fr] lg:px-8">
        <div>
          <p className="text-sm font-semibold text-blue-600">About SevaSaathi</p>
          <h2 className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl">Built for every worker, not just smartphone users</h2>
          <p className="mt-4 leading-relaxed text-slate-600">
            Many skilled workers use basic keypad phones. SevaSaathi reaches them through voice calls in their own language, so they can
            accept work with a single key press — while customers enjoy a modern app experience.
          </p>
        </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-card)]">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><Smartphone className="h-5 w-5" /></span>
              <h3 className="mt-4 font-bold text-slate-900">Smartphone workers</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">See job requests, negotiate and track earnings in the app.</p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-card)]">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-purple-50 text-purple-700"><Users className="h-5 w-5" /></span>
              <h3 className="mt-4 font-bold text-slate-900">Proxy-managed workers</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">Trusted community representatives manage app bookings on their behalf.</p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-card)]">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><PhoneCall className="h-5 w-5" /></span>
              <h3 className="mt-4 font-bold text-slate-900">Basic phone workers</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">Receive job offers by voice call and reply using the keypad.</p>
            </div>
          </div>
      </div>
    </section>
  );
}

function GetStarted() {
  return (
    <section id="get-started" className="scroll-mt-20 pb-20" data-testid="landing-get-started">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-blue-600 px-6 py-10 text-white sm:px-10 lg:py-12">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-lg">
              <h2 className="text-3xl font-bold">Get started with SevaSaathi</h2>
              <p className="mt-2 text-blue-100">Create a free account in under a minute — as a customer or as a worker.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <Link to="/register?role=customer" className="group flex items-center gap-3 rounded-2xl bg-white p-4 text-slate-900 transition-shadow duration-200 hover:shadow-xl" data-testid="get-started-customer-link">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><Wrench className="h-5 w-5" /></span>
                <span className="flex-1">
                  <span className="block font-semibold">I need a service</span>
                  <span className="block text-xs text-slate-500">Sign up as customer</span>
                </span>
                <ArrowRight className="h-4 w-4 text-blue-600 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
              <Link to="/register?role=worker" className="group flex items-center gap-3 rounded-2xl bg-white p-4 text-slate-900 transition-shadow duration-200 hover:shadow-xl" data-testid="get-started-worker-link">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><Briefcase className="h-5 w-5" /></span>
                <span className="flex-1">
                  <span className="block font-semibold">Looking for work</span>
                  <span className="block text-xs text-slate-500">Sign up as worker</span>
                </span>
                <ArrowRight className="h-4 w-4 text-blue-600 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
              <Link to="/register/proxy" className="group flex items-center gap-3 rounded-2xl bg-white p-4 text-slate-900 transition-shadow duration-200 hover:shadow-xl" data-testid="get-started-proxy-link">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-purple-50 text-purple-700"><Users className="h-5 w-5" /></span>
                <span className="flex-1">
                  <span className="block font-semibold">Trusted Proxy</span>
                  <span className="block text-xs text-slate-500">Represent workers</span>
                </span>
                <ArrowRight className="h-4 w-4 text-purple-600 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Landing() {
  return (
    <div className="min-h-screen bg-slate-50" data-testid="landing-page">
      <PublicNavbar />
      <main>
        <Hero />
        <Services />
        <HowItWorks />
        <ProxyAndLocationFeatures />
        <About />
        <GetStarted />
      </main>
      <PublicFooter />
    </div>
  );
}
