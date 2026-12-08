import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  Save,
  Monitor,
  Smartphone,
  LayoutTemplate,
  ImagePlus,
  ChevronDown,
  ChevronRight
} from 'lucide-react';
import toast from 'react-hot-toast';
import { eventsApi } from '../../events/api/eventsApi';
import { landingPageApi } from '../api/landingPageApi';
import { LandingPageRenderer } from './LandingPageRenderer';
import { SectionContentEditor } from './SectionContentEditor';
import { ROUTES, buildEventRoute } from '../../../constants/routes';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { Card, CardBody } from '../../../components/ui/Card';
import { Spinner } from '../../../components/ui/Spinner';
import { ErrorState } from '../../../components/ui/ErrorState';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { extractApiErrorMessage } from '../../../utils/error';

const SECTION_TEMPLATES = {
  about: { title: 'About the Event', data: { description: '', imageUrl: '' } },
  schedule: {
    title: 'Event Schedule',
    data: { items: [{ time: '10:00', title: 'Session Title', speaker: '', description: '' }] }
  },
  speakers: {
    title: 'Speakers & Guests',
    data: { items: [{ name: '', role: '', company: '', bio: '', photoUrl: '' }] }
  },
  sponsors: {
    title: 'Sponsors & Partners',
    data: { items: [{ name: '', tier: 'Gold Sponsor', logoUrl: '', websiteUrl: '' }] }
  },
  venue: {
    title: 'Venue Details',
    data: { venueName: '', address: '', instructions: '', mapLink: '' }
  },
  faqs: {
    title: 'Frequently Asked Questions',
    data: { items: [{ question: '', answer: '' }] }
  },
  contact: {
    title: 'Contact Information',
    data: { email: '', phone: '', note: '' }
  }
};

const TEMPLATES = [
  { id: 'modern_conference', label: 'Modern Conference' },
  { id: 'tech_workshop', label: 'Tech Workshop' },
  { id: 'community_meetup', label: 'Community Meetup' }
];

const FONTS = [
  { value: 'Inter', label: 'Inter (Clean Sans)' },
  { value: 'Plus Jakarta Sans', label: 'Plus Jakarta Sans (Modern SaaS)' },
  { value: 'Poppins', label: 'Poppins (Friendly Geometric)' },
  { value: 'Space Grotesk', label: 'Space Grotesk (Tech Editorial)' },
  { value: 'Merriweather', label: 'Merriweather (Classic Serif)' }
];

export const LandingPageBuilderPage = () => {
  const { eventId } = useParams();
  const queryClient = useQueryClient();

  const [draft, setDraft] = useState(null);
  const [activeTab, setActiveTab] = useState('hero'); // 'hero' | 'sections' | 'theme'
  const [expandedSectionId, setExpandedSectionId] = useState(null);
  const [newSectionType, setNewSectionType] = useState('about');
  const [previewDevice, setPreviewDevice] = useState('desktop'); // 'desktop' | 'mobile'
  const [showMobilePreview, setShowMobilePreview] = useState(false);
  const [pendingTemplate, setPendingTemplate] = useState(null);
  const [uploadingBanner, setUploadingBanner] = useState(false);

  const eventQuery = useQuery({
    queryKey: ['events', eventId],
    queryFn: () => eventsApi.getById(eventId)
  });

  const lpQuery = useQuery({
    queryKey: ['landingPage', eventId],
    queryFn: () => landingPageApi.get(eventId)
  });

  useEffect(() => {
    if (lpQuery.data) {
      setDraft(lpQuery.data);
    }
  }, [lpQuery.data]);

  const saveMutation = useMutation({
    mutationFn: (config) => landingPageApi.save(eventId, config),
    onSuccess: (saved) => {
      setDraft(saved);
      queryClient.setQueryData(['landingPage', eventId], saved);
      toast.success('Landing page configuration saved');
    },
    onError: (err) => toast.error(extractApiErrorMessage(err))
  });

  const templateMutation = useMutation({
    mutationFn: (templateId) => landingPageApi.applyTemplate(eventId, templateId),
    onSuccess: (applied) => {
      setDraft(applied);
      queryClient.setQueryData(['landingPage', eventId], applied);
      setPendingTemplate(null);
      toast.success('Template applied');
    },
    onError: (err) => toast.error(extractApiErrorMessage(err))
  });

  if (eventQuery.isLoading || lpQuery.isLoading || !draft) {
    return <Spinner className="py-20" label="Loading landing page builder..." />;
  }

  if (eventQuery.isError || lpQuery.isError) {
    return (
      <ErrorState
        title="Could not load landing page builder"
        message={extractApiErrorMessage(eventQuery.error || lpQuery.error)}
        onRetry={() => {
          eventQuery.refetch();
          lpQuery.refetch();
        }}
      />
    );
  }

  const event = eventQuery.data;

  const handleBannerUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBanner(true);
    try {
      const asset = await eventsApi.uploadImage(file);
      setDraft((prev) => ({
        ...prev,
        hero: { ...prev.hero, bannerUrl: asset.url }
      }));
      toast.success('Banner uploaded');
    } catch (err) {
      toast.error(extractApiErrorMessage(err));
    } finally {
      setUploadingBanner(false);
    }
  };

  const addHighlight = () => {
    setDraft((prev) => ({
      ...prev,
      highlights: [
        ...(prev.highlights || []),
        { id: `hl-${Date.now()}`, title: 'Key Highlight', description: '' }
      ]
    }));
  };

  const updateHighlight = (id, patch) => {
    setDraft((prev) => ({
      ...prev,
      highlights: prev.highlights.map((h) => (h.id === id ? { ...h, ...patch } : h))
    }));
  };

  const removeHighlight = (id) => {
    setDraft((prev) => ({
      ...prev,
      highlights: prev.highlights.filter((h) => h.id !== id)
    }));
  };

  const addSection = () => {
    const template = SECTION_TEMPLATES[newSectionType];
    const id = `sec-${newSectionType}-${Date.now()}`;
    const newSec = {
      id,
      type: newSectionType,
      title: template.title,
      visible: true,
      order: draft.sections.length,
      data: JSON.parse(JSON.stringify(template.data))
    };
    setDraft((prev) => ({
      ...prev,
      sections: [...prev.sections, newSec]
    }));
    setExpandedSectionId(id);
  };

  const updateSection = (id, updated) => {
    setDraft((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => (s.id === id ? updated : s))
    }));
  };

  const removeSection = (id) => {
    setDraft((prev) => ({
      ...prev,
      sections: prev.sections
        .filter((s) => s.id !== id)
        .map((s, idx) => ({ ...s, order: idx }))
    }));
  };

  const moveSection = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= draft.sections.length) return;
    const next = [...draft.sections];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    setDraft((prev) => ({
      ...prev,
      sections: next.map((s, idx) => ({ ...s, order: idx }))
    }));
  };

  const handleSave = () => {
    saveMutation.mutate({
      templateId: draft.templateId,
      hero: draft.hero,
      highlights: draft.highlights,
      sections: draft.sections,
      theme: draft.theme
    });
  };

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div>
          <Link
            to={buildEventRoute(ROUTES.EVENT_DETAIL, eventId)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to {event.title}
          </Link>
          <h1 className="mt-1 text-lg font-bold text-slate-900">
            Landing Page Builder
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            <LayoutTemplate className="h-4 w-4 text-slate-400" />
            <select
              aria-label="Choose template"
              value={draft.templateId}
              onChange={(e) => setPendingTemplate(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              {TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  Template: {t.label}
                </option>
              ))}
            </select>
          </div>

          <Button
            variant="secondary"
            size="sm"
            className="lg:hidden"
            onClick={() => setShowMobilePreview((v) => !v)}
          >
            <Eye className="h-4 w-4" />
            {showMobilePreview ? 'Show Editor' : 'Preview Page'}
          </Button>

          <Button size="sm" onClick={handleSave} isLoading={saveMutation.isPending}>
            <Save className="h-4 w-4" />
            Save Landing Page
          </Button>
        </div>
      </div>

      {/* Builder Split View */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Editor Panel */}
        <div className={`lg:col-span-5 space-y-4 ${showMobilePreview ? 'hidden lg:block' : ''}`}>
          <div className="grid grid-cols-3 rounded-xl border border-slate-200 bg-white p-1">
            {[
              { id: 'hero', label: 'Hero & Highlights' },
              { id: 'sections', label: `Sections (${draft.sections.length})` },
              { id: 'theme', label: 'Colors & Fonts' }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'hero' && (
            <Card>
              <CardBody className="space-y-4 p-5">
                <Input
                  label="Page Heading"
                  value={draft.hero.heading}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      hero: { ...prev.hero, heading: e.target.value }
                    }))
                  }
                />
                <Textarea
                  label="Subheading / Event Summary"
                  rows={3}
                  value={draft.hero.subheading || ''}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      hero: { ...prev.hero, subheading: e.target.value }
                    }))
                  }
                />
                <Input
                  label="Register Button Label"
                  value={draft.hero.ctaText || 'Register Now'}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      hero: { ...prev.hero, ctaText: e.target.value }
                    }))
                  }
                />

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-slate-700">
                      Hero Banner Image
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700">
                      <ImagePlus className="h-3.5 w-3.5" />
                      <span>{uploadingBanner ? 'Uploading...' : 'Upload Image'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingBanner}
                        onChange={handleBannerUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <Input
                    placeholder="Paste banner URL or upload above"
                    value={draft.hero.bannerUrl || ''}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        hero: { ...prev.hero, bannerUrl: e.target.value }
                      }))
                    }
                  />
                </div>

                <div className="border-t border-slate-100 pt-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Event Highlights
                    </h3>
                    <Button type="button" variant="secondary" size="sm" onClick={addHighlight}>
                      <Plus className="h-3.5 w-3.5" />
                      Add Highlight
                    </Button>
                  </div>

                  {draft.highlights.map((hl) => (
                    <div
                      key={hl.id}
                      className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Input
                          placeholder="Highlight title"
                          value={hl.title}
                          onChange={(e) => updateHighlight(hl.id, { title: e.target.value })}
                        />
                        <button
                          type="button"
                          onClick={() => removeHighlight(hl.id)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                          aria-label="Delete highlight"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <Input
                        placeholder="Short description"
                        value={hl.description || ''}
                        onChange={(e) =>
                          updateHighlight(hl.id, { description: e.target.value })
                        }
                      />
                    </div>
                  ))}
                </div>
              </CardBody>
            </Card>
          )}

          {activeTab === 'sections' && (
            <div className="space-y-3">
              <Card>
                <CardBody className="flex items-center gap-2 p-3">
                  <Select
                    value={newSectionType}
                    onChange={(e) => setNewSectionType(e.target.value)}
                    options={[
                      { value: 'about', label: 'About the Event' },
                      { value: 'schedule', label: 'Event Schedule' },
                      { value: 'speakers', label: 'Speakers / Guests' },
                      { value: 'sponsors', label: 'Sponsors' },
                      { value: 'venue', label: 'Venue Details' },
                      { value: 'faqs', label: 'FAQs' },
                      { value: 'contact', label: 'Contact Information' }
                    ]}
                    className="py-2"
                  />
                  <Button type="button" size="sm" onClick={addSection} className="shrink-0">
                    <Plus className="h-4 w-4" />
                    Add Section
                  </Button>
                </CardBody>
              </Card>

              {draft.sections.map((section, idx) => {
                const isExpanded = expandedSectionId === section.id;
                return (
                  <Card key={section.id}>
                    <div className="flex items-center justify-between gap-2 px-4 py-3">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedSectionId(isExpanded ? null : section.id)
                        }
                        className="flex flex-1 items-center gap-2 text-left min-w-0 cursor-pointer"
                      >
                        {isExpanded ? (
                          <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                        ) : (
                          <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {section.title}
                          </p>
                          <p className="text-[11px] uppercase tracking-wider text-slate-400">
                            {section.type}
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveSection(idx, -1)}
                          disabled={idx === 0}
                          className="rounded-md p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                          aria-label="Move section up"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSection(idx, 1)}
                          disabled={idx === draft.sections.length - 1}
                          className="rounded-md p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                          aria-label="Move section down"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateSection(section.id, {
                              ...section,
                              visible: !section.visible
                            })
                          }
                          className="rounded-md p-1 text-slate-500 hover:bg-slate-100"
                          aria-label="Toggle section visibility"
                        >
                          {section.visible !== false ? (
                            <Eye className="h-3.5 w-3.5 text-indigo-600" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5 text-slate-400" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSection(section.id)}
                          className="rounded-md p-1 text-rose-600 hover:bg-rose-50"
                          aria-label="Remove section"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="border-t border-slate-100 px-4 py-4 space-y-3">
                        <Input
                          label="Section Heading"
                          value={section.title}
                          onChange={(e) =>
                            updateSection(section.id, { ...section, title: e.target.value })
                          }
                        />
                        <SectionContentEditor
                          section={section}
                          onChange={(updated) => updateSection(section.id, updated)}
                        />
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}

          {activeTab === 'theme' && (
            <Card>
              <CardBody className="space-y-4 p-5">
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { key: 'primaryColor', label: 'Primary Accent' },
                    { key: 'accentColor', label: 'Secondary Accent' },
                    { key: 'backgroundColor', label: 'Page Background' },
                    { key: 'surfaceColor', label: 'Card Surface' },
                    { key: 'textColor', label: 'Text Color' }
                  ].map(({ key, label }) => (
                    <div key={key} className="space-y-1">
                      <label className="block text-xs font-medium text-slate-700">
                        {label}
                      </label>
                      <div className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5">
                        <input
                          type="color"
                          value={draft.theme[key]}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              theme: { ...prev.theme, [key]: e.target.value }
                            }))
                          }
                          className="h-6 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
                        />
                        <span className="font-mono text-xs text-slate-600">
                          {draft.theme[key]}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <Select
                  label="Font Family"
                  value={draft.theme.fontFamily}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      theme: { ...prev.theme, fontFamily: e.target.value }
                    }))
                  }
                  options={FONTS}
                />

                <Select
                  label="Hero Style"
                  value={draft.theme.heroStyle}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      theme: { ...prev.theme, heroStyle: e.target.value }
                    }))
                  }
                  options={[
                    { value: 'banner', label: 'Full Banner Header' },
                    { value: 'split', label: 'Split Content & Image' },
                    { value: 'centered', label: 'Centered Showcase' }
                  ]}
                />

                <Select
                  label="Page Width & Layout"
                  value={draft.theme.layoutStyle}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      theme: { ...prev.theme, layoutStyle: e.target.value }
                    }))
                  }
                  options={[
                    { value: 'modern', label: 'Modern Wide' },
                    { value: 'classic', label: 'Classic Structured' },
                    { value: 'minimal', label: 'Minimal Focused' }
                  ]}
                />

                <Select
                  label="Button Style"
                  value={draft.theme.buttonRadius}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      theme: { ...prev.theme, buttonRadius: e.target.value }
                    }))
                  }
                  options={[
                    { value: 'rounded-lg', label: 'Rounded Corners' },
                    { value: 'rounded-full', label: 'Pill Buttons' },
                    { value: 'rounded-none', label: 'Sharp Edges' }
                  ]}
                />
              </CardBody>
            </Card>
          )}
        </div>

        {/* Right Live Preview Panel */}
        <div
          className={`lg:col-span-7 ${
            showMobilePreview ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                <span className="text-xs font-semibold text-slate-700">
                  Live Landing Page Preview
                </span>
              </div>

              <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setPreviewDevice('desktop')}
                  className={`rounded-md p-1.5 cursor-pointer ${
                    previewDevice === 'desktop'
                      ? 'bg-indigo-50 text-indigo-600'
                      : 'text-slate-500'
                  }`}
                  aria-label="Desktop preview"
                >
                  <Monitor className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice('mobile')}
                  className={`rounded-md p-1.5 cursor-pointer ${
                    previewDevice === 'mobile'
                      ? 'bg-indigo-50 text-indigo-600'
                      : 'text-slate-500'
                  }`}
                  aria-label="Mobile preview"
                >
                  <Smartphone className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="max-h-[75vh] overflow-y-auto bg-slate-200/60 p-2 sm:p-4 flex justify-center">
              <div
                className={`w-full overflow-hidden rounded-xl border border-slate-200 shadow-sm transition-all ${
                  previewDevice === 'mobile' ? 'max-w-[390px]' : 'max-w-full'
                }`}
              >
                <LandingPageRenderer config={draft} event={event} />
              </div>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={Boolean(pendingTemplate)}
        title="Apply selected template?"
        description="Applying a template will reset your current landing page sections, colors, and layout using your event's details."
        confirmLabel="Apply Template"
        variant="primary"
        isLoading={templateMutation.isPending}
        onConfirm={() => templateMutation.mutate(pendingTemplate)}
        onCancel={() => setPendingTemplate(null)}
      />
    </div>
  );
};
