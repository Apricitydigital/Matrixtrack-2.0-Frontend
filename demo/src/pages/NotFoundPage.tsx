import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export default function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="rounded-card border border-line bg-card p-6 sm:p-8">
        <h1 className="text-2xl font-bold">{t('notFound.title')}</h1>
        <p className="mt-2">{t('notFound.body')}</p>
        <Link to="/" className="mt-6 inline-block font-semibold text-teal-ink underline underline-offset-4">
          {t('notFound.back')}
        </Link>
      </div>
    </div>
  );
}
