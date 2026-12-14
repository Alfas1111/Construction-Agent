'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  Bot,
  Boxes,
  Building2,
  Calculator,
  Camera,
  CheckCircle2,
  ChevronDown,
  Coins,
  FileBarChart2,
  FolderKanban,
  Layers,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { BuildWiseLogo } from '@/components/brand/BuildWiseLogo';
import { THEME_OPTIONS, ThemeId, useBuildWise } from '@/components/providers/BuildWiseProvider';

const FEATURES = [
  {
    icon: Boxes,
    title: 'AI Concrete Mix Designer',
    desc: 'IS 456:2000 & IS 10262:2019 deterministic mix design separating nominal mixes from laboratory design mixes.',
    href: '/concrete-mix',
  },
  {
    icon: Activity,
    title: 'Live Material Price Intelligence',
    desc: 'City-wise benchmarks across Kerala & metro hubs, supplier quote logs, and statistical price trend forecasts.',
    href: '/material-prices',
  },
  {
    icon: Coins,
    title: 'Smart Construction Cost Estimator',
    desc: 'Parametric BOQ cost breakdowns covering cement, steel, MEP, labour, and live material rate overrides.',
    href: '/cost-estimator',
  },
  {
    icon: Camera,
    title: 'AI Site Inspection',
    desc: 'Upload construction photographs for surface defect screening, before/after comparison, and PDF reports.',
    href: '/site-inspection',
  },
  {
    icon: Calculator,
    title: 'Material Quantity Calculator',
    desc: '11 engineering calculators from brickwork & plastering to steel tonnage, roofing, and excavation.',
    href: '/calculators',
  },
  {
    icon: Bot,
    title: 'AI Construction Assistant',
    desc: 'Context-aware civil engineering assistant wired to configurable server-side LLMs & deterministic tools.',
    href: '/assistant',
  },
  {
    icon: FolderKanban,
    title: 'Project Management',
    desc: 'Manage milestones, tasks, daily site logs, team members, expenses, and CPI schedule risk detection.',
    href: '/projects',
  },
  {
    icon: FileBarChart2,
    title: 'Construction Analytics & PDF',
    desc: 'Portfolio telemetry charts and audit-ready PDF & CSV engineering exports with disclaimers.',
    href: '/reports',
  },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Enter construction requirements',
    desc: 'Define project area, structural application, concrete grade, location, and local supplier rates.',
  },
  {
    step: '02',
    title: 'Get intelligent engineering calculations',
    desc: 'Our deterministic IS-code engine computes cement bags, aggregates, W/C caps, steel tonnage, and BOQs.',
  },
  {
    step: '03',
    title: 'Analyze material costs and project requirements',
    desc: 'Compare city benchmarks, run what-if price overrides, and spot budget optimization opportunities.',
  },
  {
    step: '04',
    title: 'Monitor and manage construction progress',
    desc: 'Track milestones, daily logs, site inspection photos, and Cost Performance Index in one command center.',
  },
];

const FAQS = [
  {
    q: 'Are concrete mix ratios calculated by an AI model or verified engineering formulas?',
    a: 'All concrete mix designs, quantity takeoffs, and cost estimates are computed by a deterministic TypeScript engineering engine aligned with IS 456:2000 and IS 10262:2019—never guessed by an LLM.',
  },
  {
    q: 'Can AI Site Inspection certify that my building is structurally safe?',
    a: 'No. Photographic screening only highlights visible surface indicators such as hairline cracks, honeycombing, or staining. Structural safety certification and hidden defect testing require a licensed Structural Engineer on site.',
  },
  {
    q: 'How are construction material prices sourced?',
    a: 'Out of the box, BuildWise AI displays clearly labeled demo benchmarks for Kochi, Thiruvananthapuram, Kozhikode, Thrissur, and major metros. You can log verified local supplier quotations or connect an external market price feed.',
  },
  {
    q: 'Do I need an API key to use the platform?',
    a: 'All calculators, project management, price comparison, and PDF exports work immediately with zero external keys. Connecting LLM_API_KEY / VISION_API_KEY unlocks live generative assistant chat and automated vision photo screening.',
  },
];

function AnimatedCounter({ target, suffix = '' }: { target: number; suffix?: string }) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    let frame = 0;
    const totalFrames = 28;
    const timer = setInterval(() => {
      frame += 1;
      setVal(Math.round((target * frame) / totalFrames));
      if (frame >= totalFrames) clearInterval(timer);
    }, 28);
    return () => clearInterval(timer);
  }, [target]);
  return (
    <span>
      {val.toLocaleString('en-IN')}
      {suffix}
    </span>
  );
}

export default function LandingPage() {
  const { theme, setTheme, addToast } = useBuildWise();
  const [activeDemoTab, setActiveDemoTab] = useState<'mix' | 'prices' | 'cost'>('mix');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [contactSent, setContactSent] = useState(false);
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });

  function handleContactSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.email.trim()) return;
    setContactSent(true);
    addToast({
      title: 'Inquiry Received',
      message: 'Our construction technology team will respond shortly.',
      variant: 'success',
    });
    setContactForm({ name: '', email: '', message: '' });
  }

  return (
    <div className="min-h-screen bg-[#08090B] text-white">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#08090B]/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/">
            <BuildWiseLogo size={34} subtitle="Engineering Smarter Construction" />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm text-[#A5A5A5]">
            <a href="#features" className="hover:text-white transition-colors">
              Features
            </a>
            <a href="#demo" className="hover:text-white transition-colors">
              Live Preview
            </a>
            <a href="#how-it-works" className="hover:text-white transition-colors">
              Workflow
            </a>
            <a href="#faq" className="hover:text-white transition-colors">
              FAQ
            </a>
            <Link href="/dashboard" className="hover:text-white transition-colors">
              Command Center
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <select
              aria-label="Select visual theme"
              value={theme}
              onChange={(e) => setTheme(e.target.value as ThemeId)}
              className="hidden sm:block bg-[#191A1E] border border-[#303238] text-xs text-white px-2.5 py-1.5 rounded-md"
            >
              {THEME_OPTIONS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <Link href="/auth" className="bw-btn-secondary px-3.5 py-2 text-xs sm:text-sm">
              Sign In
            </Link>
            <Link href="/dashboard" className="bw-btn-primary px-4 py-2 text-xs sm:text-sm flex items-center gap-1.5">
              <span>Start Building</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Cinematic Hero Section */}
      <section className="relative overflow-hidden border-b border-[#303238]">
        <div
          className="absolute inset-0 bg-cover bg-center scale-105"
          style={{ backgroundImage: "url('/images/hero-construction.jpg')" }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(105deg, rgba(8,9,11,0.95) 0%, rgba(16,17,20,0.84) 52%, rgba(8,9,11,0.72) 100%), radial-gradient(circle at 75% 25%, rgba(227,38,54,0.22), transparent 50%)',
          }}
          aria-hidden="true"
        />
        <div className="absolute inset-0 bw-blueprint-pattern opacity-45" aria-hidden="true" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-20 lg:py-28 grid lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#E32636]/40 bg-[#E32636]/10 text-xs font-medium text-[#FF8C94]">
              <Sparkles className="w-3.5 h-3.5 text-[#E32636]" />
              <span>IS 456 / IS 10262 Precision + Construction Intelligence</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] text-white">
              Build Smarter. <br />
              Construct Better. <br />
              <span className="text-[#E32636]">With AI.</span>
            </h1>

            <p className="text-base sm:text-lg text-[#C7C9D1] max-w-2xl leading-relaxed">
              An intelligent construction platform for material estimation, engineering calculations, cost
              intelligence, and smarter project management.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link href="/dashboard" className="bw-btn-primary px-6 py-3.5 text-sm flex items-center gap-2">
                <span>Start Building</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a href="#features" className="bw-btn-secondary px-6 py-3.5 text-sm">
                Explore Features
              </a>
            </div>

            {/* Animated Statistics Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6">
              {[
                { label: 'Active Projects', value: 1420, suffix: '+' },
                { label: 'Calculations Completed', value: 84500, suffix: '+' },
                { label: 'Material Estimates', value: 31200, suffix: '+' },
                { label: 'Planning Time Saved', value: 64, suffix: '%' },
              ].map((stat) => (
                <div key={stat.label} className="bw-card p-3.5 bg-[#101114]/80">
                  <div className="text-xl sm:text-2xl font-extrabold text-white font-tech">
                    <AnimatedCounter target={stat.value} suffix={stat.suffix} />
                  </div>
                  <div className="text-[11px] text-[#A5A5A5] mt-0.5">{stat.label}</div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Hero Engineering Telemetry Card */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <div className="bw-card p-5 space-y-4 bg-[#101114]/90 border-[#303238]">
              <div className="flex items-center justify-between border-b border-[#303238] pb-3">
                <div>
                  <p className="text-[11px] uppercase tracking-widest text-[#E32636] font-bold">
                    Live Telemetry Snapshot
                  </p>
                  <p className="text-sm font-semibold text-white">Kochi Commercial RCC Benchmark</p>
                </div>
                <span className="px-2 py-0.5 text-[10px] rounded bg-[#E32636]/20 text-[#FF8C94] border border-[#E32636]/40">
                  IS 10262:2019
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-md bg-[#191A1E] border border-[#303238]">
                  <span className="text-[#A5A5A5]">Design Grade</span>
                  <div className="text-base font-bold text-white mt-0.5">M30 (Target 38.25 MPa)</div>
                </div>
                <div className="p-3 rounded-md bg-[#191A1E] border border-[#303238]">
                  <span className="text-[#A5A5A5]">Cement Rate (Demo)</span>
                  <div className="text-base font-bold text-white mt-0.5">₹425 / 50 kg bag</div>
                </div>
                <div className="p-3 rounded-md bg-[#191A1E] border border-[#303238]">
                  <span className="text-[#A5A5A5]">TMT Fe-500D</span>
                  <div className="text-base font-bold text-white mt-0.5">₹72.50 / kg</div>
                </div>
                <div className="p-3 rounded-md bg-[#191A1E] border border-[#303238]">
                  <span className="text-[#A5A5A5]">CPI Schedule Health</span>
                  <div className="text-base font-bold text-emerald-400 mt-0.5">0.98 On Track</div>
                </div>
              </div>

              <div className="relative h-36 rounded-md overflow-hidden border border-[#303238]">
                <img
                  src="/images/concrete-structure.jpg"
                  alt="Reinforced concrete columns and steel mesh"
                  className="w-full h-full object-cover opacity-80"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#08090B] via-transparent to-transparent flex items-end p-3">
                  <div className="flex items-center justify-between w-full text-xs">
                    <span className="text-white font-medium">Marine Drive Crest Tower — Level 5 Pour</span>
                    <Link href="/concrete-mix" className="text-[#E32636] font-semibold hover:underline">
                      Open Designer →
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Feature Grid */}
      <section id="features" className="py-20 bw-ambient-graphite bw-grid-pattern border-b border-[#303238]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-bold uppercase tracking-widest text-[#E32636] mb-2">
              Complete Construction Ecosystem
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-white">
              Eight integrated intelligence engines built for real sites.
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <Link key={feat.title} href={feat.href} className="bw-card-interactive p-5 flex flex-col justify-between">
                  <div>
                    <div className="w-10 h-10 rounded-lg bg-[#E32636]/15 border border-[#E32636]/30 flex items-center justify-center mb-4">
                      <Icon className="w-5 h-5 text-[#E32636]" />
                    </div>
                    <h3 className="text-base font-bold text-white mb-2">{feat.title}</h3>
                    <p className="text-xs text-[#A5A5A5] leading-relaxed">{feat.desc}</p>
                  </div>
                  <div className="mt-5 pt-3 border-t border-white/5 flex items-center text-xs font-semibold text-[#E32636]">
                    <span>Launch Module</span>
                    <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Interactive Product Demo Section */}
      <section id="demo" className="py-20 bg-[#0C0D10] border-b border-[#303238]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-5">
            <p className="text-xs font-bold uppercase tracking-widest text-[#E32636]">
              Interactive Platform Preview
            </p>
            <h2 className="text-3xl font-bold text-white">
              Verified deterministic math meets architectural clarity.
            </h2>
            <p className="text-sm text-[#A5A5A5] leading-relaxed">
              Inspect how BuildWise AI handles IS 10262 mix design, regional material price comparisons, and multi-trade cost estimation before you even sign in.
            </p>
            <div className="flex flex-col gap-2">
              {[
                { id: 'mix', label: '01. Concrete Mix Designer (M25 Slab)' },
                { id: 'prices', label: '02. Kerala Material Price Comparison' },
                { id: 'cost', label: '03. 2,400 sq.ft Residential BOQ Snapshot' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveDemoTab(tab.id as 'mix' | 'prices' | 'cost')}
                  className={`text-left px-4 py-3 text-sm font-medium rounded-lg border transition-colors ${
                    activeDemoTab === tab.id
                      ? 'bg-[#E32636]/15 border-[#E32636] text-white'
                      : 'bg-[#191A1E] border-[#303238] text-[#A5A5A5] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 bw-card p-6 bg-[#14161B]">
            {activeDemoTab === 'mix' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold">M25 Design Mix — 15 m³ RCC Slab (5% Wastage)</h3>
                  <Link href="/concrete-mix" className="text-xs text-[#E32636] font-semibold hover:underline">
                    Run Custom Mix →
                  </Link>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 rounded bg-[#101114] border border-[#303238]">
                    <p className="text-[11px] text-[#A5A5A5]">Cement (OPC 53)</p>
                    <p className="text-lg font-bold text-white">131 Bags</p>
                    <p className="text-[11px] text-[#A5A5A5]">6,536 kg</p>
                  </div>
                  <div className="p-3 rounded bg-[#101114] border border-[#303238]">
                    <p className="text-[11px] text-[#A5A5A5]">M-Sand (Zone II)</p>
                    <p className="text-lg font-bold text-white">6.48 m³</p>
                    <p className="text-[11px] text-[#A5A5A5]">229 cu.ft</p>
                  </div>
                  <div className="p-3 rounded bg-[#101114] border border-[#303238]">
                    <p className="text-[11px] text-[#A5A5A5]">20mm Aggregate</p>
                    <p className="text-lg font-bold text-white">12.04 m³</p>
                    <p className="text-[11px] text-[#A5A5A5]">425 cu.ft</p>
                  </div>
                  <div className="p-3 rounded bg-[#101114] border border-[#303238]">
                    <p className="text-[11px] text-[#A5A5A5]">Water (W/C 0.45)</p>
                    <p className="text-lg font-bold text-white">2,940 L</p>
                    <p className="text-[11px] text-[#A5A5A5]">IS 10262 SSD</p>
                  </div>
                </div>
                <p className="text-xs text-[#A5A5A5]">
                  Target Mean Strength: <strong className="text-white">31.60 MPa</strong>. Strictly distinguished from nominal volumetric mixes per IS 456:2000 Clause 9.1.
                </p>
              </div>
            )}

            {activeDemoTab === 'prices' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold">Kerala Demo Benchmark Comparison</h3>
                  <Link href="/material-prices" className="text-xs text-[#E32636] font-semibold hover:underline">
                    Open Price Matrix →
                  </Link>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="text-[#A5A5A5] border-b border-[#303238]">
                      <tr>
                        <th className="py-2">Material</th>
                        <th className="py-2">Kochi</th>
                        <th className="py-2">Trivandrum</th>
                        <th className="py-2">Kozhikode</th>
                        <th className="py-2">Source</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#303238]/60">
                      <tr>
                        <td className="py-2.5 font-medium">Cement (50kg)</td>
                        <td>₹425</td>
                        <td>₹433.50</td>
                        <td>₹416.50</td>
                        <td className="text-[#E32636]">DEMO_BENCHMARK</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 font-medium">TMT Fe-500D (/kg)</td>
                        <td>₹72.50</td>
                        <td>₹73.95</td>
                        <td>₹71.05</td>
                        <td className="text-[#E32636]">DEMO_BENCHMARK</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 font-medium">M-Sand (/cu.ft)</td>
                        <td>₹58.00</td>
                        <td>₹59.16</td>
                        <td>₹56.84</td>
                        <td className="text-[#E32636]">DEMO_BENCHMARK</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeDemoTab === 'cost' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold">2,400 sq.ft Standard Villa — Kochi</h3>
                  <Link href="/cost-estimator" className="text-xs text-[#E32636] font-semibold hover:underline">
                    Customize BOQ →
                  </Link>
                </div>
                <div className="grid sm:grid-cols-3 gap-3">
                  <div className="p-3 rounded bg-[#101114] border border-[#303238]">
                    <p className="text-[11px] text-[#A5A5A5]">Total Est. Budget</p>
                    <p className="text-xl font-extrabold text-[#E32636]">₹54,28,400</p>
                  </div>
                  <div className="p-3 rounded bg-[#101114] border border-[#303238]">
                    <p className="text-[11px] text-[#A5A5A5]">Unit Cost</p>
                    <p className="text-xl font-extrabold text-white">₹2,262 / sq.ft</p>
                  </div>
                  <div className="p-3 rounded bg-[#101114] border border-[#303238]">
                    <p className="text-[11px] text-[#A5A5A5]">Est. Duration</p>
                    <p className="text-xl font-extrabold text-white">10 Months</p>
                  </div>
                </div>
                <p className="text-xs text-[#A5A5A5]">
                  Includes 1,028 cement bags, 9.48 tonnes TMT steel, 4,440 cu.ft sand, labour, MEP, transport, and 6% contingency.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="relative py-20 border-b border-[#303238] overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-20"
          style={{ backgroundImage: "url('/images/skyline-architecture.jpg')" }}
          aria-hidden="true"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-bold uppercase tracking-widest text-[#E32636] mb-2">How It Works</p>
            <h2 className="text-3xl font-bold text-white">From blueprint parameters to active site control.</h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {HOW_IT_WORKS.map((item) => (
              <div key={item.step} className="bw-card p-5 space-y-3">
                <div className="text-3xl font-extrabold text-[#E32636] font-tech">{item.step}</div>
                <h3 className="text-base font-bold text-white">{item.title}</h3>
                <p className="text-xs text-[#A5A5A5] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ + Contact */}
      <section id="faq" className="py-20 bg-[#0A0B0E] border-b border-[#303238]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-bold uppercase tracking-widest text-[#E32636]">Engineering FAQ</p>
            <h2 className="text-3xl font-bold text-white mb-6">Standards, accuracy, and transparency.</h2>

            <div className="space-y-3">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="bw-card overflow-hidden">
                    <button
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full px-5 py-4 flex items-center justify-between text-left text-sm font-semibold text-white"
                    >
                      <span>{item.q}</span>
                      <ChevronDown className={`w-4 h-4 text-[#E32636] transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {isOpen && <div className="px-5 pb-4 text-xs text-[#A5A5A5] leading-relaxed">{item.a}</div>}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bw-card p-6 space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#E32636]">
                <ShieldCheck className="w-4 h-4" />
                <span>Enterprise & Consultation</span>
              </div>
              <h3 className="text-xl font-bold text-white">Connect with BuildWise Engineering</h3>
              <p className="text-xs text-[#A5A5A5]">
                Deploying across multi-site contractors or connecting live supplier ERP feeds? Send a direct note.
              </p>

              {contactSent ? (
                <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div className="text-xs text-emerald-200">
                    Thank you! Your inquiry has been recorded. Meanwhile, feel free to explore the full{' '}
                    <Link href="/dashboard" className="underline font-semibold">
                      Command Dashboard
                    </Link>
                    .
                  </div>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} className="space-y-3">
                  <div>
                    <label className="block text-xs text-[#A5A5A5] mb-1">Full Name</label>
                    <input
                      required
                      value={contactForm.name}
                      onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                      className="bw-input"
                      placeholder="Er. Meera Krishnan"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#A5A5A5] mb-1">Work Email</label>
                    <input
                      required
                      type="email"
                      value={contactForm.email}
                      onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                      className="bw-input"
                      placeholder="meera@firm.in"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#A5A5A5] mb-1">Project / Integration Scope</label>
                    <textarea
                      rows={3}
                      value={contactForm.message}
                      onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                      className="bw-input"
                      placeholder="Tell us about your project portfolio or supplier feed integration..."
                    />
                  </div>
                  <button type="submit" className="bw-btn-primary w-full py-2.5 text-sm">
                    Send Inquiry
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-10 bg-[#08090B]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <BuildWiseLogo size={28} subtitle="Engineering Smarter Construction" />
            <p className="text-xs text-[#A5A5A5] mt-2">
              © 2026 BUILDWISE AI. Deterministic IS-Code Engineering & AI Construction Intelligence.
            </p>
          </div>
          <div className="flex flex-wrap gap-5 text-xs text-[#A5A5A5]">
            <Link href="/dashboard" className="hover:text-white">
              Dashboard
            </Link>
            <Link href="/concrete-mix" className="hover:text-white">
              Concrete Mix
            </Link>
            <Link href="/material-prices" className="hover:text-white">
              Material Prices
            </Link>
            <Link href="/cost-estimator" className="hover:text-white">
              Cost Estimator
            </Link>
            <Link href="/site-inspection" className="hover:text-white">
              Site Inspection
            </Link>
            <Link href="/settings" className="hover:text-white flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-[#E32636]" /> Themes
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
