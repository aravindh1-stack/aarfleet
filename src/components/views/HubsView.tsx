import React, { useState } from 'react';
import type { HubItem } from '../../types/fleet';

interface HubsViewProps {
  hubs: HubItem[];
  onAddHub: (payload: {
    name: string;
    city: string;
    address: string;
  }) => Promise<void>;
  onDeleteHub: (hubId: string) => Promise<void>;
}

export const HubsView: React.FC<HubsViewProps> = ({
  hubs,
  onAddHub,
  onDeleteHub,
}) => {
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !city.trim()) return;
    setIsSaving(true);
    try {
      await onAddHub({
        name: name.trim(),
        city: city.trim(),
        address: address.trim(),
      });
      setName('');
      setCity('');
      setAddress('');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (hubId: string) => {
    setDeletingId(hubId);
    try {
      await onDeleteHub(hubId);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="w-full grid grid-cols-1 xl:grid-cols-12 gap-gutter-lg items-start">
      <article className="xl:col-span-5 rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl">
        <div className="mb-gutter-lg">
          <h2 className="font-headline text-headline-sm">Add Dispatch Hub</h2>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-xs">
            Maintain your agency&apos;s loading &amp; unloading hubs. Saved hubs appear automatically in Booking Engine.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
          <div>
            <label className="block font-label text-label-md mb-gutter-xs">
              Hub Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Salem Bypass Hub"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md"
            />
          </div>
          <div>
            <label className="block font-label text-label-md mb-gutter-xs">
              City / Area *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Salem, Tamil Nadu"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md"
            />
          </div>
          <div>
            <label className="block font-label text-label-md mb-gutter-xs">
              Yard Address (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. NH-44 Transport Nagar, Plot 12"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md"
            />
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="w-full py-gutter-sm rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 disabled:opacity-60 transition-opacity"
          >
            {isSaving ? 'Saving Hub...' : 'Add Hub'}
          </button>
        </form>
      </article>

      <article className="xl:col-span-7 rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl">
        <div className="flex items-center justify-between mb-gutter-lg">
          <h2 className="font-headline text-headline-sm">
            Configured Hubs ({hubs.length})
          </h2>
        </div>

        {hubs.length === 0 ? (
          <div className="p-gutter-xl rounded-md border border-dashed border-light-outline-variant dark:border-dark-outline-variant text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            No hubs added yet. Add your primary loading or branch hubs on the left.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            {hubs.map((hub) => (
              <div
                key={hub.id}
                className="p-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex items-start justify-between gap-gutter-sm"
              >
                <div className="min-w-0">
                  <p className="font-title text-title-sm truncate">{hub.name}</p>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {hub.city}
                  </p>
                  {hub.address && (
                    <p className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                      {hub.address}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  disabled={deletingId === hub.id}
                  onClick={() => handleDelete(hub.id)}
                  aria-label={`Remove ${hub.name}`}
                  className="p-1.5 rounded-md text-light-error dark:text-dark-error hover:bg-light-error-container/40 disabled:opacity-50 shrink-0"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    delete
                  </span>
                </button>
              </div>
            ))}
          </div>
        )}
      </article>
    </section>
  );
};
