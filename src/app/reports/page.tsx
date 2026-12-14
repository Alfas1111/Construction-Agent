'use client';

import React, { useEffect, useState } from 'react';
import { FileBarChart2, FileDown, FileSpreadsheet } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useBuildWise } from '@/components/providers/BuildWiseProvider';
import { downloadBuildWisePdf, downloadCsv } from '@/lib/reports/export-pdf';

interface ReportSources {
  concrete: Array<{ id: string; title: string; grade: string; volume_m3: number; result_json: string; created_at: string }>;
  quantities: Array<{ id: string; calculator_type: string; title: string; result_json: string; created_at: string }>;
  estimates: Array<{ id: string; title: string; location: string; built_up_area_sqft: number; total_budget_inr: number; result_json: string; created_at: string }>;
  inspections: Array<{ id: string; title: string; defect_category: string; severity: string; confidence_score: number; observations: string; recommended_next_inspection: string; created_at: string }>;
  projects: Array<{ id: string; name: string; location: string; status: string; budget_inr: number; spent_inr: number; progress_percent: number }>;
}

export default function ReportsPage() {
  const { authenticated, addToast } = useBuildWise();
  const [sources, setSources] = useState<ReportSources | null>(null);

  useEffect(() => {
    if (!authenticated) return;
    fetch('/api/reports')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.sources) setSources(d.sources);
      });
  }, [authenticated]);

  function exportPortfolioPdf() {
    if (!sources) return;
    downloadBuildWisePdf({
      title: 'Portfolio Progress & Expense Analysis Report',
      subtitle: `${sources.projects.length} Active Construction Projects`,
      fileName: 'buildwise-portfolio-report.pdf',
      sections: [],
      table: {
        head: ['Project', 'Location', 'Status', 'Progress', 'Budget (INR)', 'Spent (INR)'],
        body: sources.projects.map((p) => [
          p.name,
          p.location,
          p.status,
          `${p.progress_percent}%`,
          p.budget_inr.toLocaleString('en-IN'),
          p.spent_inr.toLocaleString('en-IN'),
        ]),
      },
    });
    addToast({ title: 'Portfolio PDF Downloaded', variant: 'success' });
  }

  function exportPortfolioCsv() {
    if (!sources) return;
    downloadCsv(
      'buildwise-projects-export.csv',
      ['Project', 'Location', 'Status', 'Progress %', 'Budget INR', 'Spent INR'],
      sources.projects.map((p) => [p.name, p.location, p.status, p.progress_percent, p.budget_inr, p.spent_inr])
    );
    addToast({ title: 'Portfolio CSV Downloaded', variant: 'success' });
  }

  function exportMarketCsv() {
    fetch('/api/materials?city=Kochi')
      .then((r) => r.json())
      .then((d) => {
        downloadCsv(
          'buildwise-kochi-material-prices.csv',
          ['Material', 'Category', 'Unit', 'Current Price INR', 'Previous Price INR', 'Change %', 'Supplier', 'Source'],
          (d.materials || []).map((m: Record<string, string | number>) => [
            m.name,
            m.category,
            m.unit,
            m.current_price,
            m.previous_price,
            m.pctChange,
            m.supplier_name,
            m.source_type,
          ])
        );
        addToast({ title: 'Material Prices CSV Downloaded', variant: 'success' });
      });
  }

  return (
    <AppShell
      title="Reports & Export Center"
      subtitle="Generate branded PDF engineering reports and CSV datasets"
    >
      <div className="space-y-6">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="bw-card p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <FileBarChart2 className="w-4 h-4 text-[#E32636]" />
              <span>Project Progress & Expense Report</span>
            </div>
            <p className="text-xs text-[#A5A5A5]">
              Full summary of portfolio budgets, expenditure drawdowns, and completion milestones.
            </p>
            <div className="flex gap-2">
              <button
                onClick={exportPortfolioPdf}
                disabled={!sources || sources.projects.length === 0}
                className="bw-btn-primary px-3 py-2 text-xs flex items-center gap-1.5"
              >
                <FileDown className="w-3.5 h-3.5" /> PDF
              </button>
              <button
                onClick={exportPortfolioCsv}
                disabled={!sources || sources.projects.length === 0}
                className="bw-btn-secondary px-3 py-2 text-xs flex items-center gap-1.5"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-[#E32636]" /> CSV
              </button>
            </div>
          </div>

          <div className="bw-card p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <FileSpreadsheet className="w-4 h-4 text-[#E32636]" />
              <span>Market Price Comparison Sheet</span>
            </div>
            <p className="text-xs text-[#A5A5A5]">
              Download all 12 construction material rates, percentage deltas, and quotation sources.
            </p>
            <button onClick={exportMarketCsv} className="bw-btn-secondary px-3 py-2 text-xs flex items-center gap-1.5">
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#E32636]" /> Download CSV
            </button>
          </div>
        </div>

        {sources && (
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bw-card p-5 space-y-3">
              <h2 className="text-sm font-bold text-white">Saved Concrete Mix Reports ({sources.concrete.length})</h2>
              {sources.concrete.length === 0 ? (
                <p className="text-xs text-[#A5A5A5]">Save a concrete mix calculation to generate PDF reports here.</p>
              ) : (
                sources.concrete.map((c) => (
                  <div key={c.id} className="p-3 rounded bg-[#101114] border border-[#303238] flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-white">{c.title}</p>
                      <p className="text-[#A5A5A5]">{c.grade} • {c.volume_m3} m³</p>
                    </div>
                    <button
                      onClick={() => {
                        const r = JSON.parse(c.result_json);
                        downloadBuildWisePdf({
                          title: `Concrete Mix — ${c.title}`,
                          subtitle: r.methodologyLabel,
                          fileName: `concrete-${c.id}.pdf`,
                          sections: [
                            {
                              heading: 'Batch Totals',
                              rows: [
                                ['Cement Bags', `${r.totals.cementBags} bags`],
                                ['Sand', `${r.totals.sandM3} m³`],
                                ['Aggregate', `${r.totals.aggregateM3} m³`],
                                ['Water', `${r.totals.waterLitres} L`],
                              ],
                            },
                          ],
                          disclaimer: r.engineeringDisclaimer,
                        });
                      }}
                      className="bw-btn-secondary px-2.5 py-1.5 text-xs flex items-center gap-1"
                    >
                      <FileDown className="w-3.5 h-3.5 text-[#E32636]" /> PDF
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="bw-card p-5 space-y-3">
              <h2 className="text-sm font-bold text-white">Saved Cost Estimates ({sources.estimates.length})</h2>
              {sources.estimates.length === 0 ? (
                <p className="text-xs text-[#A5A5A5]">Save a construction cost estimate to export BOQ reports here.</p>
              ) : (
                sources.estimates.map((e) => (
                  <div key={e.id} className="p-3 rounded bg-[#101114] border border-[#303238] flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-white">{e.title}</p>
                      <p className="text-[#A5A5A5]">₹{e.total_budget_inr.toLocaleString('en-IN')}</p>
                    </div>
                    <button
                      onClick={() => {
                        const r = JSON.parse(e.result_json);
                        downloadBuildWisePdf({
                          title: `Construction Cost Estimate — ${e.title}`,
                          subtitle: `${e.location} | ${e.built_up_area_sqft} sq.ft`,
                          fileName: `estimate-${e.id}.pdf`,
                          sections: [],
                          table: {
                            head: ['Component', 'Scope', 'Amount INR', 'Share %'],
                            body: r.breakdown.map((b: Record<string, string | number>) => [
                              b.label,
                              b.quantityLabel,
                              b.amountInr,
                              `${b.percentage}%`,
                            ]),
                          },
                        });
                      }}
                      className="bw-btn-secondary px-2.5 py-1.5 text-xs flex items-center gap-1"
                    >
                      <FileDown className="w-3.5 h-3.5 text-[#E32636]" /> PDF
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
