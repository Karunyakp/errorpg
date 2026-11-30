import React, { useState } from 'react';
import { Download, Film, Image as ImageIcon, Loader2, Upload, X } from 'lucide-react';

interface PostOfficeStudioProps {
  open: boolean;
  onClose: () => void;
}

type StudioTab = 'image' | 'video';
type ImageResolution = '1K' | '2K' | '4K';
type ImageAspect = '4:3' | '16:9' | '1:1' | '3:4';
type VideoAspect = '16:9' | '9:16';

/**
 * Post Office Art Studio modal providing server-side Gemini tools:
 * - High-resolution botanical watercolor generation (gemini-3-pro-image-preview)
 *   with explicit 1K, 2K, and 4K resolution selector.
 * - Photo-to-video animation (gemini-omni-1.2-flash via Interactions API)
 *   with photo upload and 16:9 / 9:16 aspect ratio selection.
 */
export const PostOfficeStudio: React.FC<PostOfficeStudioProps> = ({ open, onClose }) => {
  const [activeTab, setActiveTab] = useState<StudioTab>('image');

  // Image generation state
  const [imagePrompt, setImagePrompt] = useState(
    'Mallow the tiny mouse watering a blooming apricot bellflower beside a mossy wooden mailbox in morning sunlight',
  );
  const [imageSize, setImageSize] = useState<ImageResolution>('1K');
  const [imageAspect, setImageAspect] = useState<ImageAspect>('4:3');
  const [imageLoading, setImageLoading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);

  // Video animation state
  const [uploadedPreview, setUploadedPreview] = useState<string | null>(null);
  const [uploadedBase64, setUploadedBase64] = useState<string | null>(null);
  const [uploadedMime, setUploadedMime] = useState<string>('image/png');
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [videoPrompt, setVideoPrompt] = useState(
    'Soft breeze sways the wildflowers and petals drift gently across the warm sunlit storybook garden.',
  );
  const [videoAspect, setVideoAspect] = useState<VideoAspect>('16:9');
  const [videoLoading, setVideoLoading] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);

  if (!open) return null;

  const handleGenerateImage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imagePrompt.trim()) {
      setImageError('Please enter a short description of your postcard illustration.');
      return;
    }

    setImageLoading(true);
    setImageError(null);

    try {
      const resp = await fetch('/api/studio/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: imagePrompt,
          imageSize,
          aspectRatio: imageAspect,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setImageError(data.error || 'Could not paint postcard artwork right now.');
        return;
      }
      setGeneratedImageUrl(data.imageUrl);
    } catch {
      setImageError('Network error reaching the Post Office Art Studio.');
    } finally {
      setImageLoading(false);
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setVideoError('Please choose an image file (PNG, JPG, or WebP).');
      return;
    }

    setVideoError(null);
    setUploadedFileName(file.name);
    setUploadedMime(file.type || 'image/png');

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      setUploadedPreview(result);
      setUploadedBase64(result.replace(/^data:[^;]+;base64,/, ''));
    };
    reader.readAsDataURL(file);
  };

  const handleAnimateVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadedBase64) {
      setVideoError('Please upload a photo before animating it into a video.');
      return;
    }

    setVideoLoading(true);
    setVideoError(null);

    try {
      const resp = await fetch('/api/studio/animate-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: uploadedBase64,
          mimeType: uploadedMime,
          prompt: videoPrompt,
          aspectRatio: videoAspect,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setVideoError(data.error || 'Could not animate this photo right now.');
        return;
      }
      setGeneratedVideoUrl(data.videoUrl);
    } catch {
      setVideoError('Network error reaching the Post Office Video Desk.');
    } finally {
      setVideoLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#592A35]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="studio-modal-title"
    >
      <div className="paper-grain max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-[#592A35]/25 bg-[#FFF9EC] p-5 shadow-2xl sm:p-7">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#592A35]/12 pb-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-[#8E535C]">
              VILLAGE POST OFFICE · ART DESK
            </p>
            <h2
              id="studio-modal-title"
              className="mt-1 font-serif text-2xl font-semibold text-[#592A35]"
            >
              Mallow&apos;s Postcard &amp; Lantern Studio
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Postcard Studio"
            className="inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-md border border-[#592A35]/20 bg-[#FFF1CB]/60 text-[#592A35] hover:bg-[#FFF1CB]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Clean Segmented Tabs */}
        <div
          role="tablist"
          aria-label="Studio tools"
          className="mt-5 inline-flex rounded-lg border border-[#592A35]/15 bg-[#FFF1CB]/60 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'image'}
            onClick={() => setActiveTab('image')}
            className={`inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              activeTab === 'image'
                ? 'bg-[#592A35] text-[#FFF9EC]'
                : 'text-[#6B3B45] hover:text-[#592A35]'
            }`}
          >
            <ImageIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Paint Postcard (1K–4K)</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'video'}
            onClick={() => setActiveTab('video')}
            className={`inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              activeTab === 'video'
                ? 'bg-[#592A35] text-[#FFF9EC]'
                : 'text-[#6B3B45] hover:text-[#592A35]'
            }`}
          >
            <Film className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Animate Photo to Video</span>
          </button>
        </div>

        {/* TAB 1: High-Quality Image Generation (gemini-3-pro-image-preview) */}
        {activeTab === 'image' && (
          <form onSubmit={handleGenerateImage} className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="studio-image-prompt"
                className="block text-xs font-semibold tracking-wide text-[#592A35]"
              >
                Postcard Scene Description
              </label>
              <textarea
                id="studio-image-prompt"
                rows={3}
                value={imagePrompt}
                onChange={(e) => setImagePrompt(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#592A35]/20 bg-[#FFF9EC] px-3.5 py-2.5 text-sm text-[#592A35] placeholder:text-[#8E535C]/70"
                placeholder="Describe a storybook village corner, flower, or woodland friend..."
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {/* Explicit Image Size Selector: 1K, 2K, 4K */}
              <fieldset>
                <legend className="text-xs font-semibold tracking-wide text-[#592A35]">
                  Resolution (gemini-3-pro-image-preview)
                </legend>
                <div className="mt-2 flex gap-2">
                  {(['1K', '2K', '4K'] as const).map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setImageSize(size)}
                      aria-pressed={imageSize === size}
                      className={`min-h-[40px] flex-1 cursor-pointer rounded-md border text-xs font-semibold transition-colors ${
                        imageSize === size
                          ? 'border-[#592A35] bg-[#592A35] text-[#FFF9EC]'
                          : 'border-[#592A35]/20 bg-[#FFF1CB]/50 text-[#592A35] hover:bg-[#FFF1CB]'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className="text-xs font-semibold tracking-wide text-[#592A35]">
                  Postcard Aspect Ratio
                </legend>
                <div className="mt-2 flex gap-2">
                  {(['4:3', '16:9', '1:1', '3:4'] as const).map((ratio) => (
                    <button
                      key={ratio}
                      type="button"
                      onClick={() => setImageAspect(ratio)}
                      aria-pressed={imageAspect === ratio}
                      className={`min-h-[40px] flex-1 cursor-pointer rounded-md border text-xs font-semibold transition-colors ${
                        imageAspect === ratio
                          ? 'border-[#592A35] bg-[#592A35] text-[#FFF9EC]'
                          : 'border-[#592A35]/20 bg-[#FFF1CB]/50 text-[#592A35] hover:bg-[#FFF1CB]'
                      }`}
                    >
                      {ratio}
                    </button>
                  ))}
                </div>
              </fieldset>
            </div>

            {imageError && (
              <div
                role="alert"
                className="rounded-md border border-[#B87579] bg-[#F8C9BA]/35 px-4 py-3 text-sm text-[#592A35]"
              >
                {imageError}
              </div>
            )}

            <div className="flex items-center justify-between gap-3">
              <button
                type="submit"
                disabled={imageLoading}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md bg-[#592A35] px-5 py-2.5 text-sm font-semibold text-[#FFF9EC] transition-colors hover:bg-[#6E3643] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {imageLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Painting {imageSize} Postcard...</span>
                  </>
                ) : (
                  <>
                    <ImageIcon className="h-4 w-4" aria-hidden="true" />
                    <span>Generate {imageSize} Postcard</span>
                  </>
                )}
              </button>
            </div>

            {generatedImageUrl && (
              <div className="space-y-3 rounded-lg border border-[#592A35]/15 bg-[#FFF1CB]/40 p-4">
                <img
                  src={generatedImageUrl}
                  alt="Generated botanical storybook postcard illustration"
                  className="max-h-[380px] w-full rounded-md object-contain"
                />
                <div className="flex justify-end">
                  <a
                    href={generatedImageUrl}
                    download={`mallow-postcard-${imageSize.toLowerCase()}.png`}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#592A35]/25 bg-[#FFF9EC] px-4 py-2 text-xs font-semibold text-[#592A35] hover:bg-[#FFF1CB]"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Download {imageSize} Artwork</span>
                  </a>
                </div>
              </div>
            )}
          </form>
        )}

        {/* TAB 2: Photo-to-Video Animation (gemini-omni-1.2-flash via Interactions API) */}
        {activeTab === 'video' && (
          <form onSubmit={handleAnimateVideo} className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="studio-photo-upload"
                className="block text-xs font-semibold tracking-wide text-[#592A35]"
              >
                Upload a Photo to Animate
              </label>
              <div className="mt-2 flex flex-col items-start gap-3 rounded-lg border border-dashed border-[#592A35]/30 bg-[#FFF1CB]/35 p-4 sm:flex-row sm:items-center">
                <label
                  htmlFor="studio-photo-upload"
                  className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-md border border-[#592A35]/25 bg-[#FFF9EC] px-4 py-2 text-xs font-semibold text-[#592A35] hover:bg-[#FFF1CB]"
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  <span>Choose Photo</span>
                </label>
                <input
                  id="studio-photo-upload"
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="sr-only"
                />
                <span className="text-xs text-[#6B3B45]">
                  {uploadedFileName || 'PNG, JPG, or WebP photograph or watercolor drawing'}
                </span>
              </div>

              {uploadedPreview && (
                <div className="mt-3 overflow-hidden rounded-lg border border-[#592A35]/15 bg-[#FFF1CB]/30 p-2">
                  <img
                    src={uploadedPreview}
                    alt="Uploaded starting frame preview"
                    className="max-h-44 w-full rounded object-contain"
                  />
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor="studio-video-prompt"
                className="block text-xs font-semibold tracking-wide text-[#592A35]"
              >
                Motion Direction
              </label>
              <textarea
                id="studio-video-prompt"
                rows={2}
                value={videoPrompt}
                onChange={(e) => setVideoPrompt(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#592A35]/20 bg-[#FFF9EC] px-3.5 py-2.5 text-sm text-[#592A35]"
              />
            </div>

            <fieldset>
              <legend className="text-xs font-semibold tracking-wide text-[#592A35]">
                Video Aspect Ratio (gemini-omni-1.2-flash)
              </legend>
              <div className="mt-2 flex max-w-sm gap-2.5">
                <button
                  type="button"
                  onClick={() => setVideoAspect('16:9')}
                  aria-pressed={videoAspect === '16:9'}
                  className={`min-h-[42px] flex-1 cursor-pointer rounded-md border text-xs font-semibold transition-colors ${
                    videoAspect === '16:9'
                      ? 'border-[#592A35] bg-[#592A35] text-[#FFF9EC]'
                      : 'border-[#592A35]/20 bg-[#FFF1CB]/50 text-[#592A35] hover:bg-[#FFF1CB]'
                  }`}
                >
                  16:9 Landscape
                </button>
                <button
                  type="button"
                  onClick={() => setVideoAspect('9:16')}
                  aria-pressed={videoAspect === '9:16'}
                  className={`min-h-[42px] flex-1 cursor-pointer rounded-md border text-xs font-semibold transition-colors ${
                    videoAspect === '9:16'
                      ? 'border-[#592A35] bg-[#592A35] text-[#FFF9EC]'
                      : 'border-[#592A35]/20 bg-[#FFF1CB]/50 text-[#592A35] hover:bg-[#FFF1CB]'
                  }`}
                >
                  9:16 Portrait
                </button>
              </div>
            </fieldset>

            {videoError && (
              <div
                role="alert"
                className="rounded-md border border-[#B87579] bg-[#F8C9BA]/35 px-4 py-3 text-sm text-[#592A35]"
              >
                {videoError}
              </div>
            )}

            <button
              type="submit"
              disabled={videoLoading}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md bg-[#592A35] px-5 py-2.5 text-sm font-semibold text-[#FFF9EC] transition-colors hover:bg-[#6E3643] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {videoLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Animating ({videoAspect})...</span>
                </>
              ) : (
                <>
                  <Film className="h-4 w-4" aria-hidden="true" />
                  <span>Animate Photo ({videoAspect})</span>
                </>
              )}
            </button>

            {generatedVideoUrl && (
              <div className="space-y-3 rounded-lg border border-[#592A35]/15 bg-[#FFF1CB]/40 p-4">
                <video
                  src={generatedVideoUrl}
                  controls
                  playsInline
                  className="max-h-[380px] w-full rounded-md bg-black/5"
                />
              </div>
            )}
          </form>
        )}
      </div>
    </div>
  );
};
