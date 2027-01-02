import React, { useState } from 'react';

import DesktopUA from './DesktopUA/DesktopUA';
import MobileUA from './MobileUA/MobileUA';
import ScreenResolutions from './ScreenResolutions/ScreenResolutions';

import './FingerPrintsContainer.scss';

export default function FingerPrintsContainer() {
    type IFingerPrint = 'DesktopUA' | 'MobileUA' | 'ScreenResolutions';
    const [screen, setScreen] = useState<IFingerPrint>('DesktopUA');

    const options: Array<{ id: IFingerPrint; label: string }> = [
        { id: 'DesktopUA', label: 'Desktop UAs' },
        { id: 'MobileUA', label: 'Mobile UAs' },
        { id: 'ScreenResolutions', label: 'Screen Resolutions' },
    ];

    return (
        <div className="fingerprints-container">
            <div className="fingerprints-subtabs">
                {options.map((option) => (
                    <button
                        key={option.id}
                        type="button"
                        className={`fingerprints-subtab${screen === option.id ? ' active' : ''}`}
                        onClick={() => setScreen(option.id)}
                    >
                        {option.label}
                    </button>
                ))}
            </div>
            <div className="fingerprint-type-screen">
                {screen === 'DesktopUA' && <DesktopUA />}
                {screen === 'MobileUA' && <MobileUA />}
                {screen === 'ScreenResolutions' && <ScreenResolutions />}
            </div>
        </div>
    );
}
