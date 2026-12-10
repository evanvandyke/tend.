'use client';

import { useState, useEffect, useRef, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { Checkbox } from '@/components/ui/checkbox';

type Step = 'location' | 'modules' | 'catch-up' | 'notifications' | 'ready';

interface CatchUpItem {
  moduleSlug: string;
  taskSlug: string;
}

interface CatchUpGroup {
  moduleSlug: string;
  moduleName: string;
  tasks: { taskSlug: string; title: string; content: string; closedOn: string }[];
}

interface Module {
  slug: string;
  name: string;
  description: string;
  region?: string;
  taskCount: number;
  enabled: boolean;
  saving?: boolean;
}

const MODULE_COLORS: Record<string, string> = {
  'lawn-utah': 'var(--forest)',
  garden: 'var(--mustard)',
};

function subscribeToDisplayMode(onChange: () => void) {
  const media = window.matchMedia('(display-mode: standalone)');
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

function standaloneDisplay() {
  return window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

function closedDateLabel(date: string) {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
  return outputArray;
}

export default function SetupPage() {
  const router = useRouter();
  const [requestedStep, setStep] = useState<Step>('location');
  const [animating, setAnimating] = useState(false);
  const [direction, setDirection] = useState<'forward' | 'back'>('forward');

  const [zip, setZip] = useState('');
  const [savingZip, setSavingZip] = useState(false);

  const [modules, setModules] = useState<Module[]>([]);
  const [loadingModules, setLoadingModules] = useState(true);
  const pendingToggles = useRef(new Map<string, Promise<boolean>>());
  const [loadingCatchUp, setLoadingCatchUp] = useState(false);
  const [groups, setGroups] = useState<CatchUpGroup[]>([]);
  const [selected, setSelected] = useState<CatchUpItem[]>([]);
  const catchUpSaved = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [notifState, setNotifState] = useState<'idle' | 'loading' | 'granted' | 'denied'>('idle');
  const isStandalone = useSyncExternalStore(subscribeToDisplayMode, standaloneDisplay, () => false);
  const afterCatchUp = isStandalone ? 'notifications' : 'ready';
  const step = requestedStep === 'notifications' ? afterCatchUp : requestedStep;
  const steps: Step[] = ['location', 'modules'];
  if (groups.length) steps.push('catch-up');
  if (isStandalone) steps.push('notifications');
  steps.push('ready');

  function goTo(nextStep: Step, dir: 'forward' | 'back') {
    setError('');
    setDirection(dir);
    setAnimating(true);
    setTimeout(() => {
      setStep(nextStep);
      setAnimating(false);
    }, 200);
  }

  function goBack() {
    goTo(steps[steps.indexOf(step) - 1], 'back');
  }

  // Fetch modules on mount
  useEffect(() => {
    fetch('/api/modules')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setModules(data);
        setLoadingModules(false);
      })
      .catch(() => setLoadingModules(false));
  }, []);

  async function handleSaveZip() {
    if (zip.length !== 5) return;
    setSavingZip(true);
    try {
      await fetch('/api/settings/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locationZip: zip }),
      });
    } catch {
      // Non-blocking — settings can be updated later
    }
    setSavingZip(false);
    goTo('modules', 'forward');
  }

  function handleToggleModule(slug: string, enabled: boolean) {
    if (pendingToggles.current.has(slug)) return;
    setGroups([]);
    setError('');
    setModules((prev) => prev.map((m) => (m.slug === slug ? { ...m, enabled, saving: true } : m)));
    const request = fetch('/api/modules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ moduleSlug: slug, enabled }),
    }).then((response) => {
      if (!response.ok) throw new Error();
      setModules((prev) => prev.map((m) => m.slug === slug ? { ...m, saving: false } : m));
      return true;
    }).catch(() => {
      setModules((prev) => prev.map((m) => m.slug === slug ? { ...m, enabled: !enabled, saving: false } : m));
      setError('Couldn’t save your module choice. Please try again.');
      return false;
    }).finally(() => pendingToggles.current.delete(slug));
    pendingToggles.current.set(slug, request);
  }

  async function handleModulesNext() {
    setLoadingCatchUp(true);
    const toggleResults = await Promise.all(pendingToggles.current.values());
    if (toggleResults.includes(false)) {
      setLoadingCatchUp(false);
      return;
    }
    let nextGroups: CatchUpGroup[] = [];
    try {
      const response = await fetch('/api/onboarding/catch-up', { cache: 'no-store' });
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data.groups)) nextGroups = data.groups;
      }
    } catch {
      // An unavailable checklist can be skipped during setup.
    }
    setGroups(nextGroups);
    setSelected((items) => items.filter((item) => nextGroups.some((group) =>
      group.moduleSlug === item.moduleSlug && group.tasks.some((task) => task.taskSlug === item.taskSlug)
    )));
    goTo(nextGroups.length ? 'catch-up' : afterCatchUp, 'forward');
    setLoadingCatchUp(false);
  }

  function toggleTask(moduleSlug: string, taskSlug: string, checked: boolean) {
    setSelected((items) => checked
      ? [...items, { moduleSlug, taskSlug }]
      : items.filter((item) => item.moduleSlug !== moduleSlug || item.taskSlug !== taskSlug));
  }

  async function finishSetup() {
    if (submitting) return;
    setSubmitting(true);
    setError('');
    let message = 'Couldn’t save your catch-up tasks. Please try again.';
    try {
      if (selected.length && !catchUpSaved.current) {
        const response = await fetch('/api/onboarding/catch-up', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ items: selected }),
        });
        if (response.status === 409) {
          router.push('/now');
          return;
        }
        if (response.status === 400) {
          message = 'Your catch-up list has changed. Go back to Modules to refresh it.';
        }
        if (!response.ok) throw new Error();
        catchUpSaved.current = true;
      }
      message = 'Couldn’t finish setup. Please try again.';
      const response = await fetch('/api/settings/onboarding', { method: 'POST' });
      if (!response.ok) throw new Error();
      router.push('/now');
    } catch {
      setError(message);
      setSubmitting(false);
    }
  }

  async function handleEnableNotifications() {
    setNotifState('loading');
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setNotifState('denied');
        return;
      }

      const registration = await navigator.serviceWorker.ready;
      const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!vapidKey) {
        setNotifState('denied');
        return;
      }

      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey),
      });

      const json = subscription.toJSON();
      await fetch('/api/notifications/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          endpoint: json.endpoint,
          keys: { p256dh: json.keys?.p256dh, auth: json.keys?.auth },
        }),
      });

      await fetch('/api/settings/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pushNotificationsEnabled: true }),
      });

      setNotifState('granted');
    } catch {
      setNotifState('denied');
    }
  }

  const containerStyle: React.CSSProperties = {
    width: '100%',
    maxWidth: 400,
    padding: '0 24px',
    opacity: animating ? 0 : 1,
    transform: animating
      ? direction === 'forward'
        ? 'translateX(20px)'
        : 'translateX(-20px)'
      : 'translateX(0)',
    transition: 'opacity 0.2s ease, transform 0.2s ease',
  };

  const titleStyle: React.CSSProperties = {
    fontFamily: 'var(--font-display)',
    fontSize: 24,
    fontWeight: 600,
    color: 'var(--iron-gall)',
    margin: '0 0 8px 0',
    textAlign: 'center',
  };

  const subtitleStyle: React.CSSProperties = {
    fontFamily: 'var(--font-body)',
    fontSize: 15,
    color: 'var(--text-secondary)',
    textAlign: 'center',
    margin: '0 0 32px 0',
    lineHeight: 1.5,
  };

  const buttonStyle: React.CSSProperties = {
    width: '100%',
    fontFamily: 'var(--font-display)',
    fontSize: 15,
    fontWeight: 600,
    padding: '10px 18px',
    minHeight: 44,
    background: 'var(--forest)',
    color: 'var(--vellum)',
    border: 'none',
    borderRadius: 4,
    cursor: 'pointer',
  };

  const backStyle: React.CSSProperties = {
    fontFamily: 'var(--font-body)',
    fontSize: 14,
    color: 'var(--text-secondary)',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    textDecoration: 'underline',
  };

  const errorMessage = error && (
    <p role="alert" style={{ color: 'var(--error)', fontFamily: 'var(--font-body)', fontSize: 14, marginBottom: 12, textAlign: 'center' }}>
      {error}
    </p>
  );

  return (
    <div style={containerStyle} inert={animating}>
      {/* Step indicator */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          gap: 8,
          marginBottom: 32,
        }}
      >
        {steps.map((s) => (
          <div
            key={s}
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: s === step ? 'var(--forest)' : 'var(--hairline)',
              transition: 'background 0.2s ease',
            }}
          />
        ))}
      </div>

      {step === 'location' && (
        <div>
          <h1 style={titleStyle}>Where are you?</h1>
          <p style={subtitleStyle}>
            Your ZIP code helps us show local weather and calculate frost dates for your garden.
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 24 }}>
            <input
              type="text"
              inputMode="numeric"
              maxLength={5}
              value={zip}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, '').slice(0, 5);
                setZip(val);
              }}
              placeholder="ZIP code"
              style={{
                width: 160,
                fontFamily: 'var(--font-body)',
                fontSize: 18,
                padding: '10px 12px',
                minHeight: 44,
                background: 'var(--vellum)',
                border: '1px solid var(--hairline)',
                borderRadius: 4,
                color: 'var(--iron-gall)',
                textAlign: 'center',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <button
            onClick={handleSaveZip}
            disabled={zip.length !== 5 || savingZip}
            style={{
              ...buttonStyle,
              background: zip.length === 5 ? 'var(--forest)' : 'var(--slate)',
              cursor: zip.length === 5 ? 'pointer' : 'not-allowed',
            }}
          >
            {savingZip ? 'Saving...' : 'Next'}
          </button>
        </div>
      )}

      {step === 'modules' && (
        <div>
          <h1 style={titleStyle}>What do you tend?</h1>
          <p style={subtitleStyle}>
            Turn on the routines you&rsquo;d like to follow. You can change these anytime.
          </p>

          {loadingModules ? (
            <p style={{ textAlign: 'center', fontFamily: 'var(--font-body)', color: 'var(--text-secondary)' }}>
              Loading...
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 24 }}>
              {modules.map((mod) => (
                <div
                  key={mod.slug}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '14px 16px',
                    background: 'var(--vellum)',
                    border: '1px solid var(--hairline)',
                    borderRadius: 4,
                  }}
                >
                  {/* Color dot */}
                  <div
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: '50%',
                      background: MODULE_COLORS[mod.slug] || 'var(--forest)',
                      flexShrink: 0,
                    }}
                  />

                  {/* Text */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontSize: 15,
                        fontWeight: 600,
                        color: 'var(--iron-gall)',
                      }}
                    >
                      {mod.name}
                    </div>
                    <div
                      style={{
                        fontFamily: 'var(--font-body)',
                        fontSize: 13,
                        color: 'var(--text-secondary)',
                        marginTop: 2,
                      }}
                    >
                      {mod.description}
                    </div>
                  </div>

                  {/* Toggle */}
                  <button
                    role="switch"
                    aria-checked={mod.enabled}
                    aria-label={mod.name}
                    disabled={mod.saving || loadingCatchUp}
                    onClick={() => handleToggleModule(mod.slug, !mod.enabled)}
                    style={{
                      width: 44,
                      height: 24,
                      borderRadius: 12,
                      border: 'none',
                      background: mod.enabled ? 'var(--forest)' : 'var(--hairline)',
                      position: 'relative',
                      cursor: 'pointer',
                      flexShrink: 0,
                      transition: 'background 0.2s ease',
                    }}
                  >
                    <div
                      style={{
                        width: 20,
                        height: 20,
                        borderRadius: '50%',
                        background: 'var(--vellum)',
                        position: 'absolute',
                        top: 2,
                        left: mod.enabled ? 22 : 2,
                        transition: 'left 0.2s ease',
                        boxShadow: 'var(--shadow-1)',
                      }}
                    />
                  </button>
                </div>
              ))}
            </div>
          )}

          {errorMessage}
          <button onClick={handleModulesNext} disabled={loadingModules || loadingCatchUp} style={buttonStyle}>
            {loadingCatchUp ? 'Loading...' : 'Next'}
          </button>

          <p style={{ textAlign: 'center', marginTop: 16 }}>
            <button onClick={goBack} disabled={loadingCatchUp} style={backStyle}>
              Back
            </button>
          </p>
        </div>
      )}

      {step === 'catch-up' && (
        <div>
          <h1 style={titleStyle}>Catch up on the season</h1>
          <p style={subtitleStyle}>
            These windows closed in the last few weeks. Check anything you still need to do and we&rsquo;ll
            add it to your tasks. Leave the rest unchecked and we&rsquo;ll consider it handled.
          </p>

          <div style={{ maxHeight: '45dvh', overflowY: 'auto', marginBottom: 24 }}>
            {groups.map(({ moduleSlug, moduleName, tasks }) => (
              <section key={moduleSlug}>
                <h2 style={{
                  display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px',
                  fontFamily: 'var(--font-display)', fontSize: 11, fontWeight: 600,
                  textTransform: 'uppercase', letterSpacing: '0.18em', color: 'var(--text-secondary)',
                }}>
                  <span aria-hidden="true" style={{
                    width: 6, height: 6, borderRadius: '50%', background: MODULE_COLORS[moduleSlug] || 'var(--forest)',
                  }} />
                  {moduleName}
                </h2>
                {tasks.map(({ taskSlug, title, closedOn }) => (
                  <label key={taskSlug} className="hover:bg-[var(--aged-paper)] active:bg-[var(--aged-paper)]" style={{
                    position: 'relative', display: 'flex', alignItems: 'center', minHeight: 60,
                    padding: '4px 16px 4px 4px', cursor: 'pointer', fontFamily: 'var(--font-body)',
                  }}>
                    <Checkbox
                      checked={selected.some((item) => item.moduleSlug === moduleSlug && item.taskSlug === taskSlug)}
                      onChange={(checked) => toggleTask(moduleSlug, taskSlug, checked)}
                      className="shrink-0"
                    />
                    <span>
                      <span style={{ display: 'block', fontSize: 16, color: 'var(--iron-gall)' }}>{title}</span>
                      <span style={{ display: 'block', fontSize: 13, color: 'var(--text-secondary)' }}>
                        Closed {closedDateLabel(closedOn)}
                      </span>
                    </span>
                    <span aria-hidden="true" style={{
                      position: 'absolute', bottom: 0, left: 48, right: 0, height: 0.5, background: 'var(--hairline)',
                    }} />
                  </label>
                ))}
              </section>
            ))}
          </div>

          <button onClick={() => goTo(afterCatchUp, 'forward')} style={buttonStyle}>Next</button>
          <p style={{ textAlign: 'center', marginTop: 16 }}>
            <button onClick={goBack} style={backStyle}>Back</button>
          </p>
        </div>
      )}

      {step === 'notifications' && (
        <div>
          <h1 style={titleStyle}>Stay in the loop</h1>
          <p style={subtitleStyle}>
            Get a weekend summary of what needs attention in your yard, every Friday at 5 PM.
          </p>

          {notifState === 'granted' ? (
            <>
              <div
                style={{
                  textAlign: 'center',
                  fontFamily: 'var(--font-body)',
                  fontSize: 16,
                  color: 'var(--forest)',
                  marginBottom: 24,
                  padding: '16px',
                }}
              >
                You&rsquo;re all set! 🔔
              </div>
              <button onClick={() => goTo('ready', 'forward')} style={buttonStyle}>
                Next
              </button>
            </>
          ) : (
            <div>
              <button
                onClick={handleEnableNotifications}
                disabled={notifState === 'loading'}
                style={{
                  ...buttonStyle,
                  background: notifState === 'loading' ? 'var(--slate)' : 'var(--forest)',
                  cursor: notifState === 'loading' ? 'not-allowed' : 'pointer',
                }}
              >
                {notifState === 'loading' ? 'Enabling...' : 'Enable notifications'}
              </button>

              {notifState === 'denied' && (
                <p
                  style={{
                    fontFamily: 'var(--font-body)',
                    fontSize: 13,
                    color: 'var(--text-secondary)',
                    textAlign: 'center',
                    marginTop: 8,
                  }}
                >
                  Notifications were blocked. You can enable them later in Settings.
                </p>
              )}

              <p style={{ textAlign: 'center', marginTop: 16 }}>
                <button
                  onClick={() => goTo('ready', 'forward')}
                  style={backStyle}
                >
                  Skip
                </button>
              </p>
            </div>
          )}

          <p style={{ textAlign: 'center', marginTop: 16 }}>
            <button onClick={goBack} style={backStyle}>
              Back
            </button>
          </p>
        </div>
      )}

      {step === 'ready' && (
        <div>
          <h1 style={titleStyle}>You&rsquo;re all set</h1>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 32 }}>
            <div>
              <div
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 15,
                  fontWeight: 600,
                  color: 'var(--iron-gall)',
                  marginBottom: 4,
                }}
              >
                Now
              </div>
              <div
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: 14,
                  color: 'var(--text-secondary)',
                  lineHeight: 1.4,
                }}
              >
                Your daily view. Tasks that need attention this week show up here automatically.
              </div>
            </div>

            <div>
              <div
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 15,
                  fontWeight: 600,
                  color: 'var(--iron-gall)',
                  marginBottom: 4,
                }}
              >
                Tasks
              </div>
              <div
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: 14,
                  color: 'var(--text-secondary)',
                  lineHeight: 1.4,
                }}
              >
                One-off and recurring to-dos that aren&rsquo;t part of a bigger project.
              </div>
            </div>

            <div>
              <div
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 15,
                  fontWeight: 600,
                  color: 'var(--iron-gall)',
                  marginBottom: 4,
                }}
              >
                Projects
              </div>
              <div
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: 14,
                  color: 'var(--text-secondary)',
                  lineHeight: 1.4,
                }}
              >
                Multi-step efforts like building a raised bed or installing irrigation.
              </div>
            </div>

            <div>
              <div
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 15,
                  fontWeight: 600,
                  color: 'var(--iron-gall)',
                  marginBottom: 4,
                }}
              >
                Routines
              </div>
              <div
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: 14,
                  color: 'var(--text-secondary)',
                  lineHeight: 1.4,
                }}
              >
                Seasonal care schedules — like lawn care and garden tasks — tailored to your location.
              </div>
            </div>
          </div>

          {errorMessage}
          <button onClick={finishSetup} disabled={submitting} style={buttonStyle}>
            {submitting ? 'Saving...' : <>Let&rsquo;s go</>}
          </button>

          <p style={{ textAlign: 'center', marginTop: 16 }}>
            <button onClick={goBack} disabled={submitting} style={backStyle}>
              Back
            </button>
          </p>
        </div>
      )}
    </div>
  );
}
