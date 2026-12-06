import { Link } from "react-router-dom";
import { ArrowRight, BadgeCheck, Users, UserRound, LayoutGrid, Smartphone, PhoneCall, Search, Handshake, ShieldCheck, Wrench, Briefcase } from "lucide-react";
import PreviewSwitcher from "@/components/layout/PreviewSwitcher";
import PublicNavbar from "@/components/layout/PublicNavbar";
import PublicFooter from "@/components/layout/PublicFooter";
import ServiceGrid from "@/components/common/ServiceGrid";
import { IMAGES } from "@/config/assets";
import { PLACEHOLDER_PLATFORM_STATS } from "@/data/placeholders";
import SampleDataBadge from "@/components/common/SampleDataBadge";

const STAT_ICONS = [Users, UserRound, LayoutGrid];

const STEPS = [
  { icon: Search, title: "Tell us what you need", desc: "Pick a service and your area online, or call our helpline from any phone." },
  { icon: PhoneCall, title: "Nearby workers are notified", desc: "Smartphone workers get an app alert; basic-phone workers get a voice call in their language." },
  { icon: Handshake, title: "Agree a fair price", desc: "Workers accept or suggest a price. You confirm, and verified help arrives at your door." },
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
            Find Local Help.<br />Create More<br />Opportunities.
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-slate-600 sm:text-lg">
            Connect with trusted local service providers or find job opportunities — with or without a smartphone.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#get-started" className="inline-flex h-12 items-center gap-2 rounded-lg bg-blue-600 px-6 text-[15px] font-semibold text-white shadow-md shadow-blue-600/20 transition-colors duration-150 hover:bg-blue-700" data-testid="hero-get-started-button">
              Get Started <ArrowRight className="h-4 w-4" />
            </a>
            <a href="#how-it-works" className="inline-flex h-12 items-center rounded-lg border border-slate-300 bg-white px-6 text-[15px] font-semibold text-slate-800 transition-colors duration-150 hover:border-blue-300 hover:text-blue-700" data-testid="hero-how-it-works-button">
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
            <SampleDataBadge label="Target figures" className="absolute -top-2.5 right-4 bg-amber-50" />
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
    <section id="services" className="scroll-mt-28 py-16 sm:py-20" data-testid="landing-services">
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
    <section id="how-it-works" className="scroll-mt-28 bg-white py-16 sm:py-20" data-testid="landing-how-it-works">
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

function About() {
  return (
    <section id="about" className="scroll-mt-28 py-16 sm:py-20" data-testid="landing-about">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_1.2fr] lg:px-8">
        <div>
          <p className="text-sm font-semibold text-blue-600">About SevaSaathi</p>
          <h2 className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl">Built for every worker, not just smartphone users</h2>
          <p className="mt-4 leading-relaxed text-slate-600">
            Many skilled workers use basic keypad phones. SevaSaathi reaches them through voice calls in their own language, so they can
            accept work with a single key press — while customers enjoy a modern app experience.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-card)]">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><Smartphone className="h-5 w-5" /></span>
            <h3 className="mt-4 font-bold text-slate-900">Smartphone workers</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">See job requests, negotiate and track earnings in the app.</p>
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
    <section id="get-started" className="scroll-mt-28 pb-20" data-testid="landing-get-started">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-blue-600 px-6 py-10 text-white sm:px-10 lg:py-12">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-lg">
              <h2 className="text-3xl font-bold">Get started with SevaSaathi</h2>
              <p className="mt-2 text-blue-100">Sign-up opens in Phase 2. For now, preview the experience for each role.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Link to="/customer" className="group flex items-center gap-3 rounded-2xl bg-white p-4 text-slate-900 transition-shadow duration-200 hover:shadow-xl" data-testid="get-started-customer-link">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><Wrench className="h-5 w-5" /></span>
                <span className="flex-1">
                  <span className="block font-semibold">I need a service</span>
                  <span className="block text-xs text-slate-500">Preview customer dashboard</span>
                </span>
                <ArrowRight className="h-4 w-4 text-blue-600 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
              <Link to="/worker" className="group flex items-center gap-3 rounded-2xl bg-white p-4 text-slate-900 transition-shadow duration-200 hover:shadow-xl" data-testid="get-started-worker-link">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><Briefcase className="h-5 w-5" /></span>
                <span className="flex-1">
                  <span className="block font-semibold">I'm looking for work</span>
                  <span className="block text-xs text-slate-500">Preview worker dashboard</span>
                </span>
                <ArrowRight className="h-4 w-4 text-blue-600 transition-transform duration-200 group-hover:translate-x-0.5" />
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
      <PreviewSwitcher />
      <PublicNavbar />
      <main>
        <Hero />
        <Services />
        <HowItWorks />
        <About />
        <GetStarted />
      </main>
      <PublicFooter />
    </div>
  );
}
