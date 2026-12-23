import * as React from 'react';
import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { TurnstileWidget } from '@/components/TurnstileWidget';
import { submitPublicLead } from '@/src/catalog/api';
import { getAttribution } from '@/src/attribution';
import { trackEvent } from '@/src/analytics';

const ROLES = [
  'Architect / Interior Designer',
  'Carpenter / Fabricator',
  'Dealer / Trader',
  'Builder / Contractor',
  'Homeowner',
  'Other',
] as const;

// Remembers that this browser already shared its details, so repeat downloads
// don't ask again. Holds only a flag -- no personal data is stored.
const UNLOCK_KEY = 'mbros_gallery_unlocked';

function isUnlocked(): boolean {
  try {
    return localStorage.getItem(UNLOCK_KEY) === '1';
  } catch {
    return false;
  }
}

function fileNameFor(title: string, url: string): string {
  const ext = /\.(jpe?g|png|webp)(?:\?|$)/i.exec(url)?.[1]?.toLowerCase() ?? 'jpg';
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'veneer';
  return `mbros-${slug}.${ext}`;
}

async function downloadImage(url: string, filename: string): Promise<void> {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const blobUrl = URL.createObjectURL(await res.blob());
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 10_000);
  } catch {
    // Cross-origin hosts may block fetch; opening the file still lets the
    // visitor save it.
    window.open(url, '_blank', 'noopener');
  }
}

interface DownloadImageDialogProps {
  imageUrl: string;
  productTitle: string;
  children: React.ReactElement<{ onClick?: React.MouseEventHandler }>;
}

export function DownloadImageDialog({ imageUrl, productTitle, children }: DownloadImageDialogProps) {
  const [open, setOpen] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);

  const filename = fileNameFor(productTitle, imageUrl);

  function handleTrigger() {
    if (isUnlocked()) {
      trackEvent('gallery_download', { product: productTitle, gated: false });
      void downloadImage(imageUrl, filename);
      return;
    }
    setError('');
    setOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const name = `${firstName} ${lastName}`.trim();
    if (name.length < 2) return setError('Please enter your name.');
    if (phone.trim().replace(/\D/g, '').length < 8) return setError('Please enter a valid contact number.');
    if (email.trim() && !/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Please enter a valid email address.');
    if (!role) return setError('Please select your role.');
    if (!turnstileToken) return setError('Please complete the verification checkbox.');

    setSubmitting(true);
    try {
      // Creates a normal CRM lead; the Turnstile token is verified once,
      // server-side, by POST /public/leads.
      await submitPublicLead({
        name,
        phone: phone.trim(),
        email: email.trim() || undefined,
        projectName: productTitle,
        message: `Gallery image download: ${productTitle}. Role: ${role}.`,
        botToken: turnstileToken,
        attribution: getAttribution(),
      });
      try {
        localStorage.setItem(UNLOCK_KEY, '1');
      } catch {
        /* storage unavailable: the visitor is simply asked again next time */
      }
      trackEvent('generate_lead', { form: 'gallery_download' });
      setOpen(false);
      await downloadImage(imageUrl, filename);
    } catch (err) {
      console.error(err);
      setError('Something went wrong. Please try again.');
      setTurnstileToken(null);
    } finally {
      setSubmitting(false);
    }
  }

  const fieldClass = 'rounded-none border-wood-light/40 bg-white h-12';
  const labelClass = 'block text-wood-dark uppercase tracking-widest text-xs font-bold mb-2';

  return (
    <>
      {React.cloneElement(children, { onClick: handleTrigger })}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto bg-wood-cream border-wood-light/20 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="font-serif text-3xl text-wood-dark">Download Image</DialogTitle>
            <DialogDescription className="text-wood-medium text-base">
              Share your details and the image downloads right away.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 py-2">
            <div className="text-sm text-wood-medium border border-wood-light/30 bg-white/60 px-4 py-3">
              Product: <span className="font-semibold text-wood-dark">{productTitle}</span>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={labelClass} htmlFor="dl-first">First name</label>
                <Input id="dl-first" autoComplete="given-name" value={firstName} onChange={(e) => setFirstName(e.target.value)} className={fieldClass} />
              </div>
              <div>
                <label className={labelClass} htmlFor="dl-last">Last name</label>
                <Input id="dl-last" autoComplete="family-name" value={lastName} onChange={(e) => setLastName(e.target.value)} className={fieldClass} />
              </div>
            </div>
            <div>
              <label className={labelClass} htmlFor="dl-phone">Contact number</label>
              <Input id="dl-phone" type="tel" autoComplete="tel" placeholder="+91 00000 00000" value={phone} onChange={(e) => setPhone(e.target.value)} className={fieldClass} />
            </div>
            <div>
              <label className={labelClass} htmlFor="dl-email">Email (optional)</label>
              <Input id="dl-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={fieldClass} />
            </div>
            <div>
              <label className={labelClass} htmlFor="dl-role">Select your role</label>
              <select
                id="dl-role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full h-12 px-3 border border-wood-light/40 bg-white text-wood-dark"
              >
                <option value="">Please select…</option>
                {ROLES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
            <TurnstileWidget onToken={setTurnstileToken} />
            <Button
              disabled={submitting || !turnstileToken}
              type="submit"
              className="w-full bg-wood-dark text-wood-cream hover:bg-gold hover:text-wood-dark transition-all duration-300 rounded-none h-14 uppercase tracking-[0.2em] font-bold"
            >
              {submitting ? 'Please wait...' : 'Download'}
            </Button>
            {error && (
              <div className="px-4 py-3 text-sm font-medium border-l-4 border-red-500 text-red-700 bg-red-50">{error}</div>
            )}
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
