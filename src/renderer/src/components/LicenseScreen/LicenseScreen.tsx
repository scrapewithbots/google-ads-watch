import { useEffect, useState } from 'react';
import TitleBar from '../titlebar/Titlebar';
import TextField from '@material-ui/core/TextField';
import { Button, CircularProgress } from '@mui/material';
import ArrowCircleRightIcon from '@mui/icons-material/ArrowCircleRight';

import './LicenseContainer.scss'
import { useSettings } from '../Contexts/SettingsContext';
import { KeygenLicenseObject } from '../Contexts/KeygenLicenseContext/types';
import { KEYGEN_ACCOUNT_ID, KEYGEN_PRODUCT_ID, useKeygenLicense } from '../Contexts/KeygenLicenseContext';
import { useBot } from '../Contexts/BotContext';
import { useMain } from '../Contexts/MainContext';

export default function LicenseScreen() {

    const { keygenLicense, setKeygenLicense } = useKeygenLicense()
    const { licenseActivated, setLicenseActivated, licenseDetails, setLicenseDetails } = useSettings()
    const { machineID } = useBot()
    const { sendMainDataToServer } = useMain()

    const [activationCode, setActivationCode] = useState('')
    const [isRequestingValidation, setIsRequestingValidation] = useState(false)
    const [isRequestingActivation, setIsRequestingActivation] = useState(false);
    const [licenseMessage, setlicenseMessage] = useState('License Not Validated.');

    useEffect(() => {
        if (licenseDetails.licenseKey === "") return;
        validateLicense();
        //console.log({machineID})
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const validateLicense = async () => {
        try {
            console.log("Validating licensee...", { licenseDetails });
            setIsRequestingValidation(true);
            setlicenseMessage("Validating License...");
            if (process.env.NODE_ENV === 'development') {
                setLicenseActivated(true);
                setlicenseMessage(`Development Mode. Done!`);
                return;
            }
            const response = await fetch(`https://api.keygen.sh/v1/accounts/${KEYGEN_ACCOUNT_ID}/licenses/actions/validate-key`, {
                method: 'POST',
                headers: {
                    'content-type': 'application/json',
                    accept: 'application/json',
                },
                body: JSON.stringify({
                    meta: {
                        scope: {
                            product: KEYGEN_PRODUCT_ID,
                            fingerprint: machineID
                        },
                        key: licenseDetails.licenseKey
                    }
                }),
            });

            const keygenResponse = await response.json() as KeygenLicenseObject;
            setKeygenLicense(keygenResponse);
            console.log(keygenResponse);

            if (keygenResponse.meta.valid) {
                setlicenseMessage("License is valid.");
                sendMainDataToServer({
                    type: "LICENSE_VALIDATED",
                    payload: { licenseKey: licenseDetails.licenseKey }
                });
                const countDown10Seconds = 10;
                let countDown = countDown10Seconds;
                const countDownInterval = setInterval(() => {
                    if (countDown === 0) {
                        setLicenseActivated(true);
                        setlicenseMessage(`Done!`);
                        clearInterval(countDownInterval);
                        return;
                    }
                    setlicenseMessage(`License is valid. You will be redirected to the main screen in ${countDown} seconds.`);
                    countDown--;
                }, 1000);
            } else {
                setLicenseActivated(false);
                setlicenseMessage("License is invalid.");
            }
        }
        catch (err) {
            const error = err as Error;
            setlicenseMessage('Error validating license!');
            alert(`Error validating license! ${error.message}`);
        }
        finally {
            setIsRequestingValidation(false);
        }
    }

    const activateLicense = async () => {
        try {
            console.log("Activating license...");
            setIsRequestingActivation(true);
            const activation = await fetch(`https://api.keygen.sh/v1/accounts/${KEYGEN_ACCOUNT_ID}/machines`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${activationCode}`,
                    'Content-Type': 'application/vnd.api+json',
                    'Accept': 'application/vnd.api+json'
                },
                body: JSON.stringify({
                    data: {
                        type: 'machines',
                        attributes: {
                            fingerprint: machineID
                        },
                        relationships: {
                            license: {
                                data: { type: 'licenses', id: keygenLicense.data.id }
                            }
                        }
                    }
                })
            })

            const { data: machines, errors } = await activation.json()
            console.log(machines)

            if (errors) {
                console.log(errors)
                return setlicenseMessage('Error activating license! ' + errors?.map((e: any) => e.detail).join(', '))
            }

            setlicenseMessage('License activated!');
            validateLicense();
        }
        catch (err) {
            const error = err as Error;
            setlicenseMessage('Error activating license!');
            alert(`Error activating license! ${error.message}`);
        }
        finally {
            setIsRequestingActivation(false);
        }
    }

    return (
        <>
            <TitleBar />
            <div className="license-container">
                <div className="license-mini-container">
                    <div className="license-title">License Menu</div>

                    <div className="license-details-container">
                        <div className="detail-container">
                            <div className="detail-title">License Key</div>
                            <div className="detail-value">{keygenLicense?.data?.attributes?.key ?? "N/A"}</div>
                        </div>
                        <div className="detail-container">
                            <div className="detail-title">License Name</div>
                            <div className="detail-value">{keygenLicense?.data?.attributes?.name ?? "N/A"}</div>
                        </div>
                        <div className="detail-container">
                            <div className="detail-title">License Status</div>
                            <div className="detail-value"><LicenseStatus keygenLicense={keygenLicense} /></div>
                        </div>
                        <div className="detail-container">
                            <div className="detail-title">Code</div>
                            <div className="detail-value">{keygenLicense?.meta?.code ?? "N/A"}</div>
                        </div>
                        <div className="detail-container">
                            <div className="detail-title">Details</div>
                            <div className="detail-value">{keygenLicense?.meta?.detail ?? "N/A"}</div>
                        </div>
                        <div className="detail-container">
                            <div className="detail-title">Created</div>
                            <div className="detail-value">{keygenLicense?.data?.attributes?.created as unknown as string ?? "N/A"}</div>
                        </div>
                        <div className="detail-container">
                            <div className="detail-title">Expiry</div>
                            <div className="detail-value">{keygenLicense?.data?.attributes?.expiry as unknown as string ?? "N/A"} <ExpireInDays keygenLicense={keygenLicense} /></div>
                        </div>
                    </div>

                    <div className="license-actions">

                        <h1>Message: <span
                            style={{ color: keygenLicense?.meta?.valid ? "green" : "red" }}
                        >{licenseMessage}</span></h1>

                        <div className="license-fields">

                            <div className="license-field">
                                {keygenLicense?.meta?.valid ?
                                    <>
                                        <Button
                                            startIcon={<ArrowCircleRightIcon />}
                                            style={{ marginBottom: "10px" }}
                                            color="primary"
                                            variant="text"
                                            disabled={false}
                                            onClick={() => setLicenseActivated(true)}>
                                            Take me to the main screen instantly!
                                        </Button>
                                    </>
                                    :
                                    <>
                                        <TextField
                                            name="licenseKey"
                                            label="License Key"
                                            helperText="Please Enter License Key"
                                            variant="filled"
                                            type="text"
                                            value={licenseDetails.licenseKey}
                                            onChange={(e) => setLicenseDetails({ ...licenseDetails, licenseKey: e.target.value })}
                                            disabled={isRequestingValidation || isRequestingActivation}
                                        />

                                        {!isRequestingValidation &&
                                            <Button color="primary" variant="contained" onClick={validateLicense}
                                                disabled={
                                                    isRequestingValidation ||
                                                    isRequestingActivation ||
                                                    licenseActivated ||
                                                    licenseDetails.licenseKey.length === 0
                                                }>
                                                Validate License
                                            </Button>
                                        }

                                        {isRequestingValidation &&
                                            <Button color="primary" variant="text" startIcon={<CircularProgress style={{ color: "#fff" }} />} disabled={true}>
                                                Validating...
                                            </Button>
                                        }
                                    </>
                                }
                            </div>

                            {keygenLicense?.data?.relationships?.machines?.meta?.count === 0 &&
                                <div className="license-field">
                                    <>
                                        <TextField
                                            name="activationCode"
                                            label="License Activation Code"
                                            helperText="Please Enter Activation Code"
                                            variant="filled"
                                            type="text"
                                            value={activationCode}
                                            onChange={(e) => setActivationCode(e.target.value)}
                                            disabled={isRequestingActivation}
                                        />
                                        {!isRequestingActivation &&
                                            <Button
                                                style={{ marginBottom: "10px" }}
                                                color="primary"
                                                variant="text"
                                                disabled={
                                                    isRequestingValidation ||
                                                    isRequestingActivation ||
                                                    licenseActivated ||
                                                    activationCode.length === 0
                                                }
                                                onClick={() => activateLicense()}>
                                                Activate License
                                            </Button>
                                        }
                                        {isRequestingActivation &&
                                            <Button
                                                style={{ marginBottom: "10px" }}
                                                color="primary"
                                                variant="text"
                                                startIcon={<CircularProgress style={{ color: "#fff" }} />}
                                                disabled={true}>
                                                Activating...
                                            </Button>
                                        }
                                    </>
                                </div>
                            }

                        </div>
                    </div>
                </div>
            </div>
        </>
    )
}

const LicenseStatus = ({ keygenLicense }: { keygenLicense: KeygenLicenseObject }) => {
    if (keygenLicense?.data?.attributes?.status === "ACTIVE") {
        return <span style={{ color: "green", fontWeight: "bold" }}>{keygenLicense?.data?.attributes?.status}</span>
    } else {
        return <span style={{ color: "red", fontWeight: "bold" }}>{keygenLicense?.data?.attributes?.status ?? "N/A"}</span>
    }
}

const ExpireInDays = ({ keygenLicense }: { keygenLicense: KeygenLicenseObject }) => {
    const expiresAt = new Date(keygenLicense?.data?.attributes?.expiry);
    const inDays = Math.floor((expiresAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24));

    if (!inDays)
        return <span></span>

    if (inDays > 10) {
        return <span style={{ color: "green", fontWeight: "bold" }}>({inDays} days left)</span>
    } else if (inDays < 10 && inDays > 0) {
        return <span style={{ color: "red", fontWeight: "bold" }}>({inDays} days left)</span>
    }
    else {
        return <span style={{ color: "red", fontWeight: "bold" }}>(Expired {Math.abs(inDays)} days ago)</span>
    }
}