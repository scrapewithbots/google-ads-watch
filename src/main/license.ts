import { app } from 'electron';
import { getDeviceId } from './helpers/helpers';

const KEYGEN_ACCOUNT_ID = '77316037-4e03-4c00-ba56-c70f7da09323';
const KEYGEN_PRODUCT_ID = '4acb5e84-b722-49cf-b108-5bfd08d0ccac';
const KEYGEN_API = `https://api.keygen.sh/v1/accounts/${KEYGEN_ACCOUNT_ID}`;

interface LicenseState {
    valid: boolean;
    key: string;
    lastValidatedAt: number;
    expiresAt: number | null;
    response: any;
}

const OFFLINE_GRACE_MS = 24 * 60 * 60 * 1000;

const licenseState: LicenseState = {
    valid: false,
    key: '',
    lastValidatedAt: 0,
    expiresAt: null,
    response: null,
};

export const isLicenseValid = (): boolean => {
    if (!app.isPackaged) return true;
    if (!licenseState.valid) return false;
    if (licenseState.expiresAt && Date.now() >= licenseState.expiresAt) {
        licenseState.valid = false;
        return false;
    }
    return true;
};

export const getLicenseState = () => ({ ...licenseState });

const fetchWithTimeout = async (url: string, options: RequestInit, timeoutMs = 15000) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        return await fetch(url, { ...options, signal: controller.signal });
    } finally {
        clearTimeout(timer);
    }
};

export const validateLicenseKey = async (licenseKey: string) => {
    const key = String(licenseKey || '').trim();
    if (!key) {
        return { valid: false, response: null, error: 'License key is required.' };
    }
    try {
        const fingerprint = await getDeviceId();
        const callValidateKey = async (scope: Record<string, string>) => {
            const response = await fetchWithTimeout(`${KEYGEN_API}/licenses/actions/validate-key`, {
                method: 'POST',
                headers: {
                    'content-type': 'application/json',
                    accept: 'application/json',
                },
                body: JSON.stringify({
                    meta: {
                        scope,
                        key,
                    },
                }),
            });
            const data = await response.json().catch(() => null);
            return { status: response.status, data };
        };

        let { status, data } = await callValidateKey({
            product: KEYGEN_PRODUCT_ID,
            fingerprint,
        });
        let valid = !!(data && data.meta && data.meta.valid === true);
        const licenseId = data?.data?.id;

        if (!valid && licenseId) {
            const code = String(data?.meta?.code || '');
            const needsMachine = code === 'MACHINE_SCOPE_REQUIRED' || code === 'MACHINE_SCOPE_MISMATCH' || code === 'NO_MACHINE';
            if (needsMachine) {
                try {
                    const machinesResponse = await fetchWithTimeout(`${KEYGEN_API}/licenses/${licenseId}/machines`, {
                        method: 'GET',
                        headers: {
                            accept: 'application/vnd.api+json',
                            'Authorization': `License ${key}`,
                        },
                    });
                    const machinesData = await machinesResponse.json().catch(() => null);
                    const machines: any[] = Array.isArray(machinesData?.data) ? machinesData.data : [];
                    const machine = machines.find((m: any) => m?.attributes?.fingerprint === fingerprint);
                    if (machine?.id) {
                        const retry = await callValidateKey({
                            product: KEYGEN_PRODUCT_ID,
                            machine: String(machine.id),
                            fingerprint,
                        });
                        if (retry.data) {
                            status = retry.status;
                            data = retry.data;
                            valid = !!(data.meta && data.meta.valid === true);
                        }
                    }
                } catch { /* fall back to the original validation response */ }
            }
        }

        const expiryRaw = data?.data?.attributes?.expiry;
        const expiryMs = expiryRaw ? Date.parse(String(expiryRaw)) : NaN;
        const expiresAt = Number.isFinite(expiryMs) ? expiryMs : null;
        const notExpired = !(expiresAt && Date.now() >= expiresAt);
        valid = valid && notExpired;
        licenseState.valid = valid;
        licenseState.key = key;
        licenseState.lastValidatedAt = Date.now();
        licenseState.expiresAt = expiresAt;
        licenseState.response = data;
        if (!data) {
            return { valid: false, response: null, error: `License validation failed (HTTP ${status}).` };
        }
        return { valid, response: data };
    } catch (error) {
        const lastValid = licenseState.valid && licenseState.key === key
            && licenseState.lastValidatedAt > 0
            && (Date.now() - licenseState.lastValidatedAt) < OFFLINE_GRACE_MS;
        if (!lastValid) {
            licenseState.valid = false;
        }
        const message = (error as Error).name === 'AbortError'
            ? 'License validation timed out. Check your internet connection.'
            : `License validation failed: ${(error as Error).message}`;
        return { valid: lastValid, response: lastValid ? licenseState.response : null, error: message, networkError: true };
    }
};

export const activateLicenseMachine = async (activationCode: string, licenseId: string) => {
    const code = String(activationCode || '').trim();
    if (!code) {
        return { ok: false, error: 'Activation code is required.' };
    }
    if (!licenseId) {
        return { ok: false, error: 'License ID is missing. Validate the license key first.' };
    }
    try {
        const fingerprint = await getDeviceId();
        const response = await fetchWithTimeout(`${KEYGEN_API}/machines`, {
            method: 'POST',
            headers: {
                'Authorization': `${code.startsWith('lic-') ? 'Bearer' : 'License'} ${code}`,
                'Content-Type': 'application/vnd.api+json',
                'Accept': 'application/vnd.api+json',
            },
            body: JSON.stringify({
                data: {
                    type: 'machines',
                    attributes: {
                        fingerprint,
                    },
                    relationships: {
                        license: {
                            data: { type: 'licenses', id: licenseId },
                        },
                    },
                },
            }),
        });
        const data = await response.json().catch(() => null);
        if (!data) {
            return { ok: false, error: `License activation failed (HTTP ${response.status}).` };
        }
        if (Array.isArray(data.errors) && data.errors.length > 0) {
            return { ok: false, error: data.errors.map((e: any) => e.detail || e.title || 'Activation failed').join(', '), response: data };
        }
        return { ok: true, response: data };
    } catch (error) {
        const message = (error as Error).name === 'AbortError'
            ? 'License activation timed out. Check your internet connection.'
            : `License activation failed: ${(error as Error).message}`;
        return { ok: false, error: message };
    }
};
