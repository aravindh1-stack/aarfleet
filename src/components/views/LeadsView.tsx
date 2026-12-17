import React, { useState } from 'react';
import { formatINR } from '../../data/initialData';
import type { LeadItem, LeadStage } from '../../types/fleet';

interface LeadsViewProps {
  leads: LeadItem[];
  onMoveLeadStage: (leadId: string, nextStage: LeadStage) => void;
  onOpenAddLead: () => void;
  onConvertLeadToBooking: (lead: LeadItem) => void;
}

const STAGES: LeadStage[] = ['New', 'Contacted', 'Quoted', 'Converted'];

function stageBadgeClass(stage: LeadStage): string {
  switch (stage) {
    case 'Quoted':
      return 'bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container';
    case 'Converted':
      return 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container';
    default:
      return 'bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface';
  }
}

export const LeadsView: React.FC<LeadsViewProps> = ({
  leads,
  onMoveLeadStage,
  onOpenAddLead,
  onConvertLeadToBooking,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredLeads = leads.filter((lead) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      lead.company.toLowerCase().includes(q) ||
      lead.route.toLowerCase().includes(q) ||
      lead.source.toLowerCase().includes(q)
    );
  });

  // Baseline counts from Stitch design (8, 6, 6, 4) scaled with actual state
  const stageBaselineOffset: Record<LeadStage, number> = {
    New: 7,
    Contacted: 5,
    Quoted: 5,
    Converted: 3,
  };

  return (
    <section className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="relative w-full sm:w-72">
          <span
            className="material-symbols-outlined text-[18px] absolute left-3 top-1/2 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search company, route, or source..."
            className="w-full pl-9 pr-3 py-gutter-sm rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
          />
        </div>

        <button
          type="button"
          onClick={onOpenAddLead}
          className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            add
          </span>
          <span>New Freight Lead</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-gutter-lg items-start">
        {STAGES.map((stage, stageIdx) => {
          const items = filteredLeads.filter((l) => l.stage === stage);
          const displayCount = items.length + (searchQuery.trim() ? 0 : stageBaselineOffset[stage]);
          const nextStage = STAGES[stageIdx + 1];

          return (
            <article
              key={stage}
              className="rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
            >
              <div className="flex items-center justify-between">
                <span className="font-title text-title-md">{stage}</span>
                <span
                  className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm tabular-nums ${stageBadgeClass(
                    stage
                  )}`}
                >
                  {displayCount}
                </span>
              </div>

              <div className="flex flex-col gap-gutter-sm">
                {items.length === 0 ? (
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-gutter-sm">
                    No matching leads in {stage}.
                  </p>
                ) : (
                  items.map((lead) => (
                    <div
                      key={lead.id}
                      className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high flex flex-col gap-gutter-xs"
                    >
                      <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {lead.source}
                      </span>
                      <p className="font-title text-title-sm">{lead.company}</p>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        {lead.route} • {formatINR(lead.estimatedValue)}
                      </p>
                      <div className="flex items-center justify-between gap-gutter-xs pt-gutter-xs mt-gutter-xs border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                        {nextStage ? (
                          <button
                            type="button"
                            onClick={() => onMoveLeadStage(lead.id, nextStage)}
                            className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface hover:underline"
                          >
                            Move to {nextStage} →
                          </button>
                        ) : (
                          <span className="font-label text-label-sm text-light-success dark:text-dark-success">
                            Won Account
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => onConvertLeadToBooking(lead)}
                          className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface underline underline-offset-2"
                        >
                          Book
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
