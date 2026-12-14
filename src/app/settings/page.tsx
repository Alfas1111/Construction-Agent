'use client';

import React from 'react';
import { CheckCircle2, Cpu, Palette, Sliders } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { THEME_OPTIONS, ThemeId, useBuildWise } from '@/components/providers/BuildWiseProvider';

const ADVANCED_CAPABILITIES = [
  { name: '1. AI Material Recommendation', status: 'Deterministic Active', module: 'Analytics / Assistant' },
  { name: '2. Construction Budget Optimizer', status: 'Deterministic Active', module: 'Cost Estimator' },
  { name: '3. Material Price Forecasting', status: 'Statistical OLS Active', module: 'Material Prices' },
  { name: '4. Construction Waste Estimator', status: 'Deterministic Active', module: 'Calculators / Mix' },
  { name: '5. AI Project Risk Detection', status: 'CPI & Task Engine Active', module: 'Projects / Dashboard' },
  { name: '6. Construction Schedule Prediction', status: 'Parametric Active', module: 'Cost Estimator' },
  { name: '7. Supplier Comparison', status: 'Live DB Active', module: 'Suppliers' },
  { name: '8. Automated Construction Reports', status: 'PDF & CSV Active', module: 'Reports' },
  { name: '9. Voice Construction Assistant', status: 'Browser Web Speech', module: 'AI Assistant' },
  { name: '10. AI Construction Knowledge Base', status: 'Requires LLM_API_KEY', module: 'AI Assistant' },
  { name: '11. Material Purchase Planning', status: 'Deterministic Active', module: 'Cost & Mix' },
  { name: '12. Project Expense Analysis', status: 'Live DB Active', module: 'Projects / Dashboard' },
];

export default function SettingsPage() {
  const { theme, setTheme, unitSystem, setUnitSystem, aiStatus, authenticated, addToast } = useBuildWise();

  function handleUnitChange(next: 'metric' | 'imperial') {
    setUnitSystem(next);
    if (authenticated) {
      fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preferredUnitSystem: next }),
      }).catch(() => {});
    }
    addToast({ title: `Unit preference set to ${next}`, variant: 'info' });
  }

  return (
    <AppShell title="Platform Settings" subtitle="Theme switcher, engineering units, and AI integration status">
      <div className="space-y-6 max-w-6xl">
        {/* 4-Theme Selector */}
        <section className="bw-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Palette className="w-5 h-5 text-[#E32636]" />
            <div>
              <h2 className="text-base font-bold text-white">Visual Theme System (4 Architectural Variations)</h2>
              <p className="text-xs text-[#A5A5A5]">
                Switching themes updates surfaces, borders, corner geometry, sidebar density, and accent contrast globally.
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {THEME_OPTIONS.map((opt) => {
              const active = theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setTheme(opt.id as ThemeId);
                    addToast({ title: `Theme: ${opt.name}`, variant: 'success' });
                  }}
                  className={`text-left p-4 border transition-all flex flex-col justify-between gap-3 ${
                    active ? 'border-[#E32636] bg-[#E32636]/15' : 'border-[#303238] bg-[#101114] hover:border-white/30'
                  }`}
                  style={{ borderRadius: 'var(--bw-radius-sm)' }}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white/10 text-white">
                        {opt.badge}
                      </span>
                      {active && <CheckCircle2 className="w-4 h-4 text-[#E32636]" />}
                    </div>
                    <h3 className="text-sm font-bold text-white">{opt.name}</h3>
                    <p className="text-xs text-[#A5A5A5] mt-1">{opt.description}</p>
                  </div>
                  <div className="flex gap-1.5 pt-2">
                    <span className="w-4 h-4 rounded-xs bg-[#101114] border border-white/20" />
                    <span className="w-4 h-4 rounded-xs bg-[#191A1E] border border-white/20" />
                    <span className="w-4 h-4 rounded-xs bg-[#E32636]" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Units & Server Integration Status */}
        <div className="grid lg:grid-cols-2 gap-6">
          <section className="bw-card p-6 space-y-4">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[#E32636]" /> Engineering Measurement Preferences
            </h2>
            <div className="flex gap-3">
              <button
                onClick={() => handleUnitChange('metric')}
                className={`flex-1 py-2.5 text-xs font-semibold rounded border ${
                  unitSystem === 'metric'
                    ? 'bg-[#E32636] border-[#E32636] text-white'
                    : 'bg-[#101114] border-[#303238] text-[#A5A5A5]'
                }`}
              >
                Metric (m, mm, m³, kg)
              </button>
              <button
                onClick={() => handleUnitChange('imperial')}
                className={`flex-1 py-2.5 text-xs font-semibold rounded border ${
                  unitSystem === 'imperial'
                    ? 'bg-[#E32636] border-[#E32636] text-white'
                    : 'bg-[#101114] border-[#303238] text-[#A5A5A5]'
                }`}
              >
                Imperial (ft, in, cu.ft)
              </button>
            </div>
          </section>

          <section className="bw-card p-6 space-y-3">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[#E32636]" /> Server-Side AI & Feed Integrations
            </h2>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between p-2.5 rounded bg-[#101114] border border-[#303238]">
                <span className="text-[#A5A5A5]">Conversational LLM (`LLM_API_KEY`)</span>
                <span className={aiStatus.llmConfigured ? 'text-emerald-400 font-semibold' : 'text-amber-300 font-semibold'}>
                  {aiStatus.llmConfigured ? `Configured (${aiStatus.provider})` : 'Awaiting Server Env Key'}
                </span>
              </div>
              <div className="flex justify-between p-2.5 rounded bg-[#101114] border border-[#303238]">
                <span className="text-[#A5A5A5]">Vision Site Inspection (`VISION_API_KEY`)</span>
                <span className={aiStatus.visionConfigured ? 'text-emerald-400 font-semibold' : 'text-amber-300 font-semibold'}>
                  {aiStatus.visionConfigured ? `Configured (${aiStatus.visionModel})` : 'Awaiting Server Env Key'}
                </span>
              </div>
            </div>
          </section>
        </div>

        {/* 12 Advanced AI Capabilities Matrix */}
        <section className="bw-card p-6 space-y-4">
          <h2 className="text-sm font-bold text-white">Intelligence Capabilities Readiness Matrix</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {ADVANCED_CAPABILITIES.map((cap) => (
              <div key={cap.name} className="p-3 rounded bg-[#101114] border border-[#303238] flex flex-col justify-between gap-1">
                <span className="font-semibold text-white">{cap.name}</span>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#A5A5A5]">{cap.module}</span>
                  <span className={cap.status.includes('Requires') ? 'text-amber-300' : 'text-emerald-400'}>
                    {cap.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
