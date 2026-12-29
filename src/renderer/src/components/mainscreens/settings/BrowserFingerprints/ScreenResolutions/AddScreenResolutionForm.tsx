import React, { } from 'react'
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';

import { IFormHandler, IScreenResolutionSetter } from './types';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';

interface IScreenResolutionForm {
    screenResolution: IScreenResolutionSetter,
    formHandler: IFormHandler,
    handleRowAdd: () => void
    bulkAdd: (screenResolutions: string) => void
}

// const AddProxyForm = (open: boolean, setOpen: React.Dispatch<React.SetStateAction<boolean>>) => {
// 
const AddScreenResolutionForm: React.FC<IScreenResolutionForm> = ({ formHandler: { open, setOpen }, screenResolution: { setScreenResolution }, handleRowAdd, bulkAdd }) => {

    const handleClose = (): void => {
        setOpen(false)
    };

    const [entryType, setEntryType] = React.useState<"single" | "multiple">("single");
    const [multipleEntries, setMultipleEntries] = React.useState<string>("");

    const handleMultipleEntries = (): void => {
        bulkAdd(multipleEntries)
        setMultipleEntries("")
    }

    return (
        <>
            <Dialog open={open} onClose={handleClose} aria-labelledby="form-dialog-title">
                <DialogTitle>Add Screen Resolution</DialogTitle>
                
                {entryType === "single" &&
                    <DialogContent>
                        <EntryType entryType={entryType} setEntryType={setEntryType} />
                        <TextField
                            onChange={(e) => setScreenResolution(e.target.value)}
                            autoFocus
                            margin="dense"
                            id="screenResolution"
                            label="Screen Resolution"
                            type="text"
                            fullWidth
                        />
                    </DialogContent>}

                {entryType === "multiple" &&
                    <DialogContent>
                        <EntryType entryType={entryType} setEntryType={setEntryType} />
                        <FormControl fullWidth>
                            <TextField
                                onChange={(e) => setMultipleEntries(e.target.value)}
                                autoFocus
                                margin="dense"
                                id="screenResolutions"
                                label="Screen Resolutions (separate by new line)"
                                type="text"
                                fullWidth
                                multiline
                                rows={4}
                            />
                        </FormControl>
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

export default AddScreenResolutionForm;