import React, { useCallback } from 'react';
import {
    DataGrid,
    GridColDef,
    GridToolbarContainer,
    GridToolbarColumnsButton,
    GridToolbarFilterButton,
    GridToolbarDensitySelector,
    GridToolbarExport,
} from '@mui/x-data-grid';
import { Button } from '@mui/material';
import CheckCircleIcon from '@material-ui/icons/CheckCircle';
import CancelIcon from '@material-ui/icons/Cancel';
import PlayCircleFilledWhiteIcon from '@mui/icons-material/PlayCircleFilledWhite';
import StopCircleIcon from '@mui/icons-material/StopCircle';
import CircularProgress from '@mui/material/CircularProgress';
import DeleteIcon from '@mui/icons-material/Delete';
import ScheduleSendIcon from '@mui/icons-material/ScheduleSend';
import CancelScheduleSendIcon from '@mui/icons-material/CancelScheduleSend';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

import './DataGrid.scss'
import { useSettings } from '../../Contexts/SettingsContext';
import { useBot } from '../../Contexts/BotContext';

function convertHMS(value: string) {
    const sec = parseInt(value, 10); // convert value to number if it's string
    let hours: any = Math.floor(sec / 3600); // get hours
    let minutes: any = Math.floor((sec - (hours * 3600)) / 60); // get minutes
    let seconds: any = sec - (hours * 3600) - (minutes * 60); //  get seconds
    // add 0 if value < 10; Example: 2 => 02
    if (hours < 10) { hours = "0" + hours; }
    if (minutes < 10) { minutes = "0" + minutes; }
    if (seconds < 10) { seconds = "0" + seconds; }
    return hours + ':' + minutes + ':' + seconds; // Return is HH : MM : SS
}

function CustomToolbar() {

    const { desktopUARows, keywordRows, proxyRows, mobileUARows, screenResolutionRows, websiteRows, botSettings } = useSettings()
    const { condition, setConditon, sendBotDataToServer, setClickStatsRows, clickStatsRows, setScheduleTime, scheduleTimeLeft } = useBot();
    const [scheduler_open, setSchedulerOpen] = React.useState(false);

    const validateBeforeLaunch = () => {

        if (desktopUARows.length < 1) throw new Error('Please add at least one desktop user agent.')
        if (keywordRows.length < 1) throw new Error('Please add at least one keyword.')
        if (proxyRows.length < 1) throw new Error('Please add at least one proxy.')
        if (mobileUARows.length < 1) throw new Error('Please add at least one mobile user agent.')
        if (screenResolutionRows.length < 1) throw new Error('Please add at least one screen resolution.')
        if (websiteRows.length < 1) throw new Error('Please add at least one website.')

        const desktopRow = desktopUARows.find(row => row.enabled)
        if (!desktopRow) throw new Error('Please enable at least one desktop user agent.')

        const keywordRow = keywordRows.find(row => row.enabled)
        if (!keywordRow) throw new Error('Please enable at least one keyword.')

        const proxyRow = proxyRows.find(row => row.enabled)
        if (!proxyRow) throw new Error('Please enable at least one proxy.')

        const mobileRow = mobileUARows.find(row => row.enabled)
        if (!mobileRow) throw new Error('Please enable at least one mobile user agent.')

        const screenResolutionRow = screenResolutionRows.find(row => row.enabled)
        if (!screenResolutionRow) throw new Error('Please enable at least one screen resolution.')

        const websiteRow = websiteRows.find(row => row.enabled)
        if (!botSettings.targetAllWebsites && !websiteRow) throw new Error('Please enable at least one website or enable "target all websites".')

    }

    const startBot = () => {
        try {
            validateBeforeLaunch()
            sendBotDataToServer("START");
        }
        catch (error) {
            const err = error as unknown as Error
            alert(err.message)
        }
    }

    const stopBot = () => {
        sendBotDataToServer("STOP");
    }

    const scheduleBot = () => {
        setSchedulerOpen(true)
        // validateBeforeLaunch()
        // const date = new Date()
        // date.setSeconds(date.getSeconds() + 10)
        // setScheduleTime(date)
        // setConditon("SCHEDULED")

    }

    const cancelScheduleBot = () => {
        setScheduleTime(null)
        setConditon("IDLE")
    }

    return (
        <GridToolbarContainer>

            <SchedulePopUp
                scheduler_open={scheduler_open}
                setSchedulerOpen={setSchedulerOpen}
                validateBeforeLaunch={validateBeforeLaunch}
            />

            {condition === "IDLE" &&
                <Button color="primary" variant="text" startIcon={<ScheduleSendIcon />} onClick={scheduleBot}>
                    Schedule Bot
                </Button>
            }

            {condition === "SCHEDULED" &&
                <Button color="error" variant="text" startIcon={<CancelScheduleSendIcon />} onClick={cancelScheduleBot}>
                    Cancel (Starting in {convertHMS(String(scheduleTimeLeft))})
                </Button>
            }

            {condition === "IDLE" &&
                <Button color="primary" variant="text" startIcon={<PlayCircleFilledWhiteIcon />} onClick={startBot}>
                    Start Bot
                </Button>
            }

            {condition === "STARTING" &&
                <Button color="primary" variant="text" startIcon={<CircularProgress style={{ color: "#1976D2" }} />} disabled={true}>
                    Starting...
                </Button>
            }

            {condition === "RUNNING" &&
                <Button color="error" variant="text" startIcon={<StopCircleIcon style={{ color: 'red' }} />} onClick={stopBot}>
                    Stop Bot
                </Button>
            }

            {/* @ts-ignore */}
            <GridToolbarColumnsButton />
            {/* @ts-ignore */}
            <GridToolbarFilterButton />
            {/* @ts-ignore */}
            <GridToolbarDensitySelector />

            {clickStatsRows.length > 0 &&
                <>
                    <GridToolbarExport csvOptions={{
                        fileName: `${new Date().toLocaleDateString()}_${new Date().toLocaleTimeString()}.csv`,
                    }} />
                    <Button color="error" variant="text" startIcon={<DeleteIcon style={{ color: 'red' }} />} onClick={() => setClickStatsRows([])}>
                        Remove Temporary
                    </Button>

                    <Button color="error" variant="text" startIcon={<DeleteIcon style={{ color: 'red' }} />} onClick={() => {
                        sendBotDataToServer('CLEAR_DB')
                        setClickStatsRows([])
                    }}>
                        Remove Permanently
                    </Button>
                </>
            }

        </GridToolbarContainer>
    );
}

const ClickedIcon = () => <CheckCircleIcon style={{ color: "Green" }} />
const NotClickedIcon = () => <CancelIcon style={{ color: "Red" }} />

const columns: GridColDef[] = [
    {
        field: 'no', headerName: 'No#', disableColumnMenu: true
    },
    {
        field: 'campaignId', headerName: 'Campaign ID', disableColumnMenu: true, width: 300
    },
    {
        field: 'roundNo', headerName: 'Round No#', disableColumnMenu: true
    },
    {
        field: 'website', headerName: 'Website', disableColumnMenu: true, width: 150
    },
    {
        field: 'keyword', headerName: 'Keyword', disableColumnMenu: true, width: 150
    },
    {
        field: 'clicked', headerName: 'Clicked', renderCell: params => params.value ? <ClickedIcon /> : <NotClickedIcon />
        , disableColumnMenu: true
    },
    {
        field: 'proxy', headerName: 'Proxy', disableColumnMenu: true
    },

    {
        field: 'userAgent', headerName: 'User Agent', disableColumnMenu: true
    },

    {
        field: 'screenResolution', headerName: 'Screen Resolution', disableColumnMenu: true
    },
    {
        field: 'isProductAds', headerName: 'Product Ads', disableColumnMenu: true
    },
    {
        field: 'date', headerName: 'Date', width: 200, disableColumnMenu: true
    },
    {
        field: 'error', headerName: 'Error', width: 1000, disableColumnMenu: true,
    },
];

export default function DataGridAds() {

    const { clickStatsRows } = useBot();
    const handleEditRowsModelChange = useCallback((model) => {
        //console.log(model)
    }, []);

    console.log({ rows: clickStatsRows.map((row, no) => row.id) })
    console.log({ rows2: clickStatsRows.map((row, no) => row.id ?? no + 1) })

    return (
        <div style={{ height: "100%", width: '100%' }}>
            <DataGrid
                className='current-ads-data-grid'
                rows={clickStatsRows.map((row, no) => {
                    return {
                        ...row,
                        id: row.id ?? no + 1,
                        date: row.date?.toLocaleDateString("en-US", {
                            year: "numeric",
                            month: "2-digit",
                            day: "2-digit",
                            hour: "2-digit",
                            minute: "2-digit",
                            second: "2-digit",
                            hour12: true,
                        }),
                        no
                    }
                }).sort((a, b) => {
                    const dateA = new Date(a.date);
                    const dateB = new Date(b.date);
                    return dateB.getTime() - dateA.getTime(); // Note the reversal for descending order
                })}
                columns={columns}
                onEditRowsModelChange={handleEditRowsModelChange}
                //  checkboxSelection={true}
                components={{
                    Toolbar: CustomToolbar,
                }}
                isCellEditable={(params) => false}
                rowCount={clickStatsRows.length}
            />
        </div>
    );
}

interface IScheduleForm {
    scheduler_open: boolean;
    setSchedulerOpen: React.Dispatch<React.SetStateAction<boolean>>;
    validateBeforeLaunch: () => void;
}

const SchedulePopUp: React.FC<IScheduleForm> = ({ scheduler_open, setSchedulerOpen, validateBeforeLaunch }) => {

    const { setConditon, setScheduleTime, scheduleTime } = useBot();

    const handleClose = (): void => {
        setSchedulerOpen(false)
    };

    const scheduleBot = () => {
        try {
            validateBeforeLaunch()
            setScheduleTime(scheduleTime)
            setConditon("SCHEDULED")
            setSchedulerOpen(false)
        }
        catch (error) {
            const err = error as unknown as Error
            alert(err.message)
        }
    }

    return (
        <>
            <Dialog open={scheduler_open} onClose={handleClose} aria-labelledby="form-dialog-title">
                <DialogTitle>Schedule</DialogTitle>
                <DialogContent>
                    <DatePicker
                        showTimeSelect
                        selected={scheduleTime}
                        onChange={(newValue: any) => {
                            setScheduleTime(newValue);

                        }}
                        timeIntervals={5}
                        dateFormat="MMMM d, yyyy h:mm aa"
                        withPortal
                        todayButton="Today"
                        placeholderText='Select Date and Time'
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleClose} color="error">
                        Cancel
                    </Button>
                    <Button onClick={scheduleBot} color="primary">
                        Schedule
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    )
}