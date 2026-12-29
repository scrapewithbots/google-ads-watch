import React, { useState } from 'react'
import DesktopMacIcon from '@mui/icons-material/DesktopMac';
import PhoneIphoneIcon from '@mui/icons-material/PhoneIphone';
import AspectRatioIcon from '@mui/icons-material/AspectRatio';

import DesktopUA from './DesktopUA/DesktopUA'
import MobileUA from './MobileUA/MobileUA'
import ScreenResolutions from './ScreenResolutions/ScreenResolutions'

import './FingerPrintsContainer.scss'

export default function FingerPrintsContainer() {

    type IFingerPrint = "DesktopUA" | "MobileUA" | "ScreenResolutions";
    const [screen, setScreen] = useState<IFingerPrint>("DesktopUA");

    const handleScreenChange = (value: IFingerPrint) => {
        setScreen(value);
    }

    return (
        <div className="fingerprints-container">
            <div className="type-selector">
                <div className="type-container">

                    <div className={`type ${screen === "DesktopUA" ? "active" : ""}`} onClick={() => handleScreenChange("DesktopUA")}>
                        <DesktopMacIcon />
                        <span>Desktop UAs</span>
                    </div>

                    <div className={`type ${screen === "MobileUA" ? "active" : ""}`} onClick={() => handleScreenChange("MobileUA")}>
                        <PhoneIphoneIcon />
                        <span>Mobile UAs</span>
                    </div>

                    <div className={`type ${screen === "ScreenResolutions" ? "active" : ""}`} onClick={() => handleScreenChange("ScreenResolutions")}>
                        <AspectRatioIcon />
                        <span>Screen Resolutions</span>
                    </div>

                </div>
            </div>
            <div className="fingerprint-type-screen">
                {screen === "DesktopUA" && <DesktopUA />}
                {screen === "MobileUA" && <MobileUA />}
                {screen === "ScreenResolutions" && <ScreenResolutions />}
            </div>
        </div>
    )
}
