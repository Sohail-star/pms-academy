import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Linkedin,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  Reply,
  Save,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { useAcademy } from '../../context/AcademyContext';
import { apiRequest, uploadAdminImage } from '../../lib/api';
import {
  AboutAchievement,
  AboutContent,
  GalleryCategory,
  HomepageContent,
  HomepageSectionConfig,
  NavLinkConfig,
  SiteSettings,
  TeamMember,
} from '../../types/academy';
import { TikTokIcon } from '../AcademyVisuals';
import { HomepageRenderer } from '../HomepageRenderer';

interface TabProps {
  notify: (msg: string, isError?: boolean) => void;
}

function createLocalId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function moveItem<T>(arr: T[], index: number, delta: -1 | 1): T[] {
  const nextIdx = index + delta;
  if (nextIdx < 0 || nextIdx >= arr.length) return arr;
  const copy = [...arr];
  const [moved] = copy.splice(index, 1);
  copy.splice(nextIdx, 0, moved);
  return copy;
}

export function AdminGalleryTab({ notify }: TabProps) {
  const { gallery, addGalleryItem, updateGalleryItem, deleteGalleryItem } = useAcademy();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<GalleryCategory>('Campus');
  const [caption, setCaption] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadAdminImage(file);
      setImageUrl(url);
      notify('Image uploaded successfully.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Image upload failed.', true);
    } finally {
      setUploading(false);
    }
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !imageUrl.trim()) {
      notify('Please provide a title and upload an image.', true);
      return;
    }
    setSaving(true);
    try {
      await addGalleryItem({
        title: title.trim(),
        category,
        caption: caption.trim(),
        imageUrl: imageUrl.trim(),
        published: true,
      });
      setTitle('');
      setCaption('');
      setImageUrl('');
      notify('Gallery photo added.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not add gallery item.', true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display font-bold text-2xl text-[#173B63] dark:text-white">Gallery Management</h1>
        <p className="text-sm text-[#173B63]/70 dark:text-slate-300 mt-1">
          Upload campus, classroom lab, event, and student showcase photos displayed on the About Us page.
        </p>
      </div>

      {/* Upload Form */}
      <form
        onSubmit={handleCreate}
        className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-6 space-y-4 max-w-3xl"
      >
        <h2 className="font-display font-bold text-lg text-[#173B63] dark:text-white">Add New Gallery Photo</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1.5">Photo Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Web Development Morning Cohort"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1.5">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as GalleryCategory)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
            >
              <option value="Campus">Campus</option>
              <option value="Classroom Labs">Classroom Labs</option>
              <option value="Events">Events</option>
              <option value="Student Work">Student Work</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1.5">Caption (Optional)</label>
          <input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Brief description of the activity or cohort..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
          />
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200">Upload Image *</label>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#EAF5FF] dark:bg-[#17263D] border border-[#CFE3F8] dark:border-[#2B4163] text-sm font-semibold text-[#1677D2] dark:text-[#69B7F7] hover:bg-[#DCEBFA] dark:hover:bg-[#1D314F] cursor-pointer">
              <Upload className="w-4 h-4" />
              {uploading ? 'Uploading...' : 'Choose Image (PNG/JPG/WEBP)'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="sr-only"
                disabled={uploading}
                onChange={(e) => void handleFileChange(e.target.files?.[0])}
              />
            </label>
            {imageUrl && (
              <span className="text-xs font-mono text-emerald-700 dark:text-emerald-400">Ready: {imageUrl}</span>
            )}
          </div>
          {imageUrl && (
            <div className="mt-2 w-48 aspect-[16/10] rounded-xl overflow-hidden border border-[#DCEBFA] dark:border-[#243652]">
              <img
                src={imageUrl}
                alt="Upload preview"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={saving || uploading}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0] disabled:opacity-60"
        >
          <Plus className="w-4 h-4" />
          {saving ? 'Saving...' : 'Add to Gallery'}
        </button>
      </form>

      {/* Gallery Grid */}
      {gallery.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-10 text-center text-sm text-[#173B63]/65 dark:text-slate-400">
          No gallery images uploaded yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {gallery.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="aspect-[16/10] bg-[#EAF5FF] dark:bg-[#0E1829] overflow-hidden relative flex items-center justify-center">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#1677D2] dark:text-[#69B7F7]">{item.category}</span>
                    <span
                      className={`font-semibold ${
                        item.published
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {item.published ? 'Published' : 'Hidden'}
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-base text-[#173B63] dark:text-white">{item.title}</h3>
                  {item.caption && (
                    <p className="text-xs text-[#173B63]/75 dark:text-slate-300 leading-relaxed">{item.caption}</p>
                  )}
                </div>
              </div>
              <div className="px-5 pb-4 pt-3 border-t border-[#EAF5FF] dark:border-[#243652] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await updateGalleryItem(item.id, { published: !item.published });
                      notify('Gallery item visibility updated.');
                    } catch (err) {
                      notify(err instanceof Error ? err.message : 'Unable to update gallery item.', true);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F5F9FD] dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-xs font-semibold text-[#173B63] dark:text-slate-200"
                >
                  {item.published ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {item.published ? 'Hide' : 'Publish'}
                </button>
                <button
                  type="button"
                  disabled={deletingId === item.id}
                  onClick={async () => {
                    setDeletingId(item.id);
                    try {
                      await deleteGalleryItem(item.id);
                      notify('Permanently deleted gallery item.');
                    } catch (err) {
                      notify(err instanceof Error ? err.message : 'Unable to delete gallery item.', true);
                    } finally {
                      setDeletingId((cur) => (cur === item.id ? null : cur));
                    }
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/70 text-xs font-semibold text-red-700 dark:text-red-300 disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {deletingId === item.id ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminHomepageTab({ notify }: TabProps) {
  const { homepageContent, updateHomepageContent } = useAcademy();
  const [form, setForm] = useState<HomepageContent>(homepageContent);
  const [saving, setSaving] = useState(false);
  const [uploadingHero, setUploadingHero] = useState(false);
  const [uploadingSectionId, setUploadingSectionId] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    setForm(homepageContent);
  }, [homepageContent]);

  useEffect(() => {
    if (!previewOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewOpen]);

  const handleHeroImageUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingHero(true);
    try {
      const url = await uploadAdminImage(file);
      setForm((p) => ({ ...p, heroImageUrl: url }));
      notify('Hero showcase image uploaded. Save Homepage Content to publish.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Hero image upload failed.', true);
    } finally {
      setUploadingHero(false);
    }
  };

  const handleCustomSectionImageUpload = async (sectionId: string, file: File | undefined) => {
    if (!file) return;
    setUploadingSectionId(sectionId);
    try {
      const url = await uploadAdminImage(file);
      setForm((p) => ({
        ...p,
        sections: p.sections.map((s) => (s.id === sectionId ? { ...s, imageUrl: url } : s)),
      }));
      notify('Section image uploaded.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Section image upload failed.', true);
    } finally {
      setUploadingSectionId(null);
    }
  };

  const addCustomSection = () => {
    const newSec: HomepageSectionConfig = {
      id: createLocalId('sec-custom'),
      key: 'custom',
      label: 'Custom Highlight Banner',
      visible: true,
      eyebrow: 'Special Program',
      title: 'Join Our Hands-On Weekend Bootcamp',
      body: 'Intensive guided workshops focused on portfolio deployment, freelancing readiness, and interview prep.',
      ctaLabel: 'Explore Courses',
      ctaLink: '/courses',
      imageUrl: '',
      tone: 'soft',
    };
    setForm((p) => ({ ...p, sections: [...p.sections, newSec] }));
  };

  const updateSectionField = (
    id: string,
    patch: Partial<HomepageSectionConfig>
  ) => {
    setForm((p) => ({
      ...p,
      sections: p.sections.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  };

  const handleSave = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    try {
      await updateHomepageContent(form);
      notify('Homepage content saved and published.');
      setPreviewOpen(false);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save homepage content.', true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#173B63] dark:text-white">
            Homepage Content & Layout Management
          </h1>
          <p className="text-sm text-[#173B63]/70 dark:text-slate-300 mt-1">
            Edit hero headlines, showcase image, promotional banners, add/reorder/toggle homepage sections, and preview changes before publishing.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setPreviewOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#EAF5FF] dark:bg-[#172C49] border border-[#CFE3F8] dark:border-[#2B4163] text-sm font-semibold text-[#1677D2] dark:text-[#69B7F7] hover:bg-[#DCEBFA] dark:hover:bg-[#1E3557] whitespace-nowrap w-fit"
        >
          <Eye className="w-4 h-4" />
          Preview Changes
        </button>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-6 sm:p-8 space-y-7"
      >
        {/* Hero Section */}
        <div className="space-y-4">
          <h2 className="font-display font-bold text-base text-[#173B63] dark:text-white border-b border-[#EAF5FF] dark:border-[#243652] pb-2">
            Hero Section & Image
          </h2>
          <div>
            <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Hero Eyebrow Badge</label>
            <input
              type="text"
              value={form.heroBadge}
              onChange={(e) => setForm((p) => ({ ...p, heroBadge: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Hero Headline</label>
            <input
              type="text"
              required
              value={form.heroTitle}
              onChange={(e) => setForm((p) => ({ ...p, heroTitle: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Hero Supporting Text</label>
            <textarea
              rows={2}
              value={form.heroSubtitle}
              onChange={(e) => setForm((p) => ({ ...p, heroSubtitle: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Primary CTA Button</label>
              <input
                type="text"
                value={form.primaryCtaLabel}
                onChange={(e) => setForm((p) => ({ ...p, primaryCtaLabel: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Secondary CTA Button</label>
              <input
                type="text"
                value={form.secondaryCtaLabel}
                onChange={(e) => setForm((p) => ({ ...p, secondaryCtaLabel: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
              />
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200">
              Hero Showcase Image (Optional — overrides interactive preview)
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#EAF5FF] dark:bg-[#17263D] border border-[#CFE3F8] dark:border-[#2B4163] text-xs font-semibold text-[#1677D2] dark:text-[#69B7F7] hover:bg-[#DCEBFA] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {uploadingHero ? 'Uploading...' : 'Upload Hero Image (PNG/JPG/WEBP)'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="sr-only"
                  disabled={uploadingHero}
                  onChange={(e) => void handleHeroImageUpload(e.target.files?.[0])}
                />
              </label>
              {form.heroImageUrl && (
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, heroImageUrl: '' }))}
                  className="text-xs font-semibold text-red-700 dark:text-red-400 hover:underline"
                >
                  Use Default Interactive Preview
                </button>
              )}
            </div>
            {form.heroImageUrl && (
              <div className="w-56 aspect-[16/9] rounded-xl overflow-hidden border border-[#DCEBFA] dark:border-[#243652]">
                <img src={form.heroImageUrl} alt="Hero showcase preview" className="w-full h-full object-cover" />
              </div>
            )}
          </div>
        </div>

        {/* Promotional Announcement Banner */}
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#EAF5FF] dark:border-[#243652] pb-2">
            <h2 className="font-display font-bold text-base text-[#173B63] dark:text-white">
              Promotional Announcement Banner
            </h2>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#173B63] dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={form.promoBanner.enabled}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    promoBanner: { ...p.promoBanner, enabled: e.target.checked },
                  }))
                }
              />
              Display Top Banner
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#173B63] dark:text-slate-200 mb-1">Banner Label / Eyebrow</label>
              <input
                type="text"
                value={form.promoBanner.eyebrow}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    promoBanner: { ...p.promoBanner, eyebrow: e.target.value },
                  }))
                }
                className="w-full px-3 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#173B63] dark:text-slate-200 mb-1">Banner Text</label>
              <input
                type="text"
                value={form.promoBanner.text}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    promoBanner: { ...p.promoBanner, text: e.target.value },
                  }))
                }
                className="w-full px-3 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#173B63] dark:text-slate-200 mb-1">Banner Button Label</label>
              <input
                type="text"
                value={form.promoBanner.ctaLabel}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    promoBanner: { ...p.promoBanner, ctaLabel: e.target.value },
                  }))
                }
                className="w-full px-3 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#173B63] dark:text-slate-200 mb-1">Banner Link Path or URL</label>
              <input
                type="text"
                value={form.promoBanner.ctaLink}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    promoBanner: { ...p.promoBanner, ctaLink: e.target.value },
                  }))
                }
                placeholder="/admission or https://..."
                className="w-full px-3 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
              />
            </div>
          </div>
        </div>

        {/* Section Order, Visibility & Custom Sections */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAF5FF] dark:border-[#243652] pb-2">
            <div>
              <h2 className="font-display font-bold text-base text-[#173B63] dark:text-white">
                Homepage Section Order & Custom Blocks
              </h2>
              <p className="text-xs text-[#173B63]/70 dark:text-slate-400">
                Reorder sections, toggle visibility on the public homepage, or add custom banners/sections.
              </p>
            </div>
            <button
              type="button"
              onClick={addCustomSection}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EAF5FF] dark:bg-[#17263D] border border-[#CFE3F8] dark:border-[#2B4163] text-xs font-semibold text-[#1677D2] dark:text-[#69B7F7]"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Custom Section
            </button>
          </div>

          <div className="space-y-3">
            {form.sections.map((section, idx) => (
              <div
                key={section.id}
                className="rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#243652] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xs font-mono font-bold text-[#1677D2] dark:text-[#69B7F7] tabular-nums">
                      #{idx + 1}
                    </span>
                    <span className="font-display font-bold text-sm text-[#173B63] dark:text-white truncate">
                      {section.label}
                    </span>
                    {section.key === 'custom' && (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[#EAF5FF] dark:bg-[#172C49] text-[#1677D2] dark:text-[#69B7F7]">
                        Custom Section
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() =>
                        setForm((p) => ({ ...p, sections: moveItem(p.sections, idx, -1) }))
                      }
                      aria-label={`Move ${section.label} up`}
                      className="p-1.5 rounded-lg bg-white dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-[#173B63] dark:text-slate-200 disabled:opacity-40"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === form.sections.length - 1}
                      onClick={() =>
                        setForm((p) => ({ ...p, sections: moveItem(p.sections, idx, 1) }))
                      }
                      aria-label={`Move ${section.label} down`}
                      className="p-1.5 rounded-lg bg-white dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-[#173B63] dark:text-slate-200 disabled:opacity-40"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateSectionField(section.id, { visible: !section.visible })}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
                        section.visible
                          ? 'bg-[#1677D2] border-[#1677D2] text-white'
                          : 'bg-white dark:bg-[#17263D] border-[#DCEBFA] dark:border-[#2B4163] text-[#173B63]/70 dark:text-slate-400'
                      }`}
                    >
                      {section.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      {section.visible ? 'Visible' : 'Hidden'}
                    </button>
                    {section.key === 'custom' && (
                      <button
                        type="button"
                        onClick={() =>
                          setForm((p) => ({
                            ...p,
                            sections: p.sections.filter((s) => s.id !== section.id),
                          }))
                        }
                        aria-label={`Delete ${section.label}`}
                        className="p-1.5 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/70 text-red-700 dark:text-red-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {section.key === 'custom' && (
                  <div className="pt-3 border-t border-[#DCEBFA] dark:border-[#243652] space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#173B63] dark:text-slate-200 mb-1">Admin Label</label>
                        <input
                          type="text"
                          value={section.label}
                          onChange={(e) => updateSectionField(section.id, { label: e.target.value })}
                          className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#2B4163] text-xs text-[#173B63] dark:text-slate-100"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#173B63] dark:text-slate-200 mb-1">Eyebrow</label>
                        <input
                          type="text"
                          value={section.eyebrow || ''}
                          onChange={(e) => updateSectionField(section.id, { eyebrow: e.target.value })}
                          className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#2B4163] text-xs text-[#173B63] dark:text-slate-100"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#173B63] dark:text-slate-200 mb-1">Background Tone</label>
                        <select
                          value={section.tone || 'soft'}
                          onChange={(e) =>
                            updateSectionField(section.id, {
                              tone: e.target.value as 'white' | 'soft' | 'navy',
                            })
                          }
                          className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#2B4163] text-xs text-[#173B63] dark:text-slate-100"
                        >
                          <option value="soft">Soft Light Blue</option>
                          <option value="white">Clean White</option>
                          <option value="navy">Dark Navy Highlight</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#173B63] dark:text-slate-200 mb-1">Section Heading</label>
                      <input
                        type="text"
                        value={section.title || ''}
                        onChange={(e) => updateSectionField(section.id, { title: e.target.value })}
                        className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#2B4163] text-xs text-[#173B63] dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#173B63] dark:text-slate-200 mb-1">Description / Body</label>
                      <textarea
                        rows={2}
                        value={section.body || ''}
                        onChange={(e) => updateSectionField(section.id, { body: e.target.value })}
                        className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#2B4163] text-xs text-[#173B63] dark:text-slate-100"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#173B63] dark:text-slate-200 mb-1">CTA Label (Optional)</label>
                        <input
                          type="text"
                          value={section.ctaLabel || ''}
                          onChange={(e) => updateSectionField(section.id, { ctaLabel: e.target.value })}
                          className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#2B4163] text-xs text-[#173B63] dark:text-slate-100"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#173B63] dark:text-slate-200 mb-1">CTA Link</label>
                        <input
                          type="text"
                          value={section.ctaLink || ''}
                          onChange={(e) => updateSectionField(section.id, { ctaLink: e.target.value })}
                          placeholder="/courses or https://..."
                          className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#2B4163] text-xs text-[#173B63] dark:text-slate-100"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-xs font-semibold text-[#1677D2] dark:text-[#69B7F7] cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        {uploadingSectionId === section.id ? 'Uploading...' : 'Attach Banner Image'}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          className="sr-only"
                          onChange={(e) =>
                            void handleCustomSectionImageUpload(section.id, e.target.files?.[0])
                          }
                        />
                      </label>
                      {section.imageUrl && (
                        <>
                          <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
                            Image attached
                          </span>
                          <button
                            type="button"
                            onClick={() => updateSectionField(section.id, { imageUrl: '' })}
                            className="text-xs font-semibold text-red-700 dark:text-red-400 hover:underline"
                          >
                            Remove Image
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Built-in Section Headings */}
        <div className="space-y-4">
          <h2 className="font-display font-bold text-base text-[#173B63] dark:text-white border-b border-[#EAF5FF] dark:border-[#243652] pb-2">
            Section Headings & Subtitles
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Courses Title</label>
              <input
                type="text"
                value={form.coursesTitle}
                onChange={(e) => setForm((p) => ({ ...p, coursesTitle: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Stories Title</label>
              <input
                type="text"
                value={form.storiesTitle}
                onChange={(e) => setForm((p) => ({ ...p, storiesTitle: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Projects Title</label>
              <input
                type="text"
                value={form.projectsTitle}
                onChange={(e) => setForm((p) => ({ ...p, projectsTitle: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Reviews Title</label>
              <input
                type="text"
                value={form.reviewsTitle}
                onChange={(e) => setForm((p) => ({ ...p, reviewsTitle: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
              />
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <div>
              <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Admission CTA Headline</label>
              <input
                type="text"
                value={form.ctaTitle}
                onChange={(e) => setForm((p) => ({ ...p, ctaTitle: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Admission CTA Description</label>
              <textarea
                rows={2}
                value={form.ctaSubtitle}
                onChange={(e) => setForm((p) => ({ ...p, ctaSubtitle: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={saving || uploadingHero}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0] disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save & Publish Homepage'}
          </button>
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#EAF5FF] dark:bg-[#17263D] border border-[#CFE3F8] dark:border-[#2B4163] text-[#173B63] dark:text-slate-100 text-sm font-semibold"
          >
            <Eye className="w-4 h-4 text-[#1677D2] dark:text-[#69B7F7]" />
            Preview Before Publishing
          </button>
        </div>
      </form>

      {/* Live Preview Modal */}
      {previewOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#173B63]/65 dark:bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewOpen(false)}
        >
          <div
            className="bg-white dark:bg-[#0B1320] rounded-2xl border border-[#DCEBFA] dark:border-[#243652] w-full max-w-6xl h-[90vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-[#F5F9FD] dark:bg-[#111C2E] border-b border-[#DCEBFA] dark:border-[#243652] flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-[#1677D2] dark:text-[#69B7F7]" />
                <span className="font-display font-bold text-sm text-[#173B63] dark:text-white">
                  Homepage Live Draft Preview (Not Published Yet)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSave()}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#1677D2] text-white text-xs font-semibold hover:bg-[#1362B0] disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Publishing...' : 'Publish Changes Now'}
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  className="p-1.5 rounded-lg bg-white dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-[#173B63] dark:text-slate-200"
                  aria-label="Close preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto">
              <HomepageRenderer overrideHomepage={form} isPreview />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminAboutTab({ notify }: TabProps) {
  const { aboutContent, updateAboutContent } = useAcademy();
  const [form, setForm] = useState<AboutContent>(aboutContent);
  const [saving, setSaving] = useState(false);
  const [uploadingShowcase, setUploadingShowcase] = useState(false);
  const [uploadingMemberId, setUploadingMemberId] = useState<string | null>(null);

  useEffect(() => {
    setForm(aboutContent);
  }, [aboutContent]);

  const handleShowcaseUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingShowcase(true);
    try {
      const url = await uploadAdminImage(file);
      setForm((p) => ({ ...p, showcaseImageUrl: url }));
      notify('About Us showcase image uploaded.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed.', true);
    } finally {
      setUploadingShowcase(false);
    }
  };

  const handleMemberPhotoUpload = async (memberId: string, file: File | undefined) => {
    if (!file) return;
    setUploadingMemberId(memberId);
    try {
      const url = await uploadAdminImage(file);
      setForm((p) => ({
        ...p,
        teamMembers: p.teamMembers.map((m) => (m.id === memberId ? { ...m, photoUrl: url } : m)),
      }));
      notify('Team member photo uploaded.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed.', true);
    } finally {
      setUploadingMemberId(null);
    }
  };

  const addAchievement = () => {
    const next: AboutAchievement = {
      id: createLocalId('ach'),
      value: '100%',
      label: 'New Achievement Metric',
    };
    setForm((p) => ({ ...p, achievements: [...p.achievements, next] }));
  };

  const addPillar = () => {
    setForm((p) => ({
      ...p,
      pillars: [
        ...p.pillars,
        { title: 'New Academic Pillar', description: 'Describe how students benefit from this pillar.' },
      ],
    }));
  };

  const addTeamMember = () => {
    const next: TeamMember = {
      id: createLocalId('tm'),
      name: '',
      role: 'Instructor',
      bio: '',
      photoUrl: '',
      published: true,
    };
    setForm((p) => ({ ...p, teamMembers: [...p.teamMembers, next] }));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const synced: AboutContent = {
        ...form,
        stat1Value: form.achievements[0]?.value || form.stat1Value,
        stat1Label: form.achievements[0]?.label || form.stat1Label,
        stat2Value: form.achievements[1]?.value || form.stat2Value,
        stat2Label: form.achievements[1]?.label || form.stat2Label,
        teamMembers: form.teamMembers.filter((m) => m.name.trim() !== ''),
        achievements: form.achievements.filter((a) => a.value.trim() && a.label.trim()),
        pillars: form.pillars.filter((pl) => pl.title.trim() && pl.description.trim()),
      };
      await updateAboutContent(synced);
      notify('About Us content, team, and section visibility saved.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save About Us content.', true);
    } finally {
      setSaving(false);
    }
  };

  const vis = form.sectionVisibility;

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl text-[#173B63] dark:text-white">About Us Management</h1>
        <p className="text-sm text-[#173B63]/70 dark:text-slate-300 mt-1">
          Edit page narrative, showcase image, achievements, mission & vision, team & instructors, and show/hide individual About Us sections.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-6 sm:p-8 space-y-7"
      >
        {/* About Us Section Visibility */}
        <div className="space-y-3">
          <h2 className="font-display font-bold text-base text-[#173B63] dark:text-white border-b border-[#EAF5FF] dark:border-[#243652] pb-2">
            About Us Section Visibility
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {(
              [
                ['showIntro', 'Academy Introduction'],
                ['showAchievements', 'Key Achievements'],
                ['showMissionVision', 'Mission & Vision'],
                ['showPillars', 'Why Choose Us Pillars'],
                ['showTeam', 'Team & Instructors'],
                ['showGallery', 'Campus Gallery Block'],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex items-center gap-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#243652] px-3 py-2.5 text-xs font-semibold text-[#173B63] dark:text-slate-200 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={vis[key]}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      sectionVisibility: { ...p.sectionVisibility, [key]: e.target.checked },
                    }))
                  }
                />
                {label}
              </label>
            ))}
          </div>
        </div>

        {/* Page Intro & Showcase Image */}
        <div className="space-y-4">
          <h2 className="font-display font-bold text-base text-[#173B63] dark:text-white border-b border-[#EAF5FF] dark:border-[#243652] pb-2">
            Page Header & Introduction
          </h2>
          <div>
            <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Page Title</label>
            <input
              type="text"
              required
              value={form.pageTitle}
              onChange={(e) => setForm((p) => ({ ...p, pageTitle: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Page Description</label>
            <textarea
              rows={2}
              value={form.pageDescription}
              onChange={(e) => setForm((p) => ({ ...p, pageDescription: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Intro Eyebrow</label>
              <input
                type="text"
                value={form.introEyebrow}
                onChange={(e) => setForm((p) => ({ ...p, introEyebrow: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Introduction Headline</label>
              <input
                type="text"
                value={form.introTitle}
                onChange={(e) => setForm((p) => ({ ...p, introTitle: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Paragraph 1</label>
            <textarea
              rows={3}
              value={form.introParagraph1}
              onChange={(e) => setForm((p) => ({ ...p, introParagraph1: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1">Paragraph 2</label>
            <textarea
              rows={3}
              value={form.introParagraph2}
              onChange={(e) => setForm((p) => ({ ...p, introParagraph2: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200">
              Academy Showcase Image
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#EAF5FF] dark:bg-[#17263D] border border-[#CFE3F8] dark:border-[#2B4163] text-xs font-semibold text-[#1677D2] dark:text-[#69B7F7] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {uploadingShowcase ? 'Uploading...' : 'Upload Showcase Photo (PNG/JPG/WEBP)'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="sr-only"
                  disabled={uploadingShowcase}
                  onChange={(e) => void handleShowcaseUpload(e.target.files?.[0])}
                />
              </label>
              {form.showcaseImageUrl && (
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, showcaseImageUrl: '' }))}
                  className="text-xs font-semibold text-red-700 dark:text-red-400 hover:underline"
                >
                  Reset to Default
                </button>
              )}
            </div>
            {form.showcaseImageUrl && (
              <div className="w-52 aspect-[16/10] rounded-xl overflow-hidden border border-[#DCEBFA] dark:border-[#243652]">
                <img src={form.showcaseImageUrl} alt="About showcase preview" className="w-full h-full object-cover" />
              </div>
            )}
          </div>
        </div>

        {/* Key Achievements */}
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-[#EAF5FF] dark:border-[#243652] pb-2">
            <h2 className="font-display font-bold text-base text-[#173B63] dark:text-white">
              Key Achievements & Stats
            </h2>
            <button
              type="button"
              onClick={addAchievement}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#EAF5FF] dark:bg-[#17263D] text-xs font-semibold text-[#1677D2] dark:text-[#69B7F7]"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Stat
            </button>
          </div>
          <div className="space-y-2.5">
            {form.achievements.map((ach, idx) => (
              <div key={ach.id} className="grid grid-cols-12 gap-2.5 items-center">
                <input
                  type="text"
                  value={ach.value}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      achievements: p.achievements.map((a, i) =>
                        i === idx ? { ...a, value: e.target.value } : a
                      ),
                    }))
                  }
                  placeholder="1,200+"
                  className="col-span-4 sm:col-span-3 px-3 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm font-bold text-[#173B63] dark:text-slate-100"
                />
                <input
                  type="text"
                  value={ach.label}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      achievements: p.achievements.map((a, i) =>
                        i === idx ? { ...a, label: e.target.value } : a
                      ),
                    }))
                  }
                  placeholder="Students Trained"
                  className="col-span-6 sm:col-span-8 px-3 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() =>
                    setForm((p) => ({
                      ...p,
                      achievements: p.achievements.filter((_, i) => i !== idx),
                    }))
                  }
                  className="col-span-2 sm:col-span-1 p-2 rounded-lg bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 flex items-center justify-center"
                  aria-label="Remove achievement"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Mission & Vision */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200">Mission Statement</label>
            <input
              type="text"
              value={form.missionTitle}
              onChange={(e) => setForm((p) => ({ ...p, missionTitle: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm font-semibold text-[#173B63] dark:text-slate-100"
            />
            <textarea
              rows={3}
              value={form.missionText}
              onChange={(e) => setForm((p) => ({ ...p, missionText: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
            />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200">Vision Statement</label>
            <input
              type="text"
              value={form.visionTitle}
              onChange={(e) => setForm((p) => ({ ...p, visionTitle: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm font-semibold text-[#173B63] dark:text-slate-100"
            />
            <textarea
              rows={3}
              value={form.visionText}
              onChange={(e) => setForm((p) => ({ ...p, visionText: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
            />
          </div>
        </div>

        {/* Pillars */}
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-[#EAF5FF] dark:border-[#243652] pb-2">
            <h2 className="font-display font-bold text-base text-[#173B63] dark:text-white">
              Academic Pillars
            </h2>
            <button
              type="button"
              onClick={addPillar}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#EAF5FF] dark:bg-[#17263D] text-xs font-semibold text-[#1677D2] dark:text-[#69B7F7]"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Pillar
            </button>
          </div>
          <div className="space-y-3">
            {form.pillars.map((pillar, idx) => (
              <div
                key={`pillar-${idx}`}
                className="rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#243652] p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={pillar.title}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        pillars: p.pillars.map((pl, i) =>
                          i === idx ? { ...pl, title: e.target.value } : pl
                        ),
                      }))
                    }
                    className="flex-1 px-3 py-1.5 rounded-lg bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#2B4163] text-sm font-semibold text-[#173B63] dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        pillars: p.pillars.filter((_, i) => i !== idx),
                      }))
                    }
                    className="p-2 rounded-lg bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300"
                    aria-label="Delete pillar"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={pillar.description}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      pillars: p.pillars.map((pl, i) =>
                        i === idx ? { ...pl, description: e.target.value } : pl
                      ),
                    }))
                  }
                  className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#2B4163] text-xs text-[#173B63] dark:text-slate-100"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Team Members & Instructors */}
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-[#EAF5FF] dark:border-[#243652] pb-2">
            <h2 className="font-display font-bold text-base text-[#173B63] dark:text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-[#1677D2] dark:text-[#69B7F7]" />
              Team Members & Instructors
            </h2>
            <button
              type="button"
              onClick={addTeamMember}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#EAF5FF] dark:bg-[#17263D] text-xs font-semibold text-[#1677D2] dark:text-[#69B7F7]"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Member
            </button>
          </div>

          <div className="space-y-3">
            {form.teamMembers.map((member) => (
              <div
                key={member.id}
                className="rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#243652] p-4 space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#173B63] dark:text-slate-200 mb-1">Full Name</label>
                    <input
                      type="text"
                      value={member.name}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          teamMembers: p.teamMembers.map((m) =>
                            m.id === member.id ? { ...m, name: e.target.value } : m
                          ),
                        }))
                      }
                      placeholder="e.g., Muhammad Sohail"
                      className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#173B63] dark:text-slate-200 mb-1">Role / Designation</label>
                    <input
                      type="text"
                      value={member.role}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          teamMembers: p.teamMembers.map((m) =>
                            m.id === member.id ? { ...m, role: e.target.value } : m
                          ),
                        }))
                      }
                      className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#173B63] dark:text-slate-200 mb-1">Short Bio</label>
                  <textarea
                    rows={2}
                    value={member.bio}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        teamMembers: p.teamMembers.map((m) =>
                          m.id === member.id ? { ...m, bio: e.target.value } : m
                        ),
                      }))
                    }
                    className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#2B4163] text-xs text-[#173B63] dark:text-slate-100"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    {member.photoUrl && (
                      <img
                        src={member.photoUrl}
                        alt={member.name || 'Team member'}
                        className="w-9 h-9 rounded-lg object-cover border border-[#DCEBFA]"
                      />
                    )}
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-xs font-semibold text-[#1677D2] dark:text-[#69B7F7] cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingMemberId === member.id ? 'Uploading...' : 'Upload Photo'}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        className="sr-only"
                        onChange={(e) => void handleMemberPhotoUpload(member.id, e.target.files?.[0])}
                      />
                    </label>
                    {member.photoUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setForm((p) => ({
                            ...p,
                            teamMembers: p.teamMembers.map((m) =>
                              m.id === member.id ? { ...m, photoUrl: '' } : m
                            ),
                          }))
                        }
                        className="text-xs font-semibold text-red-700 dark:text-red-400 hover:underline"
                      >
                        Remove Photo
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#173B63] dark:text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={member.published}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            teamMembers: p.teamMembers.map((m) =>
                              m.id === member.id ? { ...m, published: e.target.checked } : m
                            ),
                          }))
                        }
                      />
                      Published
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          teamMembers: p.teamMembers.filter((m) => m.id !== member.id),
                        }))
                      }
                      className="p-1.5 rounded-lg bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300"
                      aria-label="Remove team member"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving || uploadingShowcase}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0] disabled:opacity-60"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save About Us Content'}
        </button>
      </form>
    </div>
  );
}

export function AdminContactTab({ notify }: TabProps) {
  const {
    siteSettings,
    updateSiteSettings,
    contactInquiries,
    updateInquiryStatus,
    replyInquiry,
    deleteInquiry,
  } = useAcademy();
  const [form, setForm] = useState<SiteSettings>(siteSettings);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');

  useEffect(() => {
    setForm(siteSettings);
  }, [siteSettings]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateSiteSettings(form);
      notify('Official contact settings updated across Contact Page, Footer, and WhatsApp.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Validation failed.', true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display font-bold text-2xl text-[#173B63] dark:text-white">
          Contact Page & Inquiry Management
        </h1>
        <p className="text-sm text-[#173B63]/70 dark:text-slate-300 mt-1">
          Configure official contact channels, Contact page text, form submission access, and reply to incoming inquiries.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="max-w-3xl rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-6 sm:p-8 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#243652] px-4 py-3">
          <div>
            <p className="font-display font-bold text-sm text-[#173B63] dark:text-white">
              Public Contact Form Submissions
            </p>
            <p className="text-xs text-[#173B63]/70 dark:text-slate-400">
              Enable or pause the public "Send Us a Message" form on the Contact page.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-bold text-[#1677D2] dark:text-[#69B7F7] cursor-pointer">
            <input
              type="checkbox"
              checked={form.allowContactSubmissions}
              onChange={(e) =>
                setForm((p) => ({ ...p, allowContactSubmissions: e.target.checked }))
              }
            />
            {form.allowContactSubmissions ? 'ENABLED' : 'PAUSED'}
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="flex items-center gap-1.5 text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1.5">
              <Mail className="w-4 h-4 text-[#1677D2] dark:text-[#69B7F7]" />
              Official Email *
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
            />
          </div>
          <div>
            <label className="flex items-center gap-1.5 text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1.5">
              <Phone className="w-4 h-4 text-[#1677D2] dark:text-[#69B7F7]" />
              Phone Number *
            </label>
            <input
              type="text"
              required
              value={form.phoneNumber}
              onChange={(e) => setForm((p) => ({ ...p, phoneNumber: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100 tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="flex items-center gap-1.5 text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1.5">
              <MessageCircle className="w-4 h-4 text-[#1677D2] dark:text-[#69B7F7]" />
              WhatsApp Display Number
            </label>
            <input
              type="text"
              value={form.whatsappDisplay}
              onChange={(e) => setForm((p) => ({ ...p, whatsappDisplay: e.target.value }))}
              placeholder="03285490043"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100 tabular-nums"
            />
          </div>
          <div>
            <label className="flex items-center gap-1.5 text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1.5">
              <MessageCircle className="w-4 h-4 text-[#1677D2] dark:text-[#69B7F7]" />
              WhatsApp International (Digits Only) *
            </label>
            <input
              type="text"
              required
              value={form.whatsappNumber}
              onChange={(e) => setForm((p) => ({ ...p, whatsappNumber: e.target.value }))}
              placeholder="923285490043"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100 font-mono"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1.5">
            Predefined WhatsApp Inquiry Message
          </label>
          <input
            type="text"
            value={form.whatsappDefaultMessage}
            onChange={(e) => setForm((p) => ({ ...p, whatsappDefaultMessage: e.target.value }))}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="flex items-center gap-1.5 text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1.5">
              <MapPin className="w-4 h-4 text-[#1677D2] dark:text-[#69B7F7]" />
              Campus Location / Address *
            </label>
            <input
              type="text"
              required
              value={form.address}
              onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1.5">
              Office Hours
            </label>
            <input
              type="text"
              value={form.officeHours}
              onChange={(e) => setForm((p) => ({ ...p, officeHours: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1.5">
            Google Maps Link URL (Optional)
          </label>
          <input
            type="url"
            value={form.mapEmbedUrl}
            onChange={(e) => setForm((p) => ({ ...p, mapEmbedUrl: e.target.value }))}
            placeholder="https://maps.google.com/?q=..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#EAF5FF] dark:border-[#243652]">
          <div>
            <label className="flex items-center gap-1.5 text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1.5">
              <Linkedin className="w-4 h-4 text-[#1677D2] dark:text-[#69B7F7]" />
              LinkedIn Profile URL
            </label>
            <input
              type="url"
              value={form.linkedinUrl}
              onChange={(e) => setForm((p) => ({ ...p, linkedinUrl: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
            />
          </div>
          <div>
            <label className="flex items-center gap-1.5 text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1.5">
              <TikTokIcon className="w-4 h-4 text-[#1677D2] dark:text-[#69B7F7]" />
              TikTok Profile URL
            </label>
            <input
              type="url"
              value={form.tiktokUrl}
              onChange={(e) => setForm((p) => ({ ...p, tiktokUrl: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
            />
          </div>
        </div>

        {/* Contact Page Copy */}
        <div className="space-y-3 pt-2 border-t border-[#EAF5FF] dark:border-[#243652]">
          <h2 className="font-display font-bold text-sm text-[#173B63] dark:text-white">
            Contact Page Headings & Form Copy
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#173B63] dark:text-slate-200 mb-1">Contact Page Heading</label>
              <input
                type="text"
                value={form.contactPageTitle}
                onChange={(e) => setForm((p) => ({ ...p, contactPageTitle: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#173B63] dark:text-slate-200 mb-1">Contact Form Heading</label>
              <input
                type="text"
                value={form.contactFormTitle}
                onChange={(e) => setForm((p) => ({ ...p, contactFormTitle: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#173B63] dark:text-slate-200 mb-1">Contact Page Description</label>
            <textarea
              rows={2}
              value={form.contactPageDescription}
              onChange={(e) => setForm((p) => ({ ...p, contactPageDescription: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#173B63] dark:text-slate-200 mb-1">Contact Form Subtitle</label>
            <input
              type="text"
              value={form.contactFormSubtitle}
              onChange={(e) => setForm((p) => ({ ...p, contactFormSubtitle: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0] disabled:opacity-60"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Contact Settings'}
        </button>
      </form>

      {/* Incoming Contact Inquiries */}
      <div className="space-y-4">
        <h2 className="font-display font-bold text-xl text-[#173B63] dark:text-white">
          Contact Form Inquiries ({contactInquiries.length})
        </h2>
        {contactInquiries.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-8 text-center text-sm text-[#173B63]/65 dark:text-slate-400">
            No contact form messages received yet.
          </div>
        ) : (
          <div className="space-y-3">
            {contactInquiries.map((inq) => (
              <div
                key={inq.id}
                className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-display font-bold text-sm text-[#173B63] dark:text-white">{inq.name}</span>
                      <a
                        href={`mailto:${inq.email}`}
                        className="text-xs text-[#1677D2] dark:text-[#69B7F7] hover:underline"
                      >
                        {inq.email}
                      </a>
                      <span
                        className={`text-xs font-semibold ${
                          inq.status === 'New'
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {inq.status}
                      </span>
                      <span className="text-[11px] text-[#173B63]/55 dark:text-slate-400">
                        {inq.submittedAt}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-[#173B63]/80 dark:text-slate-300">{inq.subject}</p>
                    <p className="text-sm text-[#173B63]/80 dark:text-slate-300">{inq.message}</p>
                    {inq.adminReply && (
                      <div className="mt-2 rounded-xl bg-[#EAF5FF] dark:bg-[#172C49] border border-[#CFE3F8] dark:border-[#2B4163] px-3.5 py-2.5 text-xs text-[#173B63] dark:text-slate-200">
                        <span className="font-bold text-[#1677D2] dark:text-[#69B7F7]">
                          Saved Coordinator Reply{inq.repliedAt ? ` (${inq.repliedAt})` : ''}:
                        </span>{' '}
                        {inq.adminReply}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setReplyingId(replyingId === inq.id ? null : inq.id);
                        setReplyDraft(inq.adminReply || '');
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#EAF5FF] dark:bg-[#17263D] border border-[#CFE3F8] dark:border-[#2B4163] text-xs font-semibold text-[#1677D2] dark:text-[#69B7F7]"
                    >
                      <Reply className="w-3.5 h-3.5" />
                      {inq.adminReply ? 'Edit Reply' : 'Reply'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await updateInquiryStatus(
                            inq.id,
                            inq.status === 'New' ? 'Reviewed' : 'New'
                          );
                          notify('Inquiry status updated.');
                        } catch (err) {
                          notify(err instanceof Error ? err.message : 'Unable to update inquiry status.', true);
                        }
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F5F9FD] dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-xs font-semibold text-[#173B63] dark:text-slate-200"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {inq.status === 'New' ? 'Mark Reviewed' : 'Reopen'}
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === inq.id}
                      onClick={async () => {
                        setDeletingId(inq.id);
                        try {
                          await deleteInquiry(inq.id);
                          notify('Permanently deleted inquiry.');
                        } catch (err) {
                          notify(err instanceof Error ? err.message : 'Unable to delete inquiry.', true);
                        } finally {
                          setDeletingId((cur) => (cur === inq.id ? null : cur));
                        }
                      }}
                      className="p-2 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/70 text-red-700 dark:text-red-300 disabled:opacity-50"
                      aria-label={`Delete inquiry from ${inq.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {replyingId === inq.id && (
                  <div className="pt-3 border-t border-[#EAF5FF] dark:border-[#243652] space-y-2.5">
                    <textarea
                      rows={2}
                      value={replyDraft}
                      onChange={(e) => setReplyDraft(e.target.value)}
                      placeholder="Write coordinator reply / follow-up log..."
                      className="w-full px-3 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await replyInquiry(inq.id, {
                              adminReply: replyDraft.trim(),
                              status: 'Reviewed',
                            });
                            setReplyingId(null);
                            notify('Reply saved and inquiry marked Reviewed.');
                          } catch (err) {
                            notify(err instanceof Error ? err.message : 'Unable to save reply note.', true);
                          }
                        }}
                        className="px-4 py-1.5 rounded-lg bg-[#1677D2] text-white text-xs font-semibold hover:bg-[#1362B0]"
                      >
                        Save Reply Note
                      </button>
                      <a
                        href={`mailto:${inq.email}?subject=${encodeURIComponent(`Re: ${inq.subject}`)}&body=${encodeURIComponent(replyDraft)}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-xs font-semibold text-[#173B63] dark:text-slate-200"
                      >
                        <Mail className="w-3.5 h-3.5 text-[#1677D2]" />
                        Open Email Client
                      </a>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function LinkListEditor({
  title,
  items,
  onChange,
}: {
  title: string;
  items: NavLinkConfig[];
  onChange: (next: NavLinkConfig[]) => void;
}) {
  const addLink = () => {
    onChange([
      ...items,
      { id: createLocalId('link'), label: 'New Link', path: '/courses', visible: true },
    ]);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-display font-bold text-sm text-[#173B63] dark:text-white">{title}</h3>
        <button
          type="button"
          onClick={addLink}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EAF5FF] dark:bg-[#17263D] text-xs font-semibold text-[#1677D2] dark:text-[#69B7F7]"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Link
        </button>
      </div>
      <div className="space-y-2">
        {items.map((item, idx) => (
          <div
            key={item.id}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#243652] p-2.5"
          >
            <input
              type="text"
              value={item.label}
              onChange={(e) =>
                onChange(items.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)))
              }
              placeholder="Label"
              className="sm:col-span-4 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#2B4163] text-xs font-semibold text-[#173B63] dark:text-slate-100"
            />
            <input
              type="text"
              value={item.path}
              onChange={(e) =>
                onChange(items.map((x, i) => (i === idx ? { ...x, path: e.target.value } : x)))
              }
              placeholder="/courses or https://..."
              className="sm:col-span-4 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#2B4163] text-xs font-mono text-[#173B63] dark:text-slate-100"
            />
            <div className="sm:col-span-4 flex items-center justify-end gap-1">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => onChange(moveItem(items, idx, -1))}
                className="p-1.5 rounded-lg bg-white dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] disabled:opacity-40"
                aria-label="Move link up"
              >
                <ArrowUp className="w-3 h-3" />
              </button>
              <button
                type="button"
                disabled={idx === items.length - 1}
                onClick={() => onChange(moveItem(items, idx, 1))}
                className="p-1.5 rounded-lg bg-white dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] disabled:opacity-40"
                aria-label="Move link down"
              >
                <ArrowDown className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() =>
                  onChange(items.map((x, i) => (i === idx ? { ...x, visible: !x.visible } : x)))
                }
                className={`p-1.5 rounded-lg border ${
                  item.visible
                    ? 'bg-[#1677D2] border-[#1677D2] text-white'
                    : 'bg-white dark:bg-[#17263D] border-[#DCEBFA] dark:border-[#2B4163] text-slate-400'
                }`}
                aria-label={item.visible ? 'Hide link' : 'Show link'}
              >
                {item.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
              </button>
              <button
                type="button"
                onClick={() => onChange(items.filter((_, i) => i !== idx))}
                className="p-1.5 rounded-lg bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300"
                aria-label="Remove link"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminWebsiteSettingsTab({ notify }: TabProps) {
  const { siteSettings, updateSiteSettings, adminAuth } = useAcademy();
  const [form, setForm] = useState<SiteSettings>(siteSettings);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingFavicon, setUploadingFavicon] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [updatingPass, setUpdatingPass] = useState(false);

  useEffect(() => {
    setForm(siteSettings);
  }, [siteSettings]);

  const handleAssetUpload = async (
    field: 'logoUrl' | 'faviconUrl',
    file: File | undefined
  ) => {
    if (!file) return;
    if (field === 'logoUrl') setUploadingLogo(true);
    else setUploadingFavicon(true);
    try {
      const url = await uploadAdminImage(file);
      setForm((p) => ({ ...p, [field]: url }));
      notify(field === 'logoUrl' ? 'Logo uploaded. Save Website Settings to apply.' : 'Favicon uploaded. Save Website Settings to apply.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed.', true);
    } finally {
      if (field === 'logoUrl') setUploadingLogo(false);
      else setUploadingFavicon(false);
    }
  };

  const handleSaveSite = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateSiteSettings({
        ...form,
        navLinks: form.navLinks.filter((l) => l.label.trim() && l.path.trim()),
        footerQuickLinks: form.footerQuickLinks.filter((l) => l.label.trim() && l.path.trim()),
      });
      notify('Global website settings, navigation, and SEO metadata saved.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update website settings.', true);
    } finally {
      setSaving(false);
    }
  };

  const handleUpdatePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      notify('New password must be at least 8 characters.', true);
      return;
    }
    if (newPassword !== confirmPassword) {
      notify('New passwords do not match.', true);
      return;
    }
    setUpdatingPass(true);
    try {
      await apiRequest('/api/admin/auth/password', {
        method: 'POST',
        body: { currentPassword, newPassword },
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      notify('Super Admin password updated securely.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to change password.', true);
    } finally {
      setUpdatingPass(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <h1 className="font-display font-bold text-2xl text-[#173B63] dark:text-white">
          Global Website Settings
        </h1>
        <p className="text-sm text-[#173B63]/70 dark:text-slate-300 mt-1">
          Manage academy logo, favicon, header & footer settings, navigation links, SEO metadata, theme default, and Super Admin security.
        </p>
      </div>

      <form
        onSubmit={handleSaveSite}
        className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-6 sm:p-8 space-y-6"
      >
        <h2 className="font-display font-bold text-lg text-[#173B63] dark:text-white border-b border-[#EAF5FF] dark:border-[#243652] pb-2">
          Branding, Logo & Favicon
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1.5">Academy Name</label>
            <input
              type="text"
              required
              value={form.academyName}
              onChange={(e) => setForm((p) => ({ ...p, academyName: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1.5">Tagline</label>
            <input
              type="text"
              value={form.tagline}
              onChange={(e) => setForm((p) => ({ ...p, tagline: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#243652] p-4 space-y-2.5">
            <label className="block text-xs font-semibold text-[#173B63] dark:text-slate-200">
              Website Logo (PNG/JPG/WEBP)
            </label>
            <div className="flex items-center gap-3">
              {form.logoUrl && (
                <img
                  src={form.logoUrl}
                  alt="Logo preview"
                  className="w-10 h-10 rounded-lg object-contain bg-white border border-[#DCEBFA]"
                />
              )}
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-xs font-semibold text-[#1677D2] dark:text-[#69B7F7] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {uploadingLogo ? 'Uploading...' : 'Upload Logo'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="sr-only"
                  disabled={uploadingLogo}
                  onChange={(e) => void handleAssetUpload('logoUrl', e.target.files?.[0])}
                />
              </label>
              {form.logoUrl && (
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, logoUrl: '' }))}
                  className="text-xs font-semibold text-red-700 dark:text-red-400 hover:underline"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          <div className="rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#243652] p-4 space-y-2.5">
            <label className="block text-xs font-semibold text-[#173B63] dark:text-slate-200">
              Browser Favicon (PNG/WEBP)
            </label>
            <div className="flex items-center gap-3">
              {form.faviconUrl && (
                <img
                  src={form.faviconUrl}
                  alt="Favicon preview"
                  className="w-8 h-8 rounded object-contain bg-white border border-[#DCEBFA]"
                />
              )}
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#17263D] border border-[#DCEBFA] dark:border-[#2B4163] text-xs font-semibold text-[#1677D2] dark:text-[#69B7F7] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {uploadingFavicon ? 'Uploading...' : 'Upload Favicon'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="sr-only"
                  disabled={uploadingFavicon}
                  onChange={(e) => void handleAssetUpload('faviconUrl', e.target.files?.[0])}
                />
              </label>
              {form.faviconUrl && (
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, faviconUrl: '' }))}
                  className="text-xs font-semibold text-red-700 dark:text-red-400 hover:underline"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Header, Footer & Theme Preferences */}
        <div className="space-y-3 pt-2 border-t border-[#EAF5FF] dark:border-[#243652]">
          <h2 className="font-display font-bold text-base text-[#173B63] dark:text-white">
            Header, Footer & Theme Mode
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#173B63] dark:text-slate-200 mb-1">
                Default Website Theme (for new visitors)
              </label>
              <select
                value={form.defaultTheme}
                onChange={(e) =>
                  setForm((p) => ({ ...p, defaultTheme: e.target.value as 'light' | 'dark' }))
                }
                className="w-full px-3 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
              >
                <option value="light">Light Theme (White + Light Blue)</option>
                <option value="dark">Dark Theme (Midnight Navy)</option>
              </select>
            </div>
            <div className="flex flex-col justify-center gap-2 pt-2 sm:pt-4">
              <label className="flex items-center gap-2 text-xs font-semibold text-[#173B63] dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.showHeaderApplyButton}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, showHeaderApplyButton: e.target.checked }))
                  }
                />
                Show "Apply Now" Button in Navigation Header
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold text-[#173B63] dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.showFooter}
                  onChange={(e) => setForm((p) => ({ ...p, showFooter: e.target.checked }))}
                />
                Display Public Website Footer
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold text-[#173B63] dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.admissionsOpen}
                  onChange={(e) => setForm((p) => ({ ...p, admissionsOpen: e.target.checked }))}
                />
                Admissions Open for New Batches
              </label>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1.5">
              Footer Description
            </label>
            <textarea
              rows={2}
              value={form.footerDescription}
              onChange={(e) => setForm((p) => ({ ...p, footerDescription: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#173B63] dark:text-slate-200 mb-1.5">
              Copyright Notice Text
            </label>
            <input
              type="text"
              value={form.copyrightText}
              onChange={(e) => setForm((p) => ({ ...p, copyrightText: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
            />
          </div>
        </div>

        {/* Navigation Menu & Footer Quick Links */}
        <div className="space-y-5 pt-2 border-t border-[#EAF5FF] dark:border-[#243652]">
          <LinkListEditor
            title="Top Navigation Menu Links (Add, Rename, Reorder, Show/Hide)"
            items={form.navLinks}
            onChange={(navLinks) => setForm((p) => ({ ...p, navLinks }))}
          />
          <LinkListEditor
            title="Footer Quick Links"
            items={form.footerQuickLinks}
            onChange={(footerQuickLinks) => setForm((p) => ({ ...p, footerQuickLinks }))}
          />
        </div>

        {/* SEO & Meta Configuration */}
        <div className="space-y-3 pt-2 border-t border-[#EAF5FF] dark:border-[#243652]">
          <h2 className="font-display font-bold text-base text-[#173B63] dark:text-white flex items-center gap-2">
            <Globe className="w-4 h-4 text-[#1677D2] dark:text-[#69B7F7]" />
            SEO Title, Meta Description & Keywords
          </h2>
          <div>
            <label className="block text-xs font-semibold text-[#173B63] dark:text-slate-200 mb-1">
              Browser Title / SEO Title
            </label>
            <input
              type="text"
              value={form.seoTitle}
              onChange={(e) => setForm((p) => ({ ...p, seoTitle: e.target.value }))}
              className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#173B63] dark:text-slate-200 mb-1">
              Meta Description
            </label>
            <textarea
              rows={2}
              value={form.seoDescription}
              onChange={(e) => setForm((p) => ({ ...p, seoDescription: e.target.value }))}
              className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#173B63] dark:text-slate-200 mb-1">
              SEO Keywords (Comma-separated)
            </label>
            <input
              type="text"
              value={form.seoKeywords}
              onChange={(e) => setForm((p) => ({ ...p, seoKeywords: e.target.value }))}
              className="w-full px-3.5 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
            />
          </div>
        </div>

        {/* Social Media Channels */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#EAF5FF] dark:border-[#243652]">
          <div>
            <label className="block text-xs font-semibold text-[#173B63] dark:text-slate-200 mb-1">
              Facebook URL (Optional)
            </label>
            <input
              type="url"
              value={form.facebookUrl}
              onChange={(e) => setForm((p) => ({ ...p, facebookUrl: e.target.value }))}
              placeholder="https://facebook.com/..."
              className="w-full px-3 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-xs text-[#173B63] dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#173B63] dark:text-slate-200 mb-1">
              YouTube URL (Optional)
            </label>
            <input
              type="url"
              value={form.youtubeUrl}
              onChange={(e) => setForm((p) => ({ ...p, youtubeUrl: e.target.value }))}
              placeholder="https://youtube.com/..."
              className="w-full px-3 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-xs text-[#173B63] dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#173B63] dark:text-slate-200 mb-1">
              Instagram URL (Optional)
            </label>
            <input
              type="url"
              value={form.instagramUrl}
              onChange={(e) => setForm((p) => ({ ...p, instagramUrl: e.target.value }))}
              placeholder="https://instagram.com/..."
              className="w-full px-3 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-xs text-[#173B63] dark:text-slate-100"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving || uploadingLogo || uploadingFavicon}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1362B0] disabled:opacity-60"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Global Settings'}
        </button>
      </form>

      {/* Single Super Admin Security */}
      <form
        onSubmit={handleUpdatePassword}
        className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#DCEBFA] dark:border-[#243652] p-6 sm:p-8 space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <KeyRound className="w-5 h-5 text-[#1677D2] dark:text-[#69B7F7]" />
          <h2 className="font-display font-bold text-lg text-[#173B63] dark:text-white">Super Admin Security</h2>
        </div>
        <p className="text-sm text-[#173B63]/75 dark:text-slate-300">
          Active Super Admin Account:{' '}
          <span className="font-semibold text-[#173B63] dark:text-white">{adminAuth.email}</span>
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#173B63] dark:text-slate-200 mb-1">
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#173B63] dark:text-slate-200 mb-1">
              New Password (min 8 chars)
            </label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#173B63] dark:text-slate-200 mb-1">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#F5F9FD] dark:bg-[#0E1829] border border-[#DCEBFA] dark:border-[#2B4163] text-sm text-[#173B63] dark:text-slate-100"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={updatingPass}
          className="px-5 py-2.5 rounded-xl bg-[#173B63] dark:bg-[#1677D2] text-white text-sm font-semibold hover:bg-[#1677D2] dark:hover:bg-[#1362B0] disabled:opacity-60"
        >
          {updatingPass ? 'Updating...' : 'Update Super Admin Password'}
        </button>
      </form>
    </div>
  );
}
