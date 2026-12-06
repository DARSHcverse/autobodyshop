import { useEffect, useMemo, useRef, useState, type SubmitEvent, type ReactNode } from 'react';
import {
  BODY_TYPES,
  FUEL_TYPES,
  PRICE_TYPES,
  STATUSES,
  TRANSMISSIONS,
  formatKm,
  formatPrice,
  vehicleSlug,
  vehicleTitle,
  type Vehicle,
  type VehicleStatus,
} from '../../lib/vehicles';

type Draft = Omit<Vehicle, 'id' | 'createdAt' | 'updatedAt'>;
type FieldErrors = Partial<Record<keyof Draft, string[]>>;
type Toast = { id: number; text: string; tone: 'ok' | 'error' };

const BLANK: Draft = {
  make: '',
  model: '',
  variant: '',
  year: new Date().getFullYear() - 5,
  bodyType: 'SUV',
  fuelType: 'Petrol',
  transmission: 'Automatic',
  odometer: 0,
  price: 0,
  priceType: 'Drive away',
  badge: '',
  status: 'Available',
  colour: '',
  engine: '',
  seats: 5,
  featured: false,
  images: [],
  description: '',
  features: [],
  vin: '',
  stockNumber: '',
};

const STATUS_STYLE: Record<VehicleStatus, string> = {
  Available: 'bg-ok/10 text-ok',
  Reserved: 'bg-warn/10 text-warn',
  Sold: 'bg-ink/10 text-ink',
  Draft: 'bg-stone/15 text-stone',
};

class ApiError extends Error {
  constructor(message: string, readonly details?: FieldErrors) {
    super(message);
  }
}

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { ...(init?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }), ...init?.headers } });
  if (res.status === 401) {
    window.location.href = '/admin/login';
    throw new ApiError('Session expired.');
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error ?? `Request failed (${res.status})`, data.details);
  return data as T;
}

/** Downscale on the device before upload: phone photos are often 5–10 MB. */
async function prepareImage(file: File, max = 2000): Promise<File> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => {
    throw new Error(`Couldn’t read “${file.name}”. Use a JPEG, PNG or WebP photo.`);
  });
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  const encode = (type: string) => new Promise<Blob | null>((r) => canvas.toBlob(r, type, 0.82));
  let blob = await encode('image/webp');
  if (!blob || blob.type !== 'image/webp') blob = await encode('image/jpeg'); // older Safari can't encode WebP
  if (!blob) throw new Error(`Couldn’t process “${file.name}”.`);
  const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
  return new File([blob], `${file.name.replace(/\.[^.]+$/, '')}.${ext}`, { type: blob.type });
}

// ─── App ─────────────────────────────────────────────────────────────────────

export default function AdminApp({ initialVehicles, storageReady }: { initialVehicles: Vehicle[]; storageReady: boolean }) {
  const [vehicles, setVehicles] = useState(initialVehicles);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<VehicleStatus | 'All'>('All');
  const [editing, setEditing] = useState<Vehicle | 'new' | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Vehicle | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = (text: string, tone: Toast['tone'] = 'ok') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  };

  const stats = useMemo(() => {
    const count = (s: VehicleStatus) => vehicles.filter((v) => v.status === s).length;
    const live = vehicles.filter((v) => v.status === 'Available' || v.status === 'Reserved');
    return {
      Available: count('Available'),
      Reserved: count('Reserved'),
      Sold: count('Sold'),
      Draft: count('Draft'),
      value: live.reduce((sum, v) => sum + v.price, 0),
    };
  }, [vehicles]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return vehicles
      .filter((v) => statusFilter === 'All' || v.status === statusFilter)
      .filter((v) => !q || `${vehicleTitle(v)} ${v.colour} ${v.stockNumber} ${v.vin}`.toLowerCase().includes(q))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [vehicles, query, statusFilter]);

  const replace = (v: Vehicle) => setVehicles((list) => list.map((x) => (x.id === v.id ? v : x)));

  async function quickPatch(v: Vehicle, patch: Partial<Pick<Vehicle, 'status' | 'featured'>>) {
    setBusyId(v.id);
    replace({ ...v, ...patch }); // optimistic
    try {
      const { vehicle } = await api<{ vehicle: Vehicle }>(`/api/admin/vehicles/${v.id}`, { method: 'PATCH', body: JSON.stringify(patch) });
      replace(vehicle);
      toast(`${vehicleTitle(vehicle)} updated`);
    } catch (e) {
      replace(v);
      toast((e as Error).message, 'error');
    } finally {
      setBusyId(null);
    }
  }

  async function remove(v: Vehicle) {
    setConfirmDelete(null);
    setBusyId(v.id);
    try {
      await api(`/api/admin/vehicles/${v.id}`, { method: 'DELETE' });
      setVehicles((list) => list.filter((x) => x.id !== v.id));
      toast(`${vehicleTitle(v)} deleted`);
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-ink text-paper">
        <div className="container-x flex h-16 items-center gap-4">
          <a href="/" className="font-display text-lg tracking-tight">
            Crown <span className="text-gold">Admin</span>
          </a>
          <a href="/inventory" target="_blank" rel="noopener" className="ml-auto hidden text-sm text-chrome hover:text-paper sm:block">
            View website ↗
          </a>
          <form method="post" action="/api/admin/logout">
            <button className="rounded-full border border-white/20 px-4 py-2 text-sm hover:border-gold hover:text-gold">Sign out</button>
          </form>
        </div>
      </header>

      <main className="container-x py-8">
        {!storageReady && (
          <div role="alert" className="mb-6 rounded-2xl border border-warn/30 bg-warn/10 p-4 text-sm text-warn">
            <strong>Storage not connected.</strong> You’re seeing sample cars. Connect a Vercel Blob store to this project (Vercel → Storage → Blob) to save changes.
          </div>
        )}

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl">Inventory</h1>
            <p className="mt-1 text-sm text-stone">Changes appear on the website within about a minute.</p>
          </div>
          <button className="btn btn-gold" onClick={() => setEditing('new')}>
            + Add a car
          </button>
        </div>

        <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {(['Available', 'Reserved', 'Sold', 'Draft'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(statusFilter === s ? 'All' : s)}
              className={`rounded-2xl border p-4 text-left transition ${statusFilter === s ? 'border-ink bg-white' : 'border-line bg-white/60 hover:bg-white'}`}
              aria-pressed={statusFilter === s}
            >
              <dt className="text-xs font-semibold tracking-wider text-stone uppercase">{s}</dt>
              <dd className="mt-1 font-display text-2xl">{stats[s]}</dd>
            </button>
          ))}
          <div className="col-span-2 rounded-2xl bg-ink p-4 text-paper sm:col-span-1">
            <dt className="text-xs font-semibold tracking-wider text-chrome uppercase">Stock value</dt>
            <dd className="mt-1 font-display text-2xl text-gold">{formatPrice(stats.value)}</dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-wrap gap-3">
          <label className="relative min-w-60 flex-1">
            <span className="sr-only">Search</span>
            <input className="field" placeholder="Search make, model, colour, stock no. or VIN…" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          <select className="field w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as VehicleStatus | 'All')} aria-label="Filter by status">
            <option value="All">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>

        <ul className="mt-6 grid gap-3">
          {shown.map((v) => (
            <li key={v.id} className={`grid items-center gap-4 rounded-2xl border border-line bg-white p-3 sm:grid-cols-[7rem_1fr_auto] ${busyId === v.id ? 'opacity-60' : ''}`}>
              <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-ink sm:w-28">
                {v.images[0] ? <img src={v.images[0]} alt="" className="size-full object-cover" loading="lazy" /> : <div className="grid size-full place-items-center text-xs text-chrome">No photo</div>}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate font-body text-base font-semibold tracking-tight">{vehicleTitle(v)}</h2>
                  {v.featured && <span className="rounded-full bg-gold/20 px-2 py-0.5 text-xs font-semibold text-gold-ink">Featured</span>}
                </div>
                <p className="mt-1 text-sm text-stone">
                  {formatPrice(v.price)} · {formatKm(v.odometer)} · {v.transmission} · {v.images.length} photo{v.images.length === 1 ? '' : 's'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label={`Status of ${vehicleTitle(v)}`}
                  className={`rounded-full border-0 px-3 py-2 text-sm font-semibold ${STATUS_STYLE[v.status]}`}
                  value={v.status}
                  disabled={busyId === v.id}
                  onChange={(e) => quickPatch(v, { status: e.target.value as VehicleStatus })}
                >
                  {STATUSES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                <button
                  className="rounded-full border border-line px-3 py-2 text-sm hover:border-ink"
                  disabled={busyId === v.id}
                  onClick={() => quickPatch(v, { featured: !v.featured })}
                  aria-pressed={v.featured}
                  title="Featured cars show first on the homepage"
                >
                  {v.featured ? '★ Featured' : '☆ Feature'}
                </button>
                {v.status !== 'Draft' && (
                  <a className="rounded-full border border-line px-3 py-2 text-sm hover:border-ink" href={`/inventory/${vehicleSlug(v)}`} target="_blank" rel="noopener">
                    View
                  </a>
                )}
                <button className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-paper hover:bg-ink-3" onClick={() => setEditing(v)}>
                  Edit
                </button>
                <button className="rounded-full px-3 py-2 text-sm text-warn hover:bg-warn/10" onClick={() => setConfirmDelete(v)} aria-label={`Delete ${vehicleTitle(v)}`}>
                  Delete
                </button>
              </div>
            </li>
          ))}
          {!shown.length && <li className="rounded-2xl border border-dashed border-line p-10 text-center text-stone">No cars match. Try clearing the search.</li>}
        </ul>
      </main>

      {editing && (
        <VehicleEditor
          vehicle={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(v, isNew) => {
            setVehicles((list) => (isNew ? [v, ...list] : list.map((x) => (x.id === v.id ? v : x))));
            setEditing(null);
            toast(isNew ? `${vehicleTitle(v)} added` : `${vehicleTitle(v)} saved`);
          }}
          toast={toast}
        />
      )}

      {confirmDelete && (
        <Dialog onClose={() => setConfirmDelete(null)} title="Delete this car?">
          <p className="text-ink/80">
            <strong>{vehicleTitle(confirmDelete)}</strong> and its {confirmDelete.images.length} photo(s) will be permanently removed. If it has sold, consider marking it <em>Sold</em> instead.
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <button className="btn btn-ghost-dark" onClick={() => setConfirmDelete(null)} autoFocus>
              Cancel
            </button>
            <button className="btn bg-warn text-white hover:bg-warn/90" onClick={() => remove(confirmDelete)}>
              Delete permanently
            </button>
          </div>
        </Dialog>
      )}

      <div className="fixed right-4 bottom-4 z-[60] grid gap-2" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`rounded-xl px-4 py-3 text-sm font-medium shadow-lg ${t.tone === 'ok' ? 'bg-ink text-paper' : 'bg-warn text-white'}`}>
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Editor ──────────────────────────────────────────────────────────────────

function VehicleEditor({
  vehicle,
  onClose,
  onSaved,
  toast,
}: {
  vehicle: Vehicle | null;
  onClose: () => void;
  onSaved: (v: Vehicle, isNew: boolean) => void;
  toast: (t: string, tone?: 'ok' | 'error') => void;
}) {
  const initial: Draft = vehicle ? { ...vehicle } : BLANK;
  const [draft, setDraft] = useState<Draft>(initial);
  const [featuresText, setFeaturesText] = useState(initial.features.join('\n'));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const uploadedThisSession = useRef<string[]>([]);
  const uploadKey = useRef(vehicle?.id ?? `new-${Date.now().toString(36)}`);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const dirty = JSON.stringify({ ...draft, features: featuresText }) !== JSON.stringify({ ...initial, features: initial.features.join('\n') });

  async function close() {
    if (dirty && !confirm('Discard your changes?')) return;
    const unsaved = uploadedThisSession.current.filter((u) => !initial.images.includes(u));
    if (unsaved.length) api('/api/admin/upload', { method: 'DELETE', body: JSON.stringify({ urls: unsaved }) }).catch(() => {});
    onClose();
  }

  async function submit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    const body: Draft = { ...draft, features: featuresText.split('\n').map((f) => f.trim()).filter(Boolean) };
    try {
      const { vehicle: saved } = await api<{ vehicle: Vehicle }>(vehicle ? `/api/admin/vehicles/${vehicle.id}` : '/api/admin/vehicles', {
        method: vehicle ? 'PUT' : 'POST',
        body: JSON.stringify(body),
      });
      onSaved(saved, !vehicle);
    } catch (err) {
      if (err instanceof ApiError && err.details) setErrors(err.details);
      toast((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  }

  const err = (k: keyof Draft) => errors[k]?.[0];

  return (
    <Dialog onClose={close} title={vehicle ? `Edit ${vehicleTitle(vehicle)}` : 'Add a car'} wide>
      <form onSubmit={submit} className="grid gap-8" noValidate>
        <PhotoManager
          images={draft.images}
          onChange={(imgs) => set('images', imgs)}
          uploadKey={uploadKey.current}
          onUploaded={(url) => uploadedThisSession.current.push(url)}
          toast={toast}
          error={err('images')}
        />

        <Section title="The car">
          <Field label="Make" error={err('make')}>
            <input className="field" value={draft.make} onChange={(e) => set('make', e.target.value)} placeholder="Toyota" required />
          </Field>
          <Field label="Model" error={err('model')}>
            <input className="field" value={draft.model} onChange={(e) => set('model', e.target.value)} placeholder="RAV4" required />
          </Field>
          <Field label="Variant / trim" hint="Optional" error={err('variant')}>
            <input className="field" value={draft.variant} onChange={(e) => set('variant', e.target.value)} placeholder="GX Hybrid AWD" />
          </Field>
          <Field label="Year" error={err('year')}>
            <input className="field" type="number" inputMode="numeric" value={draft.year} onChange={(e) => set('year', Number(e.target.value))} />
          </Field>
          <Field label="Body type">
            <Select value={draft.bodyType} options={BODY_TYPES} onChange={(v) => set('bodyType', v)} />
          </Field>
          <Field label="Kilometres" error={err('odometer')}>
            <input className="field" type="number" inputMode="numeric" min={0} value={draft.odometer} onChange={(e) => set('odometer', Number(e.target.value))} />
          </Field>
          <Field label="Transmission">
            <Select value={draft.transmission} options={TRANSMISSIONS} onChange={(v) => set('transmission', v)} />
          </Field>
          <Field label="Fuel">
            <Select value={draft.fuelType} options={FUEL_TYPES} onChange={(v) => set('fuelType', v)} />
          </Field>
          <Field label="Engine" hint="e.g. 2.5L 4-cyl" error={err('engine')}>
            <input className="field" value={draft.engine} onChange={(e) => set('engine', e.target.value)} />
          </Field>
          <Field label="Colour" error={err('colour')}>
            <input className="field" value={draft.colour} onChange={(e) => set('colour', e.target.value)} />
          </Field>
          <Field label="Seats" error={err('seats')}>
            <input className="field" type="number" inputMode="numeric" min={1} max={15} value={draft.seats} onChange={(e) => set('seats', Number(e.target.value))} />
          </Field>
        </Section>

        <Section title="Price & listing">
          <Field label="Price (AUD)" error={err('price')}>
            <input className="field" type="number" inputMode="numeric" min={0} step={100} value={draft.price} onChange={(e) => set('price', Number(e.target.value))} />
          </Field>
          <Field label="Price type" hint="Victorian law: say if government charges are extra">
            <Select value={draft.priceType} options={PRICE_TYPES} onChange={(v) => set('priceType', v)} />
          </Field>
          <Field label="Status" hint="Draft = hidden from website">
            <Select value={draft.status} options={STATUSES} onChange={(v) => set('status', v)} />
          </Field>
          <Field label="Badge" hint="Optional, e.g. “Low km”, “New arrival”" error={err('badge')}>
            <input className="field" value={draft.badge} maxLength={40} onChange={(e) => set('badge', e.target.value)} />
          </Field>
          <Field label="Stock number" hint="Optional" error={err('stockNumber')}>
            <input className="field" value={draft.stockNumber} onChange={(e) => set('stockNumber', e.target.value)} />
          </Field>
          <Field label="VIN" hint="Optional, 17 characters" error={err('vin')}>
            <input className="field uppercase" value={draft.vin} maxLength={17} onChange={(e) => set('vin', e.target.value.toUpperCase())} />
          </Field>
          <label className="flex items-center gap-3 self-end rounded-xl border border-line bg-white px-4 py-3">
            <input type="checkbox" className="size-5 accent-[var(--color-gold)]" checked={draft.featured} onChange={(e) => set('featured', e.target.checked)} />
            <span className="text-sm font-medium">Feature on homepage</span>
          </label>
        </Section>

        <Section title="Description" cols={1}>
          <Field label="About this car" hint="Shown on the car’s page and read by Google. Leave a blank line between paragraphs." error={err('description')}>
            <textarea className="field min-h-36" value={draft.description} onChange={(e) => set('description', e.target.value)} placeholder="One owner, full service history, new tyres…" />
          </Field>
          <Field label="Features" hint="One per line, e.g. Reversing camera" error={err('features')}>
            <textarea className="field min-h-32" value={featuresText} onChange={(e) => setFeaturesText(e.target.value)} placeholder={'Apple CarPlay\nReversing camera\nCruise control'} />
          </Field>
        </Section>

        <div className="sticky bottom-0 -mx-6 -mb-6 flex justify-end gap-2 border-t border-line bg-paper px-6 py-4 sm:-mx-8 sm:-mb-8 sm:px-8">
          <button type="button" className="btn btn-ghost-dark" onClick={close}>
            Cancel
          </button>
          <button className="btn btn-ink" disabled={saving}>
            {saving ? 'Saving…' : vehicle ? 'Save changes' : 'Add car'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

// ─── Photos ──────────────────────────────────────────────────────────────────

function PhotoManager({
  images,
  onChange,
  uploadKey,
  onUploaded,
  toast,
  error,
}: {
  images: string[];
  onChange: (imgs: string[]) => void;
  uploadKey: string;
  onUploaded: (url: string) => void;
  toast: (t: string, tone?: 'ok' | 'error') => void;
  error?: string | undefined;
}) {
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const latest = useRef(images);
  useEffect(() => {
    latest.current = images;
  }, [images]);

  async function upload(files: FileList | File[]) {
    const list = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (!list.length) return;
    const room = 24 - latest.current.length;
    if (room <= 0) return toast('Maximum 24 photos per car.', 'error');
    const batch = list.slice(0, room);
    setProgress({ done: 0, total: batch.length });
    for (const file of batch) {
      try {
        const form = new FormData();
        form.append('file', await prepareImage(file));
        form.append('vehicleKey', uploadKey);
        const { url } = await api<{ url: string }>('/api/admin/upload', { method: 'POST', body: form });
        onUploaded(url);
        latest.current = [...latest.current, url];
        onChange(latest.current);
      } catch (e) {
        toast((e as Error).message, 'error');
      }
      setProgress((p) => (p ? { ...p, done: p.done + 1 } : p));
    }
    setProgress(null);
  }

  const move = (from: number, to: number) => {
    if (to < 0 || to >= images.length || from === to) return;
    const next = [...images];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item!);
    onChange(next);
  };

  return (
    <section>
      <div className="flex items-baseline justify-between">
        <h3 className="font-body text-lg font-semibold tracking-tight">Photos</h3>
        <p className="text-sm text-stone">{images.length}/24 · first photo is the cover · drag to reorder</p>
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {images.map((src, i) => (
          <li
            key={src}
            draggable
            onDragStart={() => setDragIndex(i)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (dragIndex !== null) move(dragIndex, i);
              setDragIndex(null);
            }}
            className={`group relative aspect-[4/3] cursor-grab overflow-hidden rounded-xl bg-ink ${dragIndex === i ? 'opacity-40' : ''}`}
          >
            <img src={src} alt={`Photo ${i + 1}`} className="size-full object-cover" />
            {i === 0 && <span className="absolute top-2 left-2 rounded-full bg-gold px-2 py-0.5 text-xs font-semibold text-ink">Cover</span>}
            <div className="absolute inset-x-0 bottom-0 flex justify-between gap-1 bg-gradient-to-t from-ink/90 p-2 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
              <div className="flex gap-1">
                <IconBtn label="Move earlier" onClick={() => move(i, i - 1)} disabled={i === 0}>←</IconBtn>
                <IconBtn label="Move later" onClick={() => move(i, i + 1)} disabled={i === images.length - 1}>→</IconBtn>
                {i !== 0 && <IconBtn label="Make cover photo" onClick={() => move(i, 0)}>★</IconBtn>}
              </div>
              <IconBtn label="Remove photo" onClick={() => onChange(images.filter((x) => x !== src))}>✕</IconBtn>
            </div>
          </li>
        ))}
        <li>
          <label
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              if (e.dataTransfer.files.length) upload(e.dataTransfer.files);
            }}
            className={`flex aspect-[4/3] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed text-center text-sm transition ${dragOver ? 'border-gold bg-gold/10' : 'border-line bg-white hover:border-ink'}`}
          >
            <input
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              disabled={!!progress}
              onChange={(e) => {
                if (e.target.files) upload(e.target.files);
                e.target.value = '';
              }}
            />
            {progress ? (
              <span className="font-medium">
                Uploading {progress.done + 1} of {progress.total}…
              </span>
            ) : (
              <>
                <span className="text-2xl">+</span>
                <span className="mt-1 font-medium">Add photos</span>
                <span className="text-xs text-stone">or drop them here</span>
              </>
            )}
          </label>
        </li>
      </ul>
      {error && <p className="mt-2 text-sm text-warn">{error}</p>}
      <p className="mt-2 text-xs text-stone">Tip: landscape photos look best. Start with a front three-quarter shot.</p>
    </section>
  );
}

// ─── Small UI pieces ─────────────────────────────────────────────────────────

function Dialog({ title, onClose, children, wide = false }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className={`m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] overflow-y-auto rounded-[var(--radius-card)] bg-paper p-6 text-ink backdrop:bg-ink/70 backdrop:backdrop-blur-sm sm:p-8 ${wide ? 'max-w-4xl' : 'max-w-md'}`}
      aria-labelledby="dialog-title"
    >
      <div className="mb-6 flex items-start justify-between gap-4">
        <h2 id="dialog-title" className="text-2xl">
          {title}
        </h2>
        <button type="button" onClick={onClose} className="grid size-10 shrink-0 place-items-center rounded-full border border-line hover:border-ink" aria-label="Close">
          ✕
        </button>
      </div>
      {children}
    </dialog>
  );
}

function Section({ title, children, cols = 3 }: { title: string; children: ReactNode; cols?: 1 | 3 }) {
  return (
    <fieldset>
      <legend className="font-body text-lg font-semibold tracking-tight">{title}</legend>
      <div className={`mt-3 grid gap-4 ${cols === 3 ? 'sm:grid-cols-2 lg:grid-cols-3' : ''}`}>{children}</div>
    </fieldset>
  );
}

function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string | undefined; children: ReactNode }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {error ? <span className="mt-1 block text-sm text-warn">{error}</span> : hint ? <span className="mt-1 block text-xs text-stone">{hint}</span> : null}
    </label>
  );
}

function Select<T extends string>({ value, options, onChange }: { value: T; options: readonly T[]; onChange: (v: T) => void }) {
  return (
    <select className="field" value={value} onChange={(e) => onChange(e.target.value as T)}>
      {options.map((o) => (
        <option key={o}>{o}</option>
      ))}
    </select>
  );
}

function IconBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled} className="grid size-8 place-items-center rounded-full bg-paper/90 text-sm text-ink hover:bg-gold disabled:opacity-30">
      {children}
    </button>
  );
}
