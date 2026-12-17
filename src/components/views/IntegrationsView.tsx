import React from 'react';
import type { IntegrationItem } from '../../types/fleet';

interface IntegrationsViewProps {
  integrations: IntegrationItem[];
  onToggleIntegration: (id: string) => void;
  onConfigureIntegration: (id: string) => void;
}

export const IntegrationsView: React.FC<IntegrationsViewProps> = ({
  integrations,
  onToggleIntegration,
  onConfigureIntegration,
}) => {
  return (
    <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-lg">
      {integrations.map((item) => (
        <article
          key={item.id}
          className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-md"
        >
          <div className="flex items-start justify-between gap-gutter-md">
            <div>
              <h3 className="font-title text-title-lg">{item.name}</h3>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-xs">
                {item.description}
              </p>
            </div>
            <input
              type="checkbox"
              checked={item.enabled}
              onChange={() => onToggleIntegration(item.id)}
              aria-label={`Toggle ${item.name}`}
              className="w-5 h-5 rounded border-light-outline-variant dark:border-dark-outline-variant accent-light-primary dark:accent-dark-primary cursor-pointer shrink-0"
            />
          </div>

          <div className="pt-gutter-sm border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {item.enabled ? `Synced · ${item.lastSynced}` : 'Disabled'}
            </span>
            <button
              type="button"
              onClick={() => onConfigureIntegration(item.id)}
              className="font-label text-label-sm underline underline-offset-4 text-light-on-surface dark:text-dark-on-surface"
            >
              Configure
            </button>
          </div>
        </article>
      ))}
    </section>
  );
};
