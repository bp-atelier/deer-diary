import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Coffee,
  Copy,
  ExternalLink,
  Heart,
  QrCode,
  Smartphone,
  X,
} from 'lucide-react';
import { DeerMark } from '@/components/DeerMark';

/**
 * Easy-to-customize app, developer, and support links.
 */
const ABOUT_CONFIG = {
  appName: 'Deer Diary',
  version: 'v1.0.0',
  tagline: 'A calm, private place to write a quiet thought.',
  developerName: 'Bishu',
  developerNote:
    'Built with care for people who want a serene, distraction-free diary without feeds, streaks, or clutter.',
  websiteUrl: 'https://example.com',
  websiteLabel: 'Visit website',
  tipLabel: 'Leave a tip',
} as const;

/**
 * Easy-to-customize UPI and Buy Me a Coffee details for the Tip view.
 */
const TIP_CONFIG = {
  eyebrow: 'With gratitude',
  title: 'Send a Tip',
  message:
    'Thank you for even opening this page. Deer Diary is completely free and ad-free. If these quiet pages have brought you a moment of calm, any small tip helps keep it alive and growing.',
  qrImagePath: `${import.meta.env.BASE_URL}upi-qr.png`,
  qrPlaceholderLabel: 'Add your UPI QR image at',
  qrPlaceholderPath: 'public/upi-qr.png',
  supportedApps: 'GPay · PhonePe · Paytm · BHIM',
  payeeName: 'Your Name',
  upiId: 'yourname@upi',
  note: 'Tip for Deer Diary',
  coffeeUrl: 'https://buymeacoffee.com/',
  coffeeLabel: 'Buy Me a Coffee',
  footerNote: 'Thank you sincerely for your kindness and support.',
} as const;

type ModalView = 'about' | 'tip';
type LegalSection = 'privacy' | 'terms' | 'storage' | null;

interface AboutModalProps {
  open: boolean;
  onClose: () => void;
}

export function AboutModal({ open, onClose }: AboutModalProps) {
  const [view, setView] = useState<ModalView>('about');
  const [legalTab, setLegalTab] = useState<LegalSection>('privacy');
  const [qrFailed, setQrFailed] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) {
      setView('about');
      setCopied(false);
    }
  }, [open]);

  if (!open) return null;

  const upiHref = `upi://pay?pa=${encodeURIComponent(TIP_CONFIG.upiId)}&pn=${encodeURIComponent(
    TIP_CONFIG.payeeName,
  )}&tn=${encodeURIComponent(TIP_CONFIG.note)}&cu=INR`;

  const handleClose = () => {
    setView('about');
    onClose();
  };

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(TIP_CONFIG.upiId);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = TIP_CONFIG.upiId;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby={view === 'tip' ? 'tip-modal-title' : 'about-modal-title'}
      onClick={handleClose}
    >
      <div
        className={`modal-card ${view === 'tip' ? 'is-tip-view' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        {view === 'about' ? (
          <>
            <div className="modal-header-row">
              <div className="about-hero">
                <div className="about-emblem" aria-hidden="true">
                  <DeerMark size={26} />
                </div>
                <div>
                  <h2 id="about-modal-title" className="about-app-name">
                    <span>{ABOUT_CONFIG.appName}</span>
                    <span className="about-version-pill">{ABOUT_CONFIG.version}</span>
                  </h2>
                  <p className="about-tagline">{ABOUT_CONFIG.tagline}</p>
                </div>
              </div>

              <button
                type="button"
                className="icon-pill-btn"
                style={{ width: 32, height: 32 }}
                onClick={handleClose}
                aria-label="Close About window"
              >
                <X size={16} />
              </button>
            </div>

            <div className="about-section">
              <span className="about-section-label">About the app</span>
              <p className="about-text">
                Deer Diary is a lightweight, offline-first Progressive Web App designed around one
                quiet loop: open, write today’s thoughts, and close. No accounts, no ads, and no
                gamification.
              </p>
            </div>

            <div className="about-section">
              <span className="about-section-label">Developer</span>
              <p className="about-text">
                Created by <strong>{ABOUT_CONFIG.developerName}</strong>.{' '}
                {ABOUT_CONFIG.developerNote}
              </p>
              <div className="about-actions">
                <a
                  href={ABOUT_CONFIG.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="about-link-btn"
                >
                  <ExternalLink size={14} />
                  <span>{ABOUT_CONFIG.websiteLabel}</span>
                </a>
                <button
                  type="button"
                  className="about-link-btn is-tip"
                  onClick={() => setView('tip')}
                >
                  <Heart size={14} />
                  <span>{ABOUT_CONFIG.tipLabel}</span>
                </button>
              </div>
            </div>

            <hr className="about-legal-divider" />

            <div className="about-legal-tabs" role="tablist" aria-label="Policies and legal info">
              {(
                [
                  { id: 'privacy', label: 'Privacy Policy' },
                  { id: 'terms', label: 'Terms of Use' },
                  { id: 'storage', label: 'Local Storage' },
                ] as { id: Exclude<LegalSection, null>; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={legalTab === tab.id}
                  className={`about-legal-tab ${legalTab === tab.id ? 'is-active' : ''}`}
                  onClick={() => setLegalTab(legalTab === tab.id ? null : tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {legalTab === 'privacy' && (
              <div className="about-legal-body" role="tabpanel">
                <p>
                  <strong>Your words stay yours.</strong> Deer Diary does not collect, track,
                  upload, or sell any personal information or diary entries.
                </p>
                <p>
                  There are no user accounts, third-party analytics SDKs, advertising trackers, or
                  remote databases connected to this app.
                </p>
              </div>
            )}

            {legalTab === 'terms' && (
              <div className="about-legal-body" role="tabpanel">
                <p>
                  Deer Diary is provided &ldquo;as is&rdquo; without warranty of any kind. Because
                  all entries are stored locally on your device, clearing browser data or losing the
                  device may remove your entries unless you export a backup.
                </p>
                <p>We recommend periodically exporting a JSON backup from Settings.</p>
              </div>
            )}

            {legalTab === 'storage' && (
              <div className="about-legal-body" role="tabpanel">
                <p>
                  Entries, preferences, and schema metadata are stored inside your browser’s local{' '}
                  <strong>IndexedDB</strong> database (<code>deer-diary-db</code>).
                </p>
                <p>
                  A minimal theme preference is mirrored in <code>localStorage</code> solely to
                  avoid a flash of the wrong theme before the app finishes loading.
                </p>
              </div>
            )}

            <div className="about-copyright">
              © {new Date().getFullYear()} {ABOUT_CONFIG.developerName} · {ABOUT_CONFIG.appName}
            </div>
          </>
        ) : (
          <div className="tip-view">
            <div className="tip-handle" aria-hidden="true" />

            <div className="tip-header">
              <div className="tip-header-left">
                <button
                  type="button"
                  className="icon-pill-btn tip-nav-btn"
                  onClick={() => setView('about')}
                  aria-label="Back to About"
                >
                  <ArrowLeft size={16} />
                </button>
                <div>
                  <span className="tip-eyebrow">{TIP_CONFIG.eyebrow}</span>
                  <h2 id="tip-modal-title" className="tip-title">
                    {TIP_CONFIG.title}
                  </h2>
                </div>
              </div>

              <button
                type="button"
                className="icon-pill-btn tip-nav-btn"
                onClick={handleClose}
                aria-label="Close Tip window"
              >
                <X size={16} />
              </button>
            </div>

            <p className="tip-message">{TIP_CONFIG.message}</p>

            <div className="tip-qr-frame">
              <div className="tip-qr-box">
                {!qrFailed ? (
                  <img
                    src={TIP_CONFIG.qrImagePath}
                    alt="UPI QR code for tipping"
                    className="tip-qr-image"
                    onError={() => setQrFailed(true)}
                  />
                ) : (
                  <div className="tip-qr-placeholder">
                    <QrCode size={40} strokeWidth={1.6} />
                    <span className="tip-qr-placeholder-text">
                      {TIP_CONFIG.qrPlaceholderLabel}
                    </span>
                    <code className="tip-qr-code-pill">{TIP_CONFIG.qrPlaceholderPath}</code>
                  </div>
                )}
              </div>
              <div className="tip-qr-caption">{TIP_CONFIG.supportedApps}</div>
            </div>

            <div className="tip-details-card">
              <div className="tip-detail-row">
                <span className="tip-detail-label">Payee Name</span>
                <span className="tip-detail-value">{TIP_CONFIG.payeeName}</span>
              </div>

              <div className="tip-detail-row">
                <span className="tip-detail-label">UPI ID</span>
                <div className="tip-detail-value-group">
                  <span className="tip-detail-value is-mono">{TIP_CONFIG.upiId}</span>
                  <button
                    type="button"
                    className={`tip-copy-btn ${copied ? 'is-copied' : ''}`}
                    onClick={() => void handleCopyUpi()}
                    aria-label={copied ? 'UPI ID copied' : 'Copy UPI ID'}
                  >
                    {copied ? <Check size={12} /> : <Copy size={12} />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>

              <div className="tip-detail-row">
                <span className="tip-detail-label">Note</span>
                <span className="tip-detail-value">{TIP_CONFIG.note}</span>
              </div>
            </div>

            <div className="tip-actions">
              <a href={upiHref} className="tip-action-btn is-primary">
                <Smartphone size={16} />
                <span>Open UPI App</span>
              </a>

              <a
                href={TIP_CONFIG.coffeeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="tip-action-btn is-secondary"
              >
                <Coffee size={16} />
                <span>{TIP_CONFIG.coffeeLabel}</span>
                <ExternalLink size={13} className="tip-external-icon" />
              </a>
            </div>

            <p className="tip-footer-note">{TIP_CONFIG.footerNote}</p>
          </div>
        )}
      </div>
    </div>
  );
}
