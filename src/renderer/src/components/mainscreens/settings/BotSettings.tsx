import React from 'react'
import TextField from '@material-ui/core/TextField';
import MenuItem from '@material-ui/core/MenuItem';
import FormControlLabel from '@material-ui/core/FormControlLabel';
import Switch from '@material-ui/core/Switch';
import { makeStyles } from '@material-ui/core/styles';

import './BotSettings.scss'

import { searchEnginesList, keywordSequenceList, proxyModesList } from '../../Contexts/SettingsContext/lists'

import { useSettings } from '../../Contexts/SettingsContext'

export default function BotSettings() {

    const { botSettings, setBotSettings } = useSettings();

    const handleChange = (event: React.ChangeEvent<HTMLInputElement>): void =>
        setBotSettings({ ...botSettings, [event.target.name]: event.target.value })

    const handleChange2 = (event: React.ChangeEvent<HTMLInputElement>): void =>
        setBotSettings({ ...botSettings, [event.target.name]: event.target.checked });

    const useStyles = makeStyles((theme) => ({
        toggle: {
            width: 60,
            '& .Mui-checked + .MuiSwitch-track': {
                backgroundColor: 'var(--backup-main-theme)',
            },
            '& .Mui-checked': {
                color: 'var(--backup-main-theme)',
                transform: 'translateX(25px) !important'
            },
            '& .MuiSwitch-track': {
                backgroundColor: '#000'
            }
        },
    }))

    const classes = useStyles();

    return (
        <div className="botSettingsControlsContainer" style={{
            overflowY: 'scroll',
            paddingBottom: "100px",
        }}>

            <fieldset>
                <legend>Bot Settings</legend>
                <div className="controlsSection">
                    <TextField
                        name="proxyMode"
                        select
                        label="Proxy Mode"
                        value={botSettings.proxyMode}
                        onChange={handleChange}
                        helperText="select your proxy mode"
                        variant="outlined"
                    >
                        {proxyModesList.map((option: string, index: number) => (
                            <MenuItem key={`proxy-mode-${index}`} value={option}>
                                {option}
                            </MenuItem>
                        ))}
                    </TextField>

                    <TextField
                        name="noOfRound"
                        label="Rounds"
                        defaultValue="Default Value"
                        helperText="Please Enter No of Rounds"
                        variant="outlined"
                        type="number"
                        value={botSettings.noOfRound}
                        onChange={handleChange}
                    />

                    <TextField
                        name="minSeconds"
                        label="Min Seconds"
                        defaultValue="Default Value"
                        helperText="Minimum Wait (Sec)"
                        variant="outlined"
                        type="number"
                        value={botSettings.minSeconds}
                        onChange={handleChange}
                    />

                    <TextField
                        name="maxSeconds"
                        label="Max Seconds"
                        defaultValue="Default Value"
                        helperText="Maximum Wait (Sec)"
                        variant="outlined"
                        type="number"
                        value={botSettings.maxSeconds}
                        onChange={handleChange}
                    />
                </div>
            </fieldset>

            <fieldset>
                <legend>Targeting</legend>
                <div className="controlsSection">
                    <TextField
                        name="keywordSequence"
                        select
                        label="Keyword Sequence"
                        value={botSettings.keywordSequence}
                        onChange={handleChange}
                        helperText="select your keywords sequence"
                        variant="outlined"
                    >
                        {keywordSequenceList.map((option: string, index: number) => (
                            <MenuItem key={`keyword-option-${index}`} value={option}>
                                {option}
                            </MenuItem>
                        ))}
                    </TextField>

                    <TextField
                        name="searchEngine"
                        select
                        label="Search Engine"
                        value={botSettings.searchEngine}
                        onChange={handleChange}
                        helperText="select your preferred search engine"
                        variant="outlined"
                        style={{ width: "75%" }}
                    >
                        {searchEnginesList.map((url: string, index: number) => (
                            <MenuItem key={`search-engine-${index}`} value={url}>
                                {url}
                            </MenuItem>
                        ))}
                    </TextField>
                    <div>
                        <FormControlLabel
                            control={<Switch checked={botSettings.targetAllWebsites} name="targetAllWebsites" className={classes.toggle} onChange={handleChange2} />}
                            label={<span style={{ fontSize: '13px' }}>{"Target All Websites"}</span>}
                        />

                        <FormControlLabel
                            control={<Switch checked={botSettings.shoppingAds} name="shoppingAds" className={classes.toggle} onChange={handleChange2} />}
                            label={<span style={{ fontSize: '13px' }}>{"Click Shopping ADs (Only)"}</span>}
                        />

                        <FormControlLabel
                            control={<Switch checked={botSettings.serpScrollingEnabled} name="serpScrollingEnabled" className={classes.toggle} onChange={handleChange2} />}
                            label={<span style={{ fontSize: '13px' }}>{"Enable SERP Scrolling (Experimental)"}</span>}
                        />
                    </div>
                </div>
            </fieldset>

            <fieldset>
                <legend>Browser Settings</legend>
                <div className="controlsSection">

                    <TextField
                        name="browserEngine"
                        select
                        label="Browser Engine"
                        value={botSettings.browserEngine || "chrome"}
                        onChange={handleChange}
                        helperText="select the browser engine used by the bot"
                        variant="outlined"
                    >
                        <MenuItem value="chrome">Chrome</MenuItem>
                        <MenuItem value="camoufox">Camoufox (Firefox)</MenuItem>
                    </TextField>

                    <FormControlLabel
                        control={<Switch checked={botSettings.convertToEnglish} name="convertToEnglish" className={classes.toggle} onChange={handleChange2} />}
                        label={<span style={{ fontSize: '13px' }}>{"Convert To English"}</span>}
                    />

                    <FormControlLabel
                        control={<Switch checked={botSettings.mobileMode} name="mobileMode" className={classes.toggle} onChange={handleChange2} />}
                        label={<span style={{ fontSize: '13px' }}>{"Mobile Browser"}</span>}
                    />

                    <FormControlLabel
                        control={<Switch checked={botSettings.disableImages} name="disableImages" className={classes.toggle} onChange={handleChange2} />}
                        label={<span style={{ fontSize: '13px' }}>{"Disable Images"}</span>}
                    />

                    <FormControlLabel
                        control={<Switch checked={botSettings.incognitoMode} name="incognitoMode" className={classes.toggle} onChange={handleChange2} />}
                        label={<span style={{ fontSize: '13px' }}>{"Incognito Mode"}</span>}
                    />
                </div>
            </fieldset>

            <fieldset>
                <legend>Services</legend>
                <div className="controlsSection">
                    {!botSettings._2captchaBuiltIn &&
                        <TextField
                            name="_2captchaApiKey"
                            label="2Captcha API Key"
                            defaultValue="Default Value"
                            helperText="Please Enter Your 2Captcha API Key"
                            variant="outlined"
                            type="text"
                            value={botSettings._2captchaApiKey}
                            onChange={handleChange}
                        />
                    }
                    <FormControlLabel
                        control={<Switch checked={botSettings._2captchaBuiltIn} name="_2captchaBuiltIn" className={classes.toggle} onChange={handleChange2} />}
                        label={<span style={{ fontSize: '13px' }}>{"Use Built-In 2Captcha"}</span>}
                    />
                </div>
            </fieldset>

            <fieldset>
                <legend>Testing</legend>
                <div className="controlsSection">
                    <FormControlLabel
                        control={<Switch checked={botSettings.browserInfoScreenEnabled} name="browserInfoScreenEnabled" className={classes.toggle} onChange={handleChange2} />}
                        label={<span style={{ fontSize: '13px' }}>{"Show Browser Info Screen"}</span>}
                    />
                    {/* <FormControlLabel
                        control={<Switch checked={botSettings.browserBotDetectionEnabled} name="browserBotDetectionEnabled" className={classes.toggle} onChange={handleChange2} />}
                        label={<span style={{ fontSize: '13px' }}>{"Show Bot Detection Pages"}</span>}
                    />
                    <TextField
                        name="browserBotDetectionPages"
                        label="Browser Bot Detection Pages"
                        defaultValue=""
                        helperText="Please Enter Bot Detection Pages"
                        variant="outlined"
                        type="text"
                        multiline
                        fullWidth
                        rows={6}    
                        value={botSettings.browserBotDetectionPages}
                        onChange={handleChange}
                    /> */}
                </div>
            </fieldset>

            {/* <h3 className="sectionHeading">HMA Settings</h3> */}

            {/* <div className="controlsSection">
                <TextField
                    name="hmaLocation"
                    select
                    label="HMA Location"
                    value={botSettings.hmaLocation}
                    onChange={handleChange}
                    helperText="Please select HMA location"
                    variant="outlined"
                    className="textInput"
                    style={{ width: "70%" }}

                >
                    {hmaLocationsList.map((location: string, index: number) => (
                        <MenuItem key={`location-${index}`} value={location}>
                            {location}
                        </MenuItem>))}

                </TextField>

                <FormControlLabel
                    control={<Switch checked={botSettings.refreshHmaIP} name="refreshHmaIP" className={classes.toggle} onChange={handleChange2} />}
                    label={<span style={{ fontSize: '13px' }}>{"Refresh HMP IP Address"}</span>}
                />
            </div> */}

        </div>
    )
}