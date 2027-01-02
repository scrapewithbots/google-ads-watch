import { useEffect, useState } from 'react';
import Titlebar from '../titlebar/Titlebar';
import BrandMark from '../brand/BrandMark';
import { useSettings } from '../Contexts/SettingsContext';
import { KeygenLicenseObject } from '../Contexts/KeygenLicenseContext/types';
import { useKeygenLicense } from '../Contexts/KeygenLicenseContext';

import './LicenseContainer.scss';

export default function LicenseScreen() {
    const { keygenLicense, setKeygenLicense } = useKeygenLicense();
    const { licenseActivated, setLicenseActivated, licenseDetails, setLicenseDetails } = useSettings();

    const [activationCode, setActivationCode] = useState('');
    const [isRequestingValidation, setIsRequestingValidation] = useState(false);
    const [isRequestingActivation, setIsRequestingActivation] = useState(false);
    const [licenseMessage, setlicenseMessage] = useState('License Not Validated.');

    const requestLicense = (payload: any) => new Promise<any>((resolve, reject) => {
        const localApi = window.localApi;
        const requestId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        const timer = setTimeout(() => {
            localApi.off('LICENSE', handler);
            reject(new Error('License request timed out.'));
        }, 20000);
        const handler = (message: any) => {
            if (!message || message.requestId !== requestId) return;
            clearTimeout(timer);
            localApi.off('LICENSE', handler);
            resolve(message);
        };
        localApi.on('LICENSE', handler);
        localApi.send('LICENSE', { requestId, ...payload });
    });

    useEffect(() => {
        if (licenseDetails.licenseKey === '') return;
        validateLicense();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const validateLicense = async () => {
        try {
            console.log('Validating license...', { licenseDetails });
            setIsRequestingValidation(true);
            setlicenseMessage('Validating License...');
            if (process.env.NODE_ENV === 'development') {
                setLicenseActivated(true);
                setlicenseMessage('Development Mode. Done!');
                return;
            }
            const response = await requestLicense({
                action: 'VALIDATE',
                licenseKey: licenseDetails.licenseKey
            });
            if (response.error) {
                throw new Error(response.error);
            }
            const keygenResponse = (response.response || {}) as KeygenLicenseObject;
            setKeygenLicense(keygenResponse);
            console.log(keygenResponse);

            if (response.valid && keygenResponse.meta?.valid) {
                setlicenseMessage('License is valid.');
                const countDown10Seconds = 10;
                let countDown = countDown10Seconds;
                const countDownInterval = setInterval(() => {
                    if (countDown === 0) {
                        setLicenseActivated(true);
                        setlicenseMessage('Done!');
                        clearInterval(countDownInterval);
                        return;
                    }
                    setlicenseMessage(`License is valid. You will be redirected to the main screen in ${countDown} seconds.`);
                    countDown--;
                }, 1000);
            } else {
                setLicenseActivated(false);
                setlicenseMessage(keygenResponse?.meta?.detail || 'License is invalid.');
            }
        } catch (err) {
            const error = err as Error;
            setlicenseMessage('Error validating license!');
            alert(`Error validating license! ${error.message}`);
        } finally {
            setIsRequestingValidation(false);
        }
    };

    const activateLicense = async () => {
        try {
            console.log('Activating license...');
            setIsRequestingActivation(true);
            const activation = await requestLicense({
                action: 'ACTIVATE',
                activationCode,
                licenseId: keygenLicense?.data?.id
            });
            console.log(activation);

            if (activation.error) {
                return setlicenseMessage('Error activating license! ' + activation.error);
            }
            if (!activation.ok) {
                return setlicenseMessage('Error activating license! ' + (activation.error || 'Unknown error'));
            }

            setlicenseMessage('License activated!');
            await validateLicense();
        } catch (err) {
            const error = err as Error;
            setlicenseMessage('Error activating license!');
            alert(`Error activating license! ${error.message}`);
        } finally {
            setIsRequestingActivation(false);
        }
    };

    const needsActivation = !keygenLicense?.meta?.valid && (
        keygenLicense?.data?.relationships?.machines?.meta?.count === 0 ||
        ['NO_MACHINE', 'NO_MACHINES', 'MACHINE_SCOPE_REQUIRED', 'FINGERPRINT_SCOPE_MISMATCH'].includes(keygenLicense?.meta?.code || '') ||
        /machine|not activated/i.test(keygenLicense?.meta?.detail || '')
    );
    const isValid = !!keygenLicense?.meta?.valid;
    const status = keygenLicense?.data?.attributes?.status || 'N/A';
    const expiry = keygenLicense?.data?.attributes?.expiry;

    return (
        <div className="license-shell">
            <Titlebar />
            <div className="license-page">
                <div className="license-card">
                    <div className="license-card-top">
                        <div className="license-brand">
                            <span className="license-brand-mark"><BrandMark size={26} /></span>
                            <div>
                                <div className="license-brand-name">scrapewithbots</div>
                                <div className="license-brand-product">Google Ads Watch</div>
                            </div>
                        </div>
                        <span className={`license-status-pill ${isValid ? 'valid' : status === 'ACTIVE' ? 'pending' : 'invalid'}`}>
                            <span className="badge-dot" />
                            {isValid ? 'Licensed' : status !== 'N/A' ? status : 'Unlicensed'}
                        </span>
                    </div>

                    <div className="license-intro">
                        <h1>Activate your license</h1>
                        <p>Enter your Keygen license key to unlock Google Ads Watch on this device.</p>
                    </div>

                    {keygenLicense && (
                        <div className="license-details-grid">
                            <div><span>License Key</span><strong>{keygenLicense?.data?.attributes?.key ?? 'N/A'}</strong></div>
                            <div><span>License Name</span><strong>{keygenLicense?.data?.attributes?.name ?? 'N/A'}</strong></div>
                            <div><span>Status</span><strong className={status === 'ACTIVE' ? 'ok' : 'bad'}>{status}</strong></div>
                            <div><span>Expiry</span><strong>{expiry ? <><ExpireInDays keygenLicense={keygenLicense} /></> : 'Lifetime'}</strong></div>
                            <div><span>Code</span><strong>{keygenLicense?.meta?.code ?? 'N/A'}</strong></div>
                            <div><span>Details</span><strong>{keygenLicense?.meta?.detail ?? 'N/A'}</strong></div>
                        </div>
                    )}

                    <div className={`license-message ${isValid ? 'success' : 'error'}`}>
                        {licenseMessage}
                    </div>

                    {isValid ? (
                        <button
                            type="button"
                            className="license-primary-btn"
                            onClick={() => setLicenseActivated(true)}
                        >
                            Take me to the main screen
                        </button>
                    ) : (
                        <>
                            <div className="license-form-row">
                                <div className="license-field">
                                    <label>License Key</label>
                                    <input
                                        type="text"
                                        value={licenseDetails.licenseKey}
                                        onChange={(e) => setLicenseDetails({ ...licenseDetails, licenseKey: e.target.value })}
                                        placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"
                                        disabled={isRequestingValidation || isRequestingActivation}
                                    />
                                </div>
                                <button
                                    type="button"
                                    className="license-primary-btn"
                                    onClick={validateLicense}
                                    disabled={isRequestingValidation || isRequestingActivation || licenseActivated || licenseDetails.licenseKey.length === 0}
                                >
                                    {isRequestingValidation ? 'Validating...' : 'Validate License'}
                                </button>
                            </div>

                            {needsActivation && (
                                <div className="license-activation-box">
                                    <div className="license-activation-head">
                                        <h3>Machine activation required</h3>
                                        <p>Paste the same license key below to activate this device.</p>
                                    </div>
                                    <div className="license-form-row">
                                        <div className="license-field">
                                            <label>License Activation Code</label>
                                            <input
                                                type="text"
                                                value={activationCode}
                                                onChange={(e) => setActivationCode(e.target.value)}
                                                placeholder="Paste license key"
                                                disabled={isRequestingActivation}
                                            />
                                        </div>
                                        <button
                                            type="button"
                                            className="license-primary-btn"
                                            onClick={activateLicense}
                                            disabled={isRequestingValidation || isRequestingActivation || activationCode.length === 0}
                                        >
                                            {isRequestingActivation ? 'Activating...' : 'Activate Device'}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </>
                    )}

                    <div className="license-footnote">
                        License validation is performed securely in the desktop app and bound to this device.
                    </div>
                </div>
            </div>
        </div>
    );
}

const ExpireInDays = ({ keygenLicense }: { keygenLicense: KeygenLicenseObject }) => {
    const expiry = keygenLicense?.data?.attributes?.expiry;
    if (!expiry) return null;
    const expiresAt = new Date(expiry as unknown as string);
    if (Number.isNaN(expiresAt.getTime())) return null;
    const inDays = Math.floor((expiresAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24));

    if (!inDays) return <span>{expiresAt.toLocaleDateString()}</span>;
    if (inDays > 10) return <span className="ok">{inDays} days left</span>;
    if (inDays > 0) return <span className="bad">{inDays} days left</span>;
    return <span className="bad">Expired {Math.abs(inDays)} days ago</span>;
};
