import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  ChevronRight,
  Download,
  FileJson,
  FileText,
  Info,
  Monitor,
  Moon,
  Share,
  ShieldCheck,
  Smartphone,
  Sun,
  Type,
  Upload,
} from 'lucide-react';
import {
  buildImportPlan,
  createSnippet,
  downloadFile,
  exportAsJson,
  exportAsMarkdown,
  exportAsPlainText,
  formatBytes,
  getStorageAdapter,
  getTodayDateKey,
  parseImportJson,
  type ConflictResolution,
  type DateFormat,
  type FontScale,
  type ImportPlan,
  type StorageUsage,
  type ThemeMode,
} from '@/core';
import { THEME_PRESETS, useTheme } from '@/theme';
import { useInstallPrompt } from '@/pwa/useInstallPrompt';
import { AboutModal } from './AboutModal';

export function SettingsView() {
  const { preferences, resolvedThemeId, setThemeMode, setFontScale, updatePreferences } =
    useTheme();
  const { canInstall, isIos, isInstalled, install } = useInstallPrompt();
  const storage = getStorageAdapter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [usage, setUsage] = useState<StorageUsage | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [importPlan, setImportPlan] = useState<ImportPlan | null>(null);
  const [resolutions, setResolutions] = useState<Record<string, ConflictResolution>>({});
  const [aboutOpen, setAboutOpen] = useState(false);

  const refreshUsage = useCallback(async () => {
    const stats = await storage.meta.getStorageUsage();
    setUsage(stats);
  }, [storage]);

  useEffect(() => {
    void refreshUsage();
  }, [refreshUsage]);

  const handleExportJson = async () => {
    const snapshot = await storage.meta.exportSnapshot();
    const json = exportAsJson(snapshot);
    downloadFile(`deer-diary-backup-${getTodayDateKey()}.json`, json, 'application/json');
    setFeedback({
      kind: 'ok',
      text: `Exported ${snapshot.entryCount} ${snapshot.entryCount === 1 ? 'entry' : 'entries'} as JSON backup.`,
    });
  };

  const handleExportMarkdown = async () => {
    const entries = await storage.entries.list();
    const md = exportAsMarkdown(entries);
    downloadFile(`deer-diary-${getTodayDateKey()}.md`, md, 'text/markdown;charset=utf-8');
    setFeedback({
      kind: 'ok',
      text: `Exported ${entries.length} ${entries.length === 1 ? 'entry' : 'entries'} as Markdown.`,
    });
  };

  const handleExportTxt = async () => {
    const entries = await storage.entries.list();
    const txt = exportAsPlainText(entries);
    downloadFile(`deer-diary-${getTodayDateKey()}.txt`, txt, 'text/plain;charset=utf-8');
    setFeedback({
      kind: 'ok',
      text: `Exported ${entries.length} ${entries.length === 1 ? 'entry' : 'entries'} as plain text.`,
    });
  };

  const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const snapshot = parseImportJson(text);
      const existing = await storage.entries.list();
      const plan = buildImportPlan(snapshot, existing);

      const defaults: Record<string, ConflictResolution> = {};
      for (const conflict of plan.conflicts) {
        defaults[conflict.incoming.id] = 'replace-with-import';
      }

      setResolutions(defaults);
      setImportPlan(plan);
      setFeedback(null);
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Could not read that backup file.',
      });
    }
  };

  const handleConfirmImport = async () => {
    if (!importPlan) return;
    const result = await storage.meta.importSnapshot(importPlan.snapshot, resolutions);
    setImportPlan(null);
    setResolutions({});
    await refreshUsage();
    setFeedback({
      kind: 'ok',
      text: `Import complete: ${result.added} added, ${result.updated} updated, ${result.skipped} unchanged or kept.`,
    });
  };

  const activePreset = THEME_PRESETS[resolvedThemeId];

  return (
    <section className="settings-view" aria-label="Settings">
      <div className="section-header">
        <div>
          <h1 className="section-title">Settings</h1>
          <p className="section-subtitle">Calm defaults, local-only data.</p>
        </div>
      </div>

      {/* Theme */}
      <div className="settings-card">
        <h2 className="settings-card-title">
          <Sun size={16} />
          <span>Appearance</span>
        </h2>
        <p className="settings-card-desc">
          Active preset: <strong>{activePreset.name}</strong> — {activePreset.description}
        </p>

        <div className="segmented" role="radiogroup" aria-label="Theme mode">
          {(
            [
              { id: 'system', label: 'System', icon: Monitor },
              { id: 'light', label: 'Meadow', icon: Sun },
              { id: 'dark', label: 'Moonlit', icon: Moon },
            ] as { id: ThemeMode; label: string; icon: typeof Sun }[]
          ).map((opt) => {
            const Icon = opt.icon;
            const active = preferences.themeMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={active}
                className={`segmented-btn ${active ? 'is-active' : ''}`}
                onClick={() => void setThemeMode(opt.id)}
              >
                <Icon size={15} />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Typography */}
      <div className="settings-card">
        <h2 className="settings-card-title">
          <Type size={16} />
          <span>Typography & Canvas</span>
        </h2>
        <p className="settings-card-desc">
          Adjust reading comfort for your writing surface and entry cards.
        </p>

        <div className="segmented" role="radiogroup" aria-label="Font scale">
          {(
            [
              { id: 'compact', label: 'Compact' },
              { id: 'comfortable', label: 'Comfortable' },
              { id: 'relaxed', label: 'Relaxed' },
            ] as { id: FontScale; label: string }[]
          ).map((opt) => {
            const active = preferences.fontScale === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={active}
                className={`segmented-btn ${active ? 'is-active' : ''}`}
                onClick={() => void setFontScale(opt.id)}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="setting-row">
          <div>
            <div className="setting-row-label">Date format</div>
            <div className="setting-row-hint">Shown in the Write header and Entries list.</div>
          </div>
          <select
            aria-label="Date format"
            value={preferences.dateFormat}
            onChange={(e) => void updatePreferences({ dateFormat: e.target.value as DateFormat })}
            className="soft-pill-btn"
            style={{ paddingRight: 16 }}
          >
            <option value="long">Long</option>
            <option value="short">Short</option>
            <option value="iso">ISO (YYYY-MM-DD)</option>
          </select>
        </div>

        <div className="setting-row">
          <div>
            <div className="setting-row-label">Show word count</div>
            <div className="setting-row-hint">Quiet count at the bottom of your entry card.</div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.showWordCount}
            className={`toggle-pill ${preferences.showWordCount ? 'is-on' : ''}`}
            onClick={() => void updatePreferences({ showWordCount: !preferences.showWordCount })}
          >
            <span className="toggle-thumb" />
          </button>
        </div>
      </div>

      {/* Data Portability */}
      <div className="settings-card">
        <h2 className="settings-card-title">
          <Download size={16} />
          <span>Backup & Portability</span>
        </h2>
        <p className="settings-card-desc">
          Export a full JSON backup to move between devices, or a readable Markdown / TXT archive.
        </p>

        <div className="action-grid">
          <button
            type="button"
            className="soft-pill-btn is-accent"
            onClick={() => void handleExportJson()}
          >
            <FileJson size={15} />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            className="soft-pill-btn"
            onClick={() => void handleExportMarkdown()}
          >
            <FileText size={15} />
            <span>Export Markdown</span>
          </button>

          <button
            type="button"
            className="soft-pill-btn"
            onClick={() => void handleExportTxt()}
          >
            <FileText size={15} />
            <span>Export TXT</span>
          </button>

          <button
            type="button"
            className="soft-pill-btn"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={15} />
            <span>Import JSON</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleImportFile(e)}
            style={{ display: 'none' }}
          />
        </div>

        {feedback && (
          <div className={`feedback-banner ${feedback.kind === 'err' ? 'is-error' : ''}`}>
            {feedback.text}
          </div>
        )}
      </div>

      {/* Storage Usage & Privacy */}
      <div className="settings-card">
        <h2 className="settings-card-title">
          <ShieldCheck size={16} />
          <span>Storage & Privacy</span>
        </h2>

        <div className="stats-grid">
          <div className="stat-tile">
            <div className="stat-value">{usage?.entryCount ?? '—'}</div>
            <div className="stat-label">Entries</div>
          </div>
          <div className="stat-tile">
            <div className="stat-value">{usage?.totalWords.toLocaleString() ?? '—'}</div>
            <div className="stat-label">Words</div>
          </div>
          <div className="stat-tile">
            <div className="stat-value">
              {usage ? formatBytes(usage.totalBytesEstimate) : '—'}
            </div>
            <div className="stat-label">Local size</div>
          </div>
        </div>

        <div className="privacy-note">
          <ShieldCheck size={18} />
          <div>
            <strong>Stored locally on this device.</strong> Deer Diary has no accounts, no cloud
            sync, no ads, and no analytics. Everything stays inside your browser’s local IndexedDB
            storage unless you choose to export a backup.
          </div>
        </div>
      </div>

      {/* Install App (hidden when already installed or unsupported) */}
      {!isInstalled && (canInstall || isIos) && (
        <div className="settings-card">
          <h2 className="settings-card-title">
            <Smartphone size={16} />
            <span>Install App</span>
          </h2>
          {canInstall ? (
            <>
              <p className="settings-card-desc">
                Add Deer Diary to your device for a calm, distraction-free window and instant
                offline access.
              </p>
              <div className="action-grid">
                <button
                  type="button"
                  className="soft-pill-btn is-accent"
                  onClick={() => void install()}
                >
                  <Download size={15} />
                  <span>Install Deer Diary</span>
                </button>
              </div>
            </>
          ) : (
            <p className="settings-card-desc" style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span>To install on iPhone or iPad, tap</span>
              <Share size={14} aria-hidden="true" />
              <strong>Share</strong>
              <span>and choose</span>
              <strong>Add to Home Screen</strong>.
            </p>
          )}
        </div>
      )}

      {/* Compact About Launcher (opens pop-up window) */}
      <button
        type="button"
        className="settings-card"
        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', textAlign: 'left' }}
        onClick={() => setAboutOpen(true)}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Info size={16} style={{ color: 'var(--accent-primary)' }} />
          <div>
            <div className="setting-row-label">About Deer Diary</div>
            <div className="setting-row-hint">App details, developer, website, tip & policies</div>
          </div>
        </div>
        <ChevronRight size={17} style={{ color: 'var(--text-tertiary)' }} />
      </button>

      <AboutModal open={aboutOpen} onClose={() => setAboutOpen(false)} />

      {/* Import Conflict Preview Modal */}
      {importPlan && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="import-modal-title"
          onClick={() => setImportPlan(null)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2 id="import-modal-title" className="modal-title">
              Review backup import
            </h2>
            <p className="modal-desc">
              Found <strong>{importPlan.snapshot.entries.length}</strong> entries in this backup:{' '}
              <strong>{importPlan.toAdd.length}</strong> new,{' '}
              <strong>{importPlan.identical.length}</strong> unchanged, and{' '}
              <strong>{importPlan.conflicts.length}</strong>{' '}
              {importPlan.conflicts.length === 1 ? 'conflict' : 'conflicts'}.
            </p>

            {importPlan.conflicts.length > 0 && (
              <div className="conflict-list">
                {importPlan.conflicts.map((conflict) => {
                  const choice = resolutions[conflict.incoming.id] ?? 'keep-existing';
                  return (
                    <div key={conflict.incoming.id} className="conflict-item">
                      <div className="conflict-date">{conflict.incoming.dateKey}</div>
                      <div className="conflict-compare">
                        <div className="conflict-pane">
                          <strong>On this device</strong>
                          {createSnippet(conflict.existing.body, 90)}
                        </div>
                        <div className="conflict-pane">
                          <strong>In backup file</strong>
                          {createSnippet(conflict.incoming.body, 90)}
                        </div>
                      </div>
                      <div className="segmented" style={{ marginTop: 2 }}>
                        {(
                          [
                            { id: 'keep-existing', label: 'Keep local' },
                            { id: 'replace-with-import', label: 'Use backup' },
                            { id: 'keep-both', label: 'Keep both' },
                          ] as { id: ConflictResolution; label: string }[]
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            className={`segmented-btn ${choice === opt.id ? 'is-active' : ''}`}
                            style={{ fontSize: '0.74rem', padding: '6px 8px' }}
                            onClick={() =>
                              setResolutions((prev) => ({
                                ...prev,
                                [conflict.incoming.id]: opt.id,
                              }))
                            }
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="modal-actions">
              <button
                type="button"
                className="soft-pill-btn"
                onClick={() => setImportPlan(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="soft-pill-btn is-accent"
                onClick={() => void handleConfirmImport()}
              >
                Import entries
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
