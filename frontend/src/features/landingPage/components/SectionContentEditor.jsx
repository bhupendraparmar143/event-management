import { useState } from 'react';
import { Plus, Trash2, ImagePlus } from 'lucide-react';
import toast from 'react-hot-toast';
import { eventsApi } from '../../events/api/eventsApi';
import { Input } from '../../../components/ui/Input';
import { Textarea } from '../../../components/ui/Textarea';
import { Button } from '../../../components/ui/Button';
import { extractApiErrorMessage } from '../../../utils/error';

const ImageUploadInline = ({ label, value, onChange }) => {
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await eventsApi.uploadImage(file);
      onChange(res.url);
      toast.success('Image uploaded');
    } catch (err) {
      toast.error(extractApiErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-700">{label}</span>
        <label className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700">
          <ImagePlus className="h-3.5 w-3.5" />
          <span>{uploading ? 'Uploading...' : 'Upload'}</span>
          <input
            type="file"
            accept="image/*"
            disabled={uploading}
            onChange={handleUpload}
            className="hidden"
          />
        </label>
      </div>
      <Input
        placeholder="Image URL (or upload above)"
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
};

export const SectionContentEditor = ({ section, onChange }) => {
  const data = section.data || {};
  const updateData = (patch) => onChange({ ...section, data: { ...data, ...patch } });

  if (section.type === 'about') {
    return (
      <div className="space-y-3">
        <Textarea
          label="Description"
          rows={4}
          value={data.description || ''}
          onChange={(e) => updateData({ description: e.target.value })}
        />
        <ImageUploadInline
          label="About Section Image (optional)"
          value={data.imageUrl || ''}
          onChange={(url) => updateData({ imageUrl: url })}
        />
      </div>
    );
  }

  if (section.type === 'schedule') {
    const items = Array.isArray(data.items) ? data.items : [];
    const updateItem = (idx, patch) => {
      const next = items.map((item, i) => (i === idx ? { ...item, ...patch } : item));
      updateData({ items: next });
    };
    const addItem = () =>
      updateData({
        items: [...items, { time: '10:00', title: 'New Session', speaker: '', description: '' }]
      });
    const removeItem = (idx) =>
      updateData({ items: items.filter((_, i) => i !== idx) });

    return (
      <div className="space-y-3">
        {items.map((item, idx) => (
          <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">Session #{idx + 1}</span>
              <button
                type="button"
                onClick={() => removeItem(idx)}
                className="text-rose-600 hover:text-rose-700 p-1"
                aria-label="Remove session"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Input
                placeholder="Time (e.g. 10:00 AM)"
                value={item.time || ''}
                onChange={(e) => updateItem(idx, { time: e.target.value })}
              />
              <Input
                placeholder="Speaker (optional)"
                value={item.speaker || ''}
                onChange={(e) => updateItem(idx, { speaker: e.target.value })}
              />
            </div>
            <Input
              placeholder="Session Title"
              value={item.title || ''}
              onChange={(e) => updateItem(idx, { title: e.target.value })}
            />
            <Textarea
              placeholder="Session description..."
              rows={2}
              value={item.description || ''}
              onChange={(e) => updateItem(idx, { description: e.target.value })}
            />
          </div>
        ))}
        <Button type="button" variant="secondary" size="sm" onClick={addItem}>
          <Plus className="h-3.5 w-3.5" />
          Add Session
        </Button>
      </div>
    );
  }

  if (section.type === 'speakers') {
    const items = Array.isArray(data.items) ? data.items : [];
    const updateItem = (idx, patch) =>
      updateData({ items: items.map((item, i) => (i === idx ? { ...item, ...patch } : item)) });
    const addItem = () =>
      updateData({
        items: [...items, { name: '', role: '', company: '', bio: '', photoUrl: '' }]
      });
    const removeItem = (idx) =>
      updateData({ items: items.filter((_, i) => i !== idx) });

    return (
      <div className="space-y-3">
        {items.map((speaker, idx) => (
          <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">Speaker #{idx + 1}</span>
              <button
                type="button"
                onClick={() => removeItem(idx)}
                className="text-rose-600 hover:text-rose-700 p-1"
                aria-label="Remove speaker"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <Input
              placeholder="Full Name"
              value={speaker.name || ''}
              onChange={(e) => updateItem(idx, { name: e.target.value })}
            />
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Input
                placeholder="Role / Title"
                value={speaker.role || ''}
                onChange={(e) => updateItem(idx, { role: e.target.value })}
              />
              <Input
                placeholder="Company / Organization"
                value={speaker.company || ''}
                onChange={(e) => updateItem(idx, { company: e.target.value })}
              />
            </div>
            <Textarea
              placeholder="Short bio..."
              rows={2}
              value={speaker.bio || ''}
              onChange={(e) => updateItem(idx, { bio: e.target.value })}
            />
            <ImageUploadInline
              label="Speaker Photo"
              value={speaker.photoUrl || ''}
              onChange={(url) => updateItem(idx, { photoUrl: url })}
            />
          </div>
        ))}
        <Button type="button" variant="secondary" size="sm" onClick={addItem}>
          <Plus className="h-3.5 w-3.5" />
          Add Speaker
        </Button>
      </div>
    );
  }

  if (section.type === 'sponsors') {
    const items = Array.isArray(data.items) ? data.items : [];
    const updateItem = (idx, patch) =>
      updateData({ items: items.map((item, i) => (i === idx ? { ...item, ...patch } : item)) });
    const addItem = () =>
      updateData({
        items: [...items, { name: '', tier: 'Partner', logoUrl: '', websiteUrl: '' }]
      });
    const removeItem = (idx) =>
      updateData({ items: items.filter((_, i) => i !== idx) });

    return (
      <div className="space-y-3">
        {items.map((sponsor, idx) => (
          <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">Sponsor #{idx + 1}</span>
              <button
                type="button"
                onClick={() => removeItem(idx)}
                className="text-rose-600 hover:text-rose-700 p-1"
                aria-label="Remove sponsor"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Input
                placeholder="Sponsor Name"
                value={sponsor.name || ''}
                onChange={(e) => updateItem(idx, { name: e.target.value })}
              />
              <Input
                placeholder="Tier (e.g. Gold Sponsor)"
                value={sponsor.tier || ''}
                onChange={(e) => updateItem(idx, { tier: e.target.value })}
              />
            </div>
            <Input
              placeholder="Website URL (https://...)"
              value={sponsor.websiteUrl || ''}
              onChange={(e) => updateItem(idx, { websiteUrl: e.target.value })}
            />
            <ImageUploadInline
              label="Sponsor Logo"
              value={sponsor.logoUrl || ''}
              onChange={(url) => updateItem(idx, { logoUrl: url })}
            />
          </div>
        ))}
        <Button type="button" variant="secondary" size="sm" onClick={addItem}>
          <Plus className="h-3.5 w-3.5" />
          Add Sponsor
        </Button>
      </div>
    );
  }

  if (section.type === 'venue') {
    return (
      <div className="space-y-3">
        <Input
          label="Venue Name"
          value={data.venueName || ''}
          onChange={(e) => updateData({ venueName: e.target.value })}
        />
        <Input
          label="Address / Platform Info"
          value={data.address || ''}
          onChange={(e) => updateData({ address: e.target.value })}
        />
        <Textarea
          label="Attendee Instructions"
          rows={2}
          value={data.instructions || ''}
          onChange={(e) => updateData({ instructions: e.target.value })}
        />
        <Input
          label="Google Maps / Location URL (optional)"
          placeholder="https://maps.google.com/..."
          value={data.mapLink || ''}
          onChange={(e) => updateData({ mapLink: e.target.value })}
        />
      </div>
    );
  }

  if (section.type === 'faqs') {
    const items = Array.isArray(data.items) ? data.items : [];
    const updateItem = (idx, patch) =>
      updateData({ items: items.map((item, i) => (i === idx ? { ...item, ...patch } : item)) });
    const addItem = () =>
      updateData({ items: [...items, { question: '', answer: '' }] });
    const removeItem = (idx) =>
      updateData({ items: items.filter((_, i) => i !== idx) });

    return (
      <div className="space-y-3">
        {items.map((faq, idx) => (
          <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">FAQ #{idx + 1}</span>
              <button
                type="button"
                onClick={() => removeItem(idx)}
                className="text-rose-600 hover:text-rose-700 p-1"
                aria-label="Remove FAQ"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <Input
              placeholder="Question"
              value={faq.question || ''}
              onChange={(e) => updateItem(idx, { question: e.target.value })}
            />
            <Textarea
              placeholder="Answer"
              rows={2}
              value={faq.answer || ''}
              onChange={(e) => updateItem(idx, { answer: e.target.value })}
            />
          </div>
        ))}
        <Button type="button" variant="secondary" size="sm" onClick={addItem}>
          <Plus className="h-3.5 w-3.5" />
          Add FAQ
        </Button>
      </div>
    );
  }

  if (section.type === 'contact') {
    return (
      <div className="space-y-3">
        <Input
          label="Contact Email"
          type="email"
          value={data.email || ''}
          onChange={(e) => updateData({ email: e.target.value })}
        />
        <Input
          label="Contact Phone"
          value={data.phone || ''}
          onChange={(e) => updateData({ phone: e.target.value })}
        />
        <Textarea
          label="Additional Note"
          rows={2}
          value={data.note || ''}
          onChange={(e) => updateData({ note: e.target.value })}
        />
      </div>
    );
  }

  return null;
};
