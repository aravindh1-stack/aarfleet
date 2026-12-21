import React, { useEffect, useState } from 'react';
import type {
  AuthUser,
  CompanyWorkspace,
  GstInvoice,
  IntegrationItem,
  IntegrationsSettingsTab,
} from '../../types/fleet';

interface IntegrationsSettingsViewProps {
  activeTab: IntegrationsSettingsTab;
  integrations: IntegrationItem[];
  company: CompanyWorkspace;
  currentUser: AuthUser;
  isDark: boolean;
  invoices: GstInvoice[];
  onNavigateOffice: (path: string) => void;
  onToggleTheme: () => void;
  onToggleIntegration: (id: string) => void;
  onConfigureIntegration: (id: string) => void;
  onSaveCompanySettings: (updated: CompanyWorkspace) => void;
  onExportAccountingCsv: () => void;
}

export const IntegrationsSettingsView: React.FC<IntegrationsSettingsViewProps> = ({
  activeTab,
  integrations,
  company,
  currentUser,
  isDark,
  invoices,
  onNavigateOffice,
  onToggleTheme,
  onToggleIntegration,
  onConfigureIntegration,
  onSaveCompanySettings,
  onExportAccountingCsv,
}) => {
  const [name, setName] = useState(company.name);
  const [hubCity, setHubCity] = useState(company.hub_city);
  const [gstin, setGstin] = useState(company.gstin);
  const [stateCode, setStateCode] = useState(company.state_code);
  const [invoicePrefix, setInvoicePrefix] = useState(company.invoice_prefix);
  const [fcAlertDays, setFcAlertDays] = useState(company.fc_alert_days);
  const [permitAlertDays, setPermitAlertDays] = useState(company.permit_alert_days);
  const [minMileage, setMinMileage] = useState(company.min_mileage_km_l);
  const [cgstEnabled, setCgstEnabled] = useState(company.cgst_enabled ?? true);
  const [cgstRate, setCgstRate] = useState(company.cgst_rate ?? 6);
  const [cgstCode, setCgstCode] = useState(company.cgst_code ?? '996511');
  const [sgstEnabled, setSgstEnabled] = useState(company.sgst_enabled ?? true);
  const [sgstRate, setSgstRate] = useState(company.sgst_rate ?? 6);
  const [sgstCode, setSgstCode] = useState(company.sgst_code ?? '996511');
  const [igstEnabled, setIgstEnabled] = useState(company.igst_enabled ?? true);
  const [igstRate, setIgstRate] = useState(company.igst_rate ?? 12);
  const [igstCode, setIgstCode] = useState(company.igst_code ?? '996511');
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  useEffect(() => {
    setName(company.name);
    setHubCity(company.hub_city);
    setGstin(company.gstin);
    setStateCode(company.state_code);
    setInvoicePrefix(company.invoice_prefix);
    setFcAlertDays(company.fc_alert_days);
    setPermitAlertDays(company.permit_alert_days);
    setMinMileage(company.min_mileage_km_l);
    setCgstEnabled(company.cgst_enabled ?? true);
    setCgstRate(company.cgst_rate ?? 6);
    setCgstCode(company.cgst_code ?? '996511');
    setSgstEnabled(company.sgst_enabled ?? true);
    setSgstRate(company.sgst_rate ?? 6);
    setSgstCode(company.sgst_code ?? '996511');
    setIgstEnabled(company.igst_enabled ?? true);
    setIgstRate(company.igst_rate ?? 12);
    setIgstCode(company.igst_code ?? '996511');
  }, [company]);

  const tabClass = (active: boolean) =>
    `px-gutter-md py-gutter-xs rounded-sm font-label text-label-md transition-colors duration-state-change whitespace-nowrap shrink-0 ${
      active
        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
    }`;

  const handleSettingsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSettings(true);
    try {
      await onSaveCompanySettings({
        ...company,
        name: name.trim() || company.name,
        hub_city: hubCity.trim() || company.hub_city,
        gstin: gstin.trim().toUpperCase(),
        state_code: stateCode.trim(),
        invoice_prefix: invoicePrefix.trim().toUpperCase(),
        fc_alert_days: Math.max(1, Number(fcAlertDays)),
        permit_alert_days: Math.max(1, Number(permitAlertDays)),
        min_mileage_km_l: Math.max(1, Number(minMileage)),
        cgst_enabled: cgstEnabled,
        cgst_rate: cgstEnabled ? Math.max(0, Number(cgstRate)) : 0,
        cgst_code: cgstCode.trim(),
        sgst_enabled: sgstEnabled,
        sgst_rate: sgstEnabled ? Math.max(0, Number(sgstRate)) : 0,
        sgst_code: sgstCode.trim(),
        igst_enabled: igstEnabled,
        igst_rate: igstEnabled ? Math.max(0, Number(igstRate)) : 0,
        igst_code: igstCode.trim(),
      });
    } finally {
      setIsSavingSettings(false);
    }
  };

  return (
    <section className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div
          className="inline-flex p-gutter-xs rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'integrations'}
            onClick={() => onNavigateOffice('/office/integrations')}
            className={tabClass(activeTab === 'integrations')}
          >
            Integrations
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'settings'}
            onClick={() => onNavigateOffice('/office/settings')}
            className={tabClass(activeTab === 'settings')}
          >
            Profile &amp; Settings
          </button>
        </div>

        <button
          type="button"
          onClick={onExportAccountingCsv}
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 font-label text-label-md hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            download
          </span>
          <span>Export Tally / Zoho Ledger ({invoices.length})</span>
        </button>
      </div>

      {activeTab === 'integrations' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-lg">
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
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="w-full grid grid-cols-1 xl:grid-cols-12 gap-gutter-lg items-start">
          {/* Left Column (4 cols): User Profile & Appearance Card */}
          <article className="xl:col-span-4 rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
            <div className="flex items-center gap-gutter-md">
              <div className="w-12 h-12 shrink-0 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-headline font-bold text-title-md">
                {currentUser.name
                  .trim()
                  .split(/\s+/)
                  .map((p) => p[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
              <div className="min-w-0">
                <h2 className="font-headline text-headline-sm truncate">{currentUser.name}</h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                  {currentUser.email}
                </p>
                <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high font-label text-[11px] uppercase tracking-wider">
                  {currentUser.role}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-gutter-sm pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant">
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Interface Appearance
              </p>
              <div className="grid grid-cols-2 p-1 rounded-md bg-light-surface-container dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant">
                <button
                  type="button"
                  onClick={() => {
                    if (isDark) onToggleTheme();
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-sm font-label text-label-md transition-colors ${
                    !isDark
                      ? 'bg-light-primary text-light-on-primary'
                      : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    light_mode
                  </span>
                  Light
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!isDark) onToggleTheme();
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-sm font-label text-label-md transition-colors ${
                    isDark
                      ? 'bg-dark-primary text-dark-on-primary'
                      : 'text-light-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    dark_mode
                  </span>
                  Dark
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-gutter-md pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant">
              <div>
                <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Username
                </p>
                <p className="font-mono text-mono-sm mt-0.5">{currentUser.username}</p>
              </div>
              <div>
                <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Role &amp; Title
                </p>
                <p className="font-body text-body-sm mt-0.5">{currentUser.title}</p>
              </div>
              <div>
                <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Hub Location
                </p>
                <p className="font-body text-body-sm mt-0.5">{company.hub_city}</p>
              </div>
            </div>
          </article>

          {/* Right Column (8 cols): Company Workspace & GST Configuration */}
          <article className="xl:col-span-8 rounded-lg bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl">
          <div className="mb-gutter-lg">
            <h2 className="font-headline text-headline-sm">
              Company Workspace &amp; GST Configuration
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-xs">
              Tenant ID:{' '}
              <span className="font-mono text-mono-sm">{company.company_id}</span>
            </p>
          </div>

          <form
            onSubmit={handleSettingsSubmit}
            className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg"
          >
            <div>
              <label className="block font-label text-label-md mb-gutter-xs">
                Company Workspace Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md"
              />
            </div>
            <div>
              <label className="block font-label text-label-md mb-gutter-xs">
                Primary Hub City
              </label>
              <input
                type="text"
                required
                value={hubCity}
                onChange={(e) => setHubCity(e.target.value)}
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md"
              />
            </div>
            <div>
              <label className="block font-label text-label-md mb-gutter-xs">
                Company GSTIN
              </label>
              <input
                type="text"
                required
                value={gstin}
                onChange={(e) => setGstin(e.target.value)}
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-mono text-mono-sm"
              />
            </div>
            <div>
              <label className="block font-label text-label-md mb-gutter-xs">
                GST State Code
              </label>
              <input
                type="text"
                required
                value={stateCode}
                onChange={(e) => setStateCode(e.target.value)}
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md"
              />
            </div>
            <div>
              <label className="block font-label text-label-md mb-gutter-xs">
                Invoice Number Prefix
              </label>
              <input
                type="text"
                required
                value={invoicePrefix}
                onChange={(e) => setInvoicePrefix(e.target.value)}
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-mono text-mono-sm"
              />
            </div>
            <div>
              <label className="block font-label text-label-md mb-gutter-xs">
                Low Mileage Alert Threshold (km/L)
              </label>
              <input
                type="number"
                step="0.1"
                min="1"
                value={minMileage}
                onChange={(e) => setMinMileage(Number(e.target.value || 3.2))}
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md tabular-nums"
              />
            </div>
            <div>
              <label className="block font-label text-label-md mb-gutter-xs">
                FC Expiry Alert Lead (Days)
              </label>
              <input
                type="number"
                min="1"
                value={fcAlertDays}
                onChange={(e) => setFcAlertDays(Number(e.target.value || 15))}
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md tabular-nums"
              />
            </div>
            <div>
              <label className="block font-label text-label-md mb-gutter-xs">
                National Permit Alert Lead (Days)
              </label>
              <input
                type="number"
                min="1"
                value={permitAlertDays}
                onChange={(e) => setPermitAlertDays(Number(e.target.value || 10))}
                className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm font-body text-body-md tabular-nums"
              />
            </div>

            <div className="md:col-span-2 pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md">
              <div>
                <h3 className="font-title text-title-md">
                  GST &amp; Tax Controls (Enable / Disable &amp; Codes)
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Configure once here — turn off any tax if not applicable to your agency.
                </p>
              </div>

              {(
                [
                  {
                    label: 'CGST (Intra-state Central)',
                    enabled: cgstEnabled,
                    setEnabled: setCgstEnabled,
                    rate: cgstRate,
                    setRate: setCgstRate,
                    code: cgstCode,
                    setCode: setCgstCode,
                  },
                  {
                    label: 'SGST (Intra-state State)',
                    enabled: sgstEnabled,
                    setEnabled: setSgstEnabled,
                    rate: sgstRate,
                    setRate: setSgstRate,
                    code: sgstCode,
                    setCode: setSgstCode,
                  },
                  {
                    label: 'IGST (Inter-state)',
                    enabled: igstEnabled,
                    setEnabled: setIgstEnabled,
                    rate: igstRate,
                    setRate: setIgstRate,
                    code: igstCode,
                    setCode: setIgstCode,
                  },
                ] as const
              ).map((tax) => (
                <div
                  key={tax.label}
                  className="p-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container grid grid-cols-1 sm:grid-cols-12 gap-gutter-sm items-center"
                >
                  <label className="sm:col-span-5 flex items-center gap-2.5 cursor-pointer font-label text-label-md">
                    <input
                      type="checkbox"
                      checked={tax.enabled}
                      onChange={(e) => tax.setEnabled(e.target.checked)}
                      className="w-4 h-4 accent-light-primary dark:accent-dark-primary"
                    />
                    <span>{tax.label}</span>
                  </label>
                  <div className="sm:col-span-3">
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      disabled={!tax.enabled}
                      placeholder="Rate %"
                      value={tax.rate}
                      onChange={(e) => tax.setRate(Number(e.target.value || 0))}
                      className="w-full h-9 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high px-3 font-body text-body-sm tabular-nums disabled:opacity-40"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <input
                      type="text"
                      disabled={!tax.enabled}
                      placeholder="SAC / Tax Code (e.g. 996511)"
                      value={tax.code}
                      onChange={(e) => tax.setCode(e.target.value)}
                      className="w-full h-9 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high px-3 font-mono text-mono-sm disabled:opacity-40"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="md:col-span-2 flex justify-end pt-gutter-sm">
              <button
                type="submit"
                disabled={isSavingSettings}
                className="px-gutter-xl py-gutter-sm rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg disabled:opacity-60"
              >
                {isSavingSettings ? 'Saving Settings...' : 'Save Company Settings'}
              </button>
            </div>
          </form>
          </article>
        </div>
      )}
    </section>
  );
};
