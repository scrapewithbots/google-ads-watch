import React, { } from 'react'
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import MenuItem from '@material-ui/core/MenuItem';
import Switch from '@material-ui/core/Switch';
import { makeStyles } from '@material-ui/core/styles';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';

import { IFormHandler, IProxySetter } from './types';

import './AddProxyForm.scss'
import { parseProxy } from './Proxies';

interface IProxyForm {
    proxy: IProxySetter,
    formHandler: IFormHandler,
    handleRowAdd: () => void,
    bulkAdd: (proxies: string) => void
}

// const AddProxyForm = (open: boolean, setOpen: React.Dispatch<React.SetStateAction<boolean>>) => {
// 
const AddProxyForm: React.FC<IProxyForm> = ({ formHandler: { open, setOpen }, proxy: { setProxy, proxy }, handleRowAdd, bulkAdd }) => {

    const [entryType, setEntryType] = React.useState<"single" | "multiple">("single");
    const [multipleEntries, setMultipleEntries] = React.useState<string>("");

    const handleClose = (): void => setOpen(false)

    const handleMultipleEntries = (): void => {
        bulkAdd(multipleEntries)
        setMultipleEntries("")
    }

    const useStyles = makeStyles(() => ({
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
        <>
            <Dialog open={open} onClose={handleClose}
                fullWidth={entryType === "multiple" ? true : false}
                maxWidth={entryType === "multiple" ? 'md' : "sm"}
                aria-labelledby="form-dialog-title">
                <DialogTitle>Add Proxy</DialogTitle>

                {entryType === "single" &&
                    <DialogContent>
                        <EntryType entryType={entryType} setEntryType={setEntryType} />
                        <TextField
                            name="type"
                            select
                            label="Proxy Type"
                            value={proxy.type}
                            onChange={(e) => setProxy(val => ({ ...val, type: e.target.value as "http" | "https" | "socks" }))}
                            variant="outlined"
                            fullWidth
                        >
                            {["http", "https", "socks"].map((option: string, index: number) => (
                                <MenuItem key={`proxy-option-${index}`} value={option}>
                                    {option}
                                </MenuItem>
                            ))}
                        </TextField>

                        <TextField
                            onChange={(e) => setProxy(val => ({
                                ...val,
                                host: e.target.value
                            }))}
                            value={proxy.host}
                            autoFocus
                            margin="dense"
                            id="ProxyHost"
                            label="Proxy Host"
                            type="text"
                            fullWidth
                        />

                        <TextField
                            onChange={(e) => setProxy(val => ({
                                ...val,
                                port: Number.parseInt(e.target.value)
                            }))}
                            value={proxy.port}
                            margin="dense"
                            id="ProxyPort"
                            label="Proxy Port"
                            type="text"
                            fullWidth
                        />

                        <label htmlFor="checkedA">Private</label>
                        <Switch checked={proxy.private} value={proxy.private} className={classes.toggle} onChange={(e) => setProxy(val => ({
                            ...val,
                            private: e.target.checked
                        }))} name="checkedA" />

                        {proxy.private && <>
                            <TextField
                                onChange={(e) => setProxy(val => ({
                                    ...val,
                                    username: e.target.value
                                }))}
                                value={proxy.username}
                                margin="dense"
                                id="Username"
                                label="Username"
                                type="text"
                                fullWidth
                            />

                            <TextField
                                onChange={(e) => setProxy(val => ({
                                    ...val,
                                    password: e.target.value
                                }))}
                                value={proxy.password}
                                margin="dense"
                                id="Password"
                                label="Password"
                                type="text"
                                fullWidth
                            />
                        </>}

                    </DialogContent>
                }

                {entryType === "multiple" &&
                    <DialogContent>
                        <EntryType entryType={entryType} setEntryType={setEntryType} />
                        <FormControl fullWidth>
                            <TextField
                                value={multipleEntries}
                                onChange={(e) => setMultipleEntries(e.target.value)}
                                autoFocus
                                margin="dense"
                                id="proxy-multiple"
                                label="Multiple Proxies (separate by new line)"
                                type="text"
                                fullWidth
                                multiline
                                rows={4}
                            />
                        </FormControl>
                        <div className="proxy-readonly-table-container">
                            <table className='proxy-readonly-table'>
                                <thead>
                                    <th>No</th>
                                    <th>Protocol</th>
                                    <th>Host</th>
                                    <th>Port</th>
                                    <th>Private</th>
                                    <th>Username</th>
                                    <th>Password</th>
                                </thead>
                                <tbody>
                                    {multipleEntries.split("\n").filter(str => str !== "").map((entry: string, index: number) => {
                                        try {
                                            const { protocol, hostname, port, privateProxy, username, password } = parseProxy(entry)
                                            return (
                                                <tr key={`multiple-entry-${index}`}>
                                                    <td>{index + 1}</td>
                                                    <td>{protocol}</td>
                                                    <td>{hostname === "undefined" ? "" : hostname}</td>
                                                    <td>{port}</td>
                                                    <td>{privateProxy ? "Yes" : "No"}</td>
                                                    <td>{username}</td>
                                                    <td>{password}</td>
                                                </tr>
                                            )
                                        } catch (error) {
                                            console.error(error)
                                            return null
                                        }
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </DialogContent>}

                <DialogActions>
                    <Button onClick={handleClose} color="primary">
                        Cancel
                    </Button>
                    <Button onClick={entryType === "single" ? handleRowAdd : handleMultipleEntries} color="primary">
                        {entryType === "single" ? "Add" : "Bulk Add"}
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    )
}

const EntryType: React.FC<{ entryType: "single" | "multiple", setEntryType: React.Dispatch<React.SetStateAction<"single" | "multiple">> }> = ({ entryType, setEntryType }) => {
    return (
        <RadioGroup
            row
            name="position"
            defaultValue="end"
        >
            <FormControlLabel
                control={<Radio />}
                label="Single entry"
                labelPlacement="end"
                value="single"
                checked={entryType === "single"}
                onChange={() => setEntryType("single")}
            />
            <FormControlLabel
                control={<Radio />}
                label="Multiple entries"
                labelPlacement="end"
                value="multiple"
                checked={entryType === "multiple"}
                onChange={() => setEntryType("multiple")}
            />
        </RadioGroup>
    )
}


export default AddProxyForm;