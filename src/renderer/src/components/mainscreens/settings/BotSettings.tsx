import React from 'react';

import './BotSettings.scss';
import { searchEnginesList, keywordSequenceList, proxyModesList } from '../../Contexts/SettingsContext/lists';
import { useSettings } from '../../Contexts/SettingsContext';

const Section = ({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) => (
    <section className="settings-section">
        <div className="section-head">
            <h3>{title}</h3>
            {description && <p>{description}</p>}
        </div>
        <div className="controls-grid">{children}</div>
    </section>
);

const Field = ({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) => (
    <label className="swb-field">
        <span className="swb-field-label">{label}</span>
        {children}
        {hint && <span className="swb-field-hint">{hint}</span>}
    </label>
);

const Toggle = ({ label, description, checked, onChange }: {
    label: string;
    description?: string;
    checked: boolean;
    onChange: () => void;
}) => (
    <div className="swb-toggle-row">
        <div>
            <div className="swb-toggle-label">{label}</div>
            {description && <div className="swb-toggle-desc">{description}</div>}
        </div>
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            className={`swb-switch${checked ? ' active' : ''}`}
            onClick={onChange}
        >
            <span className="swb-switch-thumb" />
        </button>
    </div>
);

export default function BotSettings() {
    const { botSettings, setBotSettings } = useSettings();
    const settings: any = botSettings || {};

    const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>): void =>
        setBotSettings({ ...botSettings, [event.target.name]: event.target.value });

    const toggle = (name: string): void =>
        setBotSettings({ ...botSettings, [name]: !settings[name] });

    return (
        <div className="botSettingsControlsContainer">
            <Section title="Bot Settings" description="Core campaign pacing and proxy mode.">
                <Field label="Proxy Mode" hint="Choose how rounds connect to the internet.">
                    <select className="swb-select" name="proxyMode" value={settings.proxyMode || 'Proxy'} onChange={handleChange}>
                        {proxyModesList.map((option: string) => (
                            <option key={option} value={option}>{option}</option>
                        ))}
                    </select>
                </Field>
                <Field label="Rounds" hint="Number of rounds to run in this campaign.">
                    <input className="swb-input" name="noOfRound" type="number" min={1} value={settings.noOfRound ?? ''} onChange={handleChange} />
                </Field>
                <Field label="Min Seconds" hint="Minimum wait between actions.">
                    <input className="swb-input" name="minSeconds" type="number" min={0} value={settings.minSeconds ?? ''} onChange={handleChange} />
                </Field>
                <Field label="Max Seconds" hint="Maximum wait between actions.">
                    <input className="swb-input" name="maxSeconds" type="number" min={0} value={settings.maxSeconds ?? ''} onChange={handleChange} />
                </Field>
            </Section>

            <Section title="Targeting" description="Control what the bot searches and which ads it clicks.">
                <Field label="Keyword Sequence">
                    <select className="swb-select" name="keywordSequence" value={settings.keywordSequence || 'Randomize'} onChange={handleChange}>
                        {keywordSequenceList.map((option: string) => (
                            <option key={option} value={option}>{option}</option>
                        ))}
                    </select>
                </Field>
                <Field label="Search Engine" hint="Google domain used for the search.">
                    <select className="swb-select" name="searchEngine" value={settings.searchEngine || 'google.com'} onChange={handleChange}>
                        {searchEnginesList.map((url: string) => (
                            <option key={url} value={url}>{url}</option>
                        ))}
                    </select>
                </Field>
                <div className="swb-toggle-group">
                    <Toggle
                        label="Target All Websites"
                        description="Click the first visible ad instead of matching your website list."
                        checked={!!settings.targetAllWebsites}
                        onChange={() => toggle('targetAllWebsites')}
                    />
                    <Toggle
                        label="Click Shopping Ads (Only)"
                        description="Restrict clicks to product/shopping ad units."
                        checked={!!settings.shoppingAds}
                        onChange={() => toggle('shoppingAds')}
                    />
                    <Toggle
                        label="Enable SERP Scrolling"
                        description="Scroll and browse the Google results page before clicking."
                        checked={!!settings.serpScrollingEnabled}
                        onChange={() => toggle('serpScrollingEnabled')}
                    />
                </div>
            </Section>

            <Section title="Browser Settings" description="Choose browser engine and rendering behavior.">
                <Field label="Browser Engine" hint="Camoufox is Firefox-based and recommended for stealth.">
                    <select className="swb-select" name="browserEngine" value={settings.browserEngine || 'chrome'} onChange={handleChange}>
                        <option value="chrome">Chrome</option>
                        <option value="camoufox">Camoufox (Firefox)</option>
                    </select>
                </Field>
                <div className="swb-toggle-group">
                    <Toggle
                        label="Convert To English"
                        description="Switch search results to English when needed."
                        checked={!!settings.convertToEnglish}
                        onChange={() => toggle('convertToEnglish')}
                    />
                    <Toggle
                        label="Mobile Browser"
                        description="Use mobile user agents and viewport."
                        checked={!!settings.mobileMode}
                        onChange={() => toggle('mobileMode')}
                    />
                    <Toggle
                        label="Disable Images"
                        description="Block image loading to reduce traffic usage."
                        checked={!!settings.disableImages}
                        onChange={() => toggle('disableImages')}
                    />
                    <Toggle
                        label="Incognito Mode"
                        description="Use a separate incognito browser context."
                        checked={!!settings.incognitoMode}
                        onChange={() => toggle('incognitoMode')}
                    />
                </div>
            </Section>

            <Section title="Services" description="CAPTCHA solving configuration.">
                {!settings._2captchaBuiltIn && (
                    <Field label="2Captcha API Key" hint="Used only when built-in solving is disabled.">
                        <input className="swb-input" name="_2captchaApiKey" type="text" value={settings._2captchaApiKey ?? ''} onChange={handleChange} />
                    </Field>
                )}
                <Toggle
                    label="Use Built-In 2Captcha"
                    description="Use the built-in solving service."
                    checked={!!settings._2captchaBuiltIn}
                    onChange={() => toggle('_2captchaBuiltIn')}
                />
            </Section>

            <Section title="Testing" description="Diagnostics and browser checks.">
                <Toggle
                    label="Show Browser Info Screen"
                    description="Visit the browser information page before searching."
                    checked={!!settings.browserInfoScreenEnabled}
                    onChange={() => toggle('browserInfoScreenEnabled')}
                />
                <Toggle
                    label="BrowserScan Bot Check"
                    description="Run a BrowserScan verdict check before Google."
                    checked={!!settings.browserScanCheck}
                    onChange={() => toggle('browserScanCheck')}
                />
                <Toggle
                    label="Solve CAPTCHA With Whisper"
                    description="Use the local Whisper audio model for /sorry challenges."
                    checked={settings.solveCaptchaWithWhisper !== false}
                    onChange={() => setBotSettings({ ...botSettings, solveCaptchaWithWhisper: !(settings.solveCaptchaWithWhisper !== false) })}
                />
            </Section>
        </div>
    );
}
