'use client';

import React, { useEffect, useState } from 'react';
import { Camera, FileDown, History, ShieldAlert, Sparkles, Upload } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useBuildWise } from '@/components/providers/BuildWiseProvider';
import { downloadBuildWisePdf } from '@/lib/reports/export-pdf';

interface InspectionRecord {
  id: string;
  project_id: string | null;
  project_name?: string | null;
  title: string;
  image_url: string;
  comparison_image_url: string;
  analysis_mode: string;
  defect_category: string;
  severity: string;
  confidence_score: number;
  observations: string;
  recommended_next_inspection: string;
  created_at: string;
}

export default function SiteInspectionPage() {
  const { authenticated, aiStatus, addToast } = useBuildWise();
  const [inspections, setInspections] = useState<InspectionRecord[]>([]);
  const [projects, setProjects] = useState<Array<{ id: string; name: string }>>([]);
  const [selected, setSelected] = useState<InspectionRecord | null>(null);
  const [compareSlider, setCompareSlider] = useState(50);

  // Upload & analysis form
  const [title, setTitle] = useState('');
  const [projectId, setProjectId] = useState('');
  const [notes, setNotes] = useState('');
  const [manualCategory, setManualCategory] = useState('Surface Honeycombing / Hairline Crack');
  const [manualSeverity, setManualSeverity] = useState<'LOW' | 'MODERATE' | 'HIGH' | 'UNVERIFIED'>('MODERATE');
  const [primaryImageUrl, setPrimaryImageUrl] = useState('/images/site-inspection-sample.jpg');
  const [comparisonImageUrl, setComparisonImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);

  async function loadData() {
    if (!authenticated) return;
    const [inspRes, projRes] = await Promise.all([fetch('/api/site-inspection'), fetch('/api/projects')]);
    if (inspRes.ok) {
      const d = await inspRes.json();
      setInspections(d.inspections || []);
      if (d.inspections?.[0]) setSelected(d.inspections[0]);
    }
    if (projRes.ok) {
      const p = await projRes.json();
      setProjects(p.projects || []);
    }
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authenticated]);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>, target: 'primary' | 'comparison') {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    if (!authenticated) {
      addToast({ title: 'Sign in required', message: 'Sign in to upload site photos.', variant: 'error' });
      return;
    }

    setUploading(true);
    try {
      for (let i = 0; i < files.length; i++) {
        const fd = new FormData();
        fd.append('file', files[i]);
        if (projectId) fd.append('projectId', projectId);
        const res = await fetch('/api/uploads', { method: 'POST', body: fd });
        const d = await res.json();
        if (!res.ok) {
          addToast({ title: 'Upload Rejected', message: d.error, variant: 'error' });
          return;
        }
        if (target === 'comparison' || (i === 1 && files.length > 1)) {
          setComparisonImageUrl(d.url);
        } else {
          setPrimaryImageUrl(d.url);
        }
      }
      addToast({ title: 'Site Photo Uploaded', message: 'Validated & stored securely.', variant: 'success' });
    } finally {
      setUploading(false);
    }
  }

  async function runInspection(e: React.FormEvent) {
    e.preventDefault();
    if (!authenticated) {
      addToast({ title: 'Sign in required', message: 'Sign in to run and save site inspections.', variant: 'error' });
      return;
    }
    setAnalyzing(true);
    try {
      const res = await fetch('/api/site-inspection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title || 'Concrete Surface Inspection',
          projectId: projectId || null,
          imageUrl: primaryImageUrl,
          comparisonImageUrl,
          notes,
          manualCategory,
          manualSeverity,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        addToast({ title: 'Inspection Failed', message: d.error, variant: 'error' });
        return;
      }
      addToast({ title: 'Inspection Recorded', variant: 'success' });
      setTitle('');
      setNotes('');
      await loadData();
      setSelected(d.inspection);
    } finally {
      setAnalyzing(false);
    }
  }

  function exportInspectionPdf() {
    if (!selected) return;
    downloadBuildWisePdf({
      title: `Site Inspection Report — ${selected.title}`,
      subtitle: `Analysis Mode: ${selected.analysis_mode} | Recorded: ${selected.created_at}`,
      projectName: selected.project_name || undefined,
      fileName: `buildwise-inspection-${selected.id}.pdf`,
      sections: [
        {
          heading: 'Visual Screening Summary',
          rows: [
            ['Defect Category', selected.defect_category],
            ['Severity Rating', selected.severity],
            ['AI Confidence Score', selected.confidence_score > 0 ? `${Math.round(selected.confidence_score * 100)}%` : 'N/A (Awaiting Vision API)'],
            ['Observations', selected.observations],
            ['Recommended Next Inspection', selected.recommended_next_inspection],
          ],
        },
      ],
      disclaimer:
        'SITE INSPECTION SAFETY LIMITATION: Automated or photographic screening inspects visible surface patterns only. It CANNOT detect hidden internal structural defects, rebar corrosion inside concrete, or certify structural safety. A licensed Civil/Structural Engineer must physically verify moderate or severe findings.',
    });
  }

  return (
    <AppShell
      title="AI Construction Site Inspector"
      subtitle="Photographic surface defect screening, before-and-after comparison, and inspection logs"
    >
      <div className="space-y-6">
        {/* Mandatory Safety & Vision Status Banner */}
        <div className="bw-card p-4 border-l-4 border-l-[#E32636] flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3 text-xs max-w-3xl">
            <ShieldAlert className="w-5 h-5 text-[#E32636] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-white">
                Engineering Safety Limitation & Vision Model Status:{' '}
                <span className={aiStatus.visionConfigured ? 'text-emerald-400' : 'text-amber-300'}>
                  {aiStatus.visionConfigured ? `Vision Active (${aiStatus.visionModel})` : 'Awaiting VISION_API_KEY / LLM_API_KEY'}
                </span>
              </p>
              <p className="text-[#C7C9D1]">
                AI image analysis screens ONLY visible surface evidence (cracks, honeycombing, exposed rebar, moisture stains). It cannot detect hidden structural defects or certify building safety from photographs. Serious findings require on-site verification by a qualified Structural Engineer.
              </p>
            </div>
          </div>
          {selected && (
            <button onClick={exportInspectionPdf} className="bw-btn-secondary px-3.5 py-2 text-xs flex items-center gap-1.5">
              <FileDown className="w-3.5 h-3.5 text-[#E32636]" /> Export PDF Report
            </button>
          )}
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          {/* Upload & Inspection Form */}
          <form onSubmit={runInspection} className="lg:col-span-5 bw-card p-5 space-y-4 h-fit">
            <h2 className="text-sm font-bold text-white flex items-center gap-2 border-b border-[#303238] pb-2.5">
              <Camera className="w-4 h-4 text-[#E32636]" />
              New Site Photo Inspection
            </h2>

            <div>
              <label className="block text-xs text-[#A5A5A5] mb-1">Inspection Title</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="bw-input text-xs"
                placeholder="e.g., Grid B-4 Column Stripping Check"
              />
            </div>

            <div>
              <label className="block text-xs text-[#A5A5A5] mb-1">Link to Project</label>
              <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className="bw-input text-xs">
                <option value="">Standalone Inspection</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="bw-btn-secondary py-2.5 px-3 text-xs flex items-center justify-center gap-1.5 cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-[#E32636]" />
                <span>{uploading ? 'Uploading...' : 'Upload Photo(s)'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="hidden"
                  onChange={(e) => handleFileUpload(e, 'primary')}
                />
              </label>
              <button
                type="button"
                onClick={() => setPrimaryImageUrl('/images/site-inspection-sample.jpg')}
                className="bw-btn-secondary py-2.5 px-3 text-xs"
              >
                Use Sample Defect Photo
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#A5A5A5] mb-1">Defect Category (Manual/Hint)</label>
                <select
                  value={manualCategory}
                  onChange={(e) => setManualCategory(e.target.value)}
                  className="bw-input text-xs"
                >
                  <option>Surface Honeycombing / Hairline Crack</option>
                  <option>Concrete Cracks</option>
                  <option>Visible Reinforcement Exposure</option>
                  <option>Water Leakage / Efflorescence</option>
                  <option>Finishing / Plaster Defect</option>
                  <option>Material Storage Issue</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#A5A5A5] mb-1">Field Severity</label>
                <select
                  value={manualSeverity}
                  onChange={(e) => setManualSeverity(e.target.value as typeof manualSeverity)}
                  className="bw-input text-xs"
                >
                  <option value="LOW">Low</option>
                  <option value="MODERATE">Moderate</option>
                  <option value="HIGH">High (Urgent Review)</option>
                  <option value="UNVERIFIED">Unverified</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#A5A5A5] mb-1">Before / Comparison Photo (Optional)</label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => handleFileUpload(e, 'comparison')}
                className="bw-input text-xs"
              />
            </div>

            <div>
              <label className="block text-xs text-[#A5A5A5] mb-1">Field Engineer Notes</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="bw-input text-xs"
                placeholder="Note location, member ID, crack width gauge reading if measured..."
              />
            </div>

            <button type="submit" disabled={analyzing || uploading} className="bw-btn-primary w-full py-2.5 text-xs flex items-center justify-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              {analyzing ? 'Analyzing Surface Evidence...' : 'Run Site Inspection & Save'}
            </button>
          </form>

          {/* Inspection Viewer & Before/After Panel */}
          <div className="lg:col-span-7 space-y-5">
            <div className="bw-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold uppercase text-[#E32636]">
                    {selected?.analysis_mode || 'Preview Sample'}
                  </span>
                  <h3 className="text-base font-bold text-white">
                    {selected?.title || 'Sample Concrete Column-Beam Inspection'}
                  </h3>
                </div>
                <span className="px-2.5 py-1 text-xs font-bold rounded bg-[#E32636]/20 text-[#FF8C94]">
                  Severity: {selected?.severity || 'MODERATE'}
                </span>
              </div>

              {/* Image & Optional Before/After Comparison Slider */}
              <div className="relative h-72 sm:h-80 rounded-lg overflow-hidden border border-[#303238] bg-[#08090B]">
                <img
                  src={selected?.image_url || primaryImageUrl}
                  alt="Primary site inspection photograph"
                  className="w-full h-full object-cover"
                />
                {(selected?.comparison_image_url || comparisonImageUrl) && (
                  <div
                    className="absolute inset-0 overflow-hidden border-r-2 border-[#E32636]"
                    style={{ width: `${compareSlider}%` }}
                  >
                    <img
                      src={selected?.comparison_image_url || comparisonImageUrl}
                      alt="Comparison before/after site photograph"
                      className="w-full h-full object-cover max-w-none"
                    />
                  </div>
                )}
              </div>

              {(selected?.comparison_image_url || comparisonImageUrl) && (
                <div className="flex items-center gap-3 text-xs">
                  <span className="text-[#A5A5A5]">Before / After Split:</span>
                  <input
                    type="range"
                    min="5"
                    max="95"
                    value={compareSlider}
                    onChange={(e) => setCompareSlider(Number(e.target.value))}
                    className="flex-1 accent-[#E32636]"
                  />
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded bg-[#101114] border border-[#303238]">
                  <span className="text-[#A5A5A5]">Defect Category</span>
                  <p className="font-bold text-white mt-0.5">
                    {selected?.defect_category || 'Surface Honeycombing & Fine Hairline Crack'}
                  </p>
                </div>
                <div className="p-3 rounded bg-[#101114] border border-[#303238]">
                  <span className="text-[#A5A5A5]">Confidence Score</span>
                  <p className="font-bold text-white mt-0.5">
                    {selected
                      ? selected.confidence_score > 0
                        ? `${Math.round(selected.confidence_score * 100)}%`
                        : 'Pending Vision API'
                      : 'Demo Sample'}
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded bg-[#101114] border border-[#303238] text-xs space-y-2">
                <div>
                  <span className="font-semibold text-white">Observations:</span>
                  <p className="text-[#D4D4D8] mt-0.5 leading-relaxed">
                    {selected?.observations ||
                      'Demo sample image demonstrates surface honeycombing near formwork seams. Sign in to upload site photographs and archive project inspections.'}
                  </p>
                </div>
                <div>
                  <span className="font-semibold text-[#E32636]">Recommended Next Inspection:</span>
                  <p className="text-[#D4D4D8] mt-0.5">
                    {selected?.recommended_next_inspection ||
                      'Physical crack-width measurement, cover-meter scan, and structural engineer review.'}
                  </p>
                </div>
              </div>
            </div>

            {/* Inspection History */}
            {inspections.length > 0 && (
              <div className="bw-card p-5 space-y-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <History className="w-4 h-4 text-[#E32636]" />
                  Project Inspection History
                </h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  {inspections.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => setSelected(item)}
                      className={`text-left p-3 rounded-lg border transition-colors ${
                        selected?.id === item.id
                          ? 'border-[#E32636] bg-[#E32636]/10'
                          : 'border-[#303238] bg-[#101114] hover:border-white/30'
                      }`}
                    >
                      <p className="text-xs font-bold text-white truncate">{item.title}</p>
                      <p className="text-[11px] text-[#A5A5A5] mt-0.5">
                        {item.defect_category} • {item.severity}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
