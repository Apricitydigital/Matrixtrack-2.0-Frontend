import { useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { CalendarCheck, CheckCircle2, Lock, MessageCircle } from 'lucide-react';
import { BOOKINGS_URL, WHATSAPP_NUMBER } from '../config';
import { cityLabel, isRealCity } from '../lib/city';
import { PageHeader } from '../components/layout/PageHeader';
import { Card } from '../components/ui/Card';

type Slot = 'morning' | 'afternoon' | 'evening';
interface Booking {
  name: string;
  designation: string;
  city: string;
  phone: string;
  date: string;
  slot: Slot;
}
type Errors = Partial<Record<keyof Booking, string>>;

const STORAGE_KEY = 'mt-demo-bookings';
const SLOTS: Slot[] = ['morning', 'afternoon', 'evening'];

function tomorrowIso(): string {
  const d = new Date(Date.now() + 330 * 60_000 + 86_400_000); // IST tomorrow
  return d.toISOString().slice(0, 10);
}

/** Keep the last 10 digits of an Indian mobile number (drops +91, spaces, dashes). */
const normalisePhone = (v: string) => v.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');

/** Saves to this browser only. Returns false when storage is blocked (private mode, policies). */
function saveLocally(b: Booking): boolean {
  try {
    const list = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as unknown[];
    list.push({ ...b, savedAt: new Date().toISOString() });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

export default function BookPage() {
  const { t, i18n } = useTranslation();
  const ids = { name: useId(), designation: useId(), city: useId(), phone: useId(), date: useId(), slot: useId() };
  const [form, setForm] = useState<Booking>({ name: '', designation: '', city: isRealCity ? cityLabel(t) : '', phone: '', date: '', slot: 'morning' });
  const [errors, setErrors] = useState<Errors>({});
  const [saved, setSaved] = useState<{ stored: boolean } | null>(null);
  const summaryRef = useRef<HTMLParagraphElement>(null);
  const minDate = useMemo(tomorrowIso, []);

  const set = (k: keyof Booking) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const validate = (): Errors => {
    const e: Errors = {};
    for (const k of ['name', 'designation', 'city'] as const) if (!form[k].trim()) e[k] = t('book.errors.required');
    if (normalisePhone(form.phone).length !== 10) e.phone = t('book.errors.phone');
    if (!form.date || form.date < minDate) e.date = t('book.errors.date');
    return e;
  };

  const onSubmit = (ev: FormEvent) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    const clean = { ...form, phone: normalisePhone(form.phone) };
    setForm(clean);
    setSaved({ stored: saveLocally(clean) });
    // Also send to our Google Sheet (Apps Script). text/plain + no-cors avoids a preflight the script cannot answer.
    if (BOOKINGS_URL)
      fetch(BOOKINGS_URL, { method: 'POST', mode: 'no-cors', body: JSON.stringify({ ...clean, lang: i18n.language }) }).catch(() => {});
  };

  const dateLabel = form.date
    ? new Intl.DateTimeFormat(i18n.language === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'long', year: 'numeric' }).format(
        new Date(`${form.date}T12:00:00`),
      )
    : '';
  const message = t('book.message', {
    name: form.name.trim(),
    designation: form.designation.trim(),
    city: form.city.trim(),
    phone: form.phone,
    date: dateLabel,
    slot: t(`book.slots.${form.slot}`),
  });
  const waLink = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

  const field = (k: keyof Booking, label: string, input: React.ReactNode, hint?: string) => (
    <div>
      <label htmlFor={ids[k]} className="block text-sm font-semibold text-navy">
        {label}
      </label>
      {hint && (
        <p id={`${ids[k]}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      )}
      <div className="mt-1">{input}</div>
      {errors[k] && (
        <p id={`${ids[k]}-err`} className="mt-1 text-sm font-semibold text-rose-ink">
          {errors[k]}
        </p>
      )}
    </div>
  );
  const inputCls = (k: keyof Booking) =>
    `w-full rounded-lg border bg-card px-3 py-2.5 text-base text-navy ${errors[k] ? 'border-act' : 'border-line'}`;
  const describedBy = (k: keyof Booking, hint = false) =>
    [hint ? `${ids[k]}-hint` : '', errors[k] ? `${ids[k]}-err` : ''].filter(Boolean).join(' ') || undefined;

  return (
    <div className="mx-auto max-w-3xl space-y-4 px-4 py-6 sm:space-y-6 sm:px-6 sm:py-8">
      <PageHeader eyebrow={t('book.eyebrow')} title={t('book.title')} sub={t('book.body')} />

      {saved ? (
        <Card>
          <div className="flex items-start gap-3">
            <CheckCircle2 aria-hidden="true" className="size-6 shrink-0 text-teal-ink" />
            <div>
              <h2 className="text-lg font-bold" tabIndex={-1} ref={(el) => el?.focus()}>
                {t('book.saved.title')}
              </h2>
              <p className="mt-1 text-sm">{saved.stored ? t('book.saved.body') : t('book.saved.storageOff')}</p>
            </div>
          </div>
          <pre className="mt-4 rounded-lg bg-hero p-3 font-sans text-sm whitespace-pre-wrap text-navy">{message}</pre>
          <div className="mt-4 flex flex-wrap gap-2">
            <a
              href={waLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#1f7a4d] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#186640]"
            >
              <MessageCircle aria-hidden="true" className="size-4" />
              {t('book.saved.whatsapp')}
            </a>
            <button
              type="button"
              onClick={() => setSaved(null)}
              className="rounded-full border border-line px-5 py-2.5 text-sm font-semibold text-navy hover:bg-hero"
            >
              {t('book.saved.edit')}
            </button>
          </div>
        </Card>
      ) : (
        <Card>
          <form noValidate onSubmit={onSubmit} className="space-y-4">
            {Object.keys(errors).length > 0 && (
              <p ref={summaryRef} tabIndex={-1} role="alert" className="rounded-lg bg-rose-wash px-3 py-2 text-sm font-semibold text-rose-ink">
                {t('book.errors.summary')}
              </p>
            )}
            {field('name', t('book.fields.name'), (
              <input id={ids.name} className={inputCls('name')} value={form.name} onChange={set('name')} autoComplete="name" aria-invalid={!!errors.name} aria-describedby={describedBy('name')} />
            ))}
            {field('designation', t('book.fields.designation'), (
              <input id={ids.designation} className={inputCls('designation')} value={form.designation} onChange={set('designation')} autoComplete="organization-title" aria-invalid={!!errors.designation} aria-describedby={describedBy('designation', true)} />
            ), t('book.fields.designationHint'))}
            {field('city', t('book.fields.city'), (
              <input id={ids.city} className={inputCls('city')} value={form.city} onChange={set('city')} autoComplete="address-level2" aria-invalid={!!errors.city} aria-describedby={describedBy('city')} />
            ))}
            {field('phone', t('book.fields.whatsapp'), (
              <input id={ids.phone} className={inputCls('phone')} value={form.phone} onChange={set('phone')} type="tel" inputMode="numeric" autoComplete="tel-national" aria-invalid={!!errors.phone} aria-describedby={describedBy('phone', true)} />
            ), t('book.fields.whatsappHint'))}
            <div className="grid gap-4 sm:grid-cols-2">
              {field('date', t('book.fields.date'), (
                <input id={ids.date} className={inputCls('date')} value={form.date} onChange={set('date')} type="date" min={minDate} aria-invalid={!!errors.date} aria-describedby={describedBy('date')} />
              ))}
              {field('slot', t('book.fields.slot'), (
                <select id={ids.slot} className={inputCls('slot')} value={form.slot} onChange={set('slot')}>
                  {SLOTS.map((s) => (
                    <option key={s} value={s}>
                      {t(`book.slots.${s}`)}
                    </option>
                  ))}
                </select>
              ))}
            </div>
            <p className="flex items-start gap-2 text-xs text-muted">
              <Lock aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
              {t('book.privacy')}
            </p>
            <button type="submit" className="inline-flex items-center gap-2 rounded-full bg-navy px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-soft">
              <CalendarCheck aria-hidden="true" className="size-4" />
              {t('book.submit')}
            </button>
          </form>
        </Card>
      )}
    </div>
  );
}
