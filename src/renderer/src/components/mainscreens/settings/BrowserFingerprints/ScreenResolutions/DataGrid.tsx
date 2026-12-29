import React, { useState } from 'react';
import { v4 as uuidv4 } from 'uuid';

import {
    DataGrid,
    GridColDef,
    GridToolbarContainer,
    GridToolbarColumnsButton,
    GridToolbarFilterButton,
    GridToolbarDensitySelector,
    GridSelectionModel
} from '@mui/x-data-grid';

import DeleteIcon from '@mui/icons-material/Delete';
import Switch from '@material-ui/core/Switch';
import { makeStyles } from '@material-ui/core/styles';

import './DataGrid.scss'
import { Button } from '@mui/material';
import AddCircleIcon from '@mui/icons-material/AddCircle';

import { ICustomToolBar } from './types';
import AddScreenResolutionForm from './AddScreenResolutionForm';

import { useSettings } from '../../../../Contexts/SettingsContext';

function CustomToolbar({ setOpen, handleDeleteRows }: ICustomToolBar) {
    return (
        <GridToolbarContainer>
            <Button color="primary" variant="text" startIcon={<AddCircleIcon />} onClick={() => setOpen((e: boolean) => !e)}>
                Add
            </Button>
            {/* @ts-ignore */}
            <GridToolbarColumnsButton />
            {/* @ts-ignore */}
            <GridToolbarFilterButton />
            {/* @ts-ignore */}
            <GridToolbarDensitySelector />
            <Button color="error" variant="text" startIcon={<DeleteIcon style={{ color: "Red" }} />} onClick={handleDeleteRows}>
                Delete
            </Button>
        </GridToolbarContainer>
    );
}


const EnableAndDisableSwitch = ({ setScreenResolutionRows, screenResolutionRows, id }: { setScreenResolutionRows: any, screenResolutionRows: any[], id: string }) => {

    const [row] = useState(screenResolutionRows.find(row => row.id === id));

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
    const handleChange = (_: any, checked: boolean) => {
        setScreenResolutionRows((screenResolutionRows: any) => screenResolutionRows.map((r: any) => {
            if (r.id === id) {
                r.enabled = checked;
            }
            return r;
        }))
    }

    const classes = useStyles();
    return (<Switch checked={row.enabled} onChange={handleChange} className={classes.toggle} name="checkedA" />)
}

export default function DataGridAds() {

    const { screenResolutionRows, setScreenResolutionRows } = useSettings();
    const [screenResolution, setScreenResolution] = useState<string>("");
    const [selectedRows, setSelectedRows] = useState<GridSelectionModel>([]);
    const [open, setOpen] = useState<boolean>(false);

    const columns: GridColDef[] = [
        {
            field: 'screenResolutionNo', headerName: 'No#', width: 100, editable: false, disableColumnMenu: true
        },
        {
            field: 'screenResolution', headerName: 'Screen Resolution', flex: 0.1, editable: true, disableColumnMenu: true
        },
        {
            field: 'enabled', headerName: 'Active', width: 150, renderCell: params => {
                return <EnableAndDisableSwitch setScreenResolutionRows={setScreenResolutionRows} screenResolutionRows={screenResolutionRows} id={params.id as string} />
            }
            , disableColumnMenu: true,
        }
    ];

    const handleEditRowsModelChange = (model: any) => {
        const id = Object.keys(model)[0]
        if (!id) return;
        setScreenResolutionRows((screenResolutionRows: any) => screenResolutionRows.map((r: any) => {
            if (r.id === id) {
                r.screenResolution = model[id].screenResolution.value;
            }
            return r;
        }))
    };

    const handleDeleteRows = (): void => {
        const selectedIDs = new Set(selectedRows);
        console.log(selectedIDs);
        setScreenResolutionRows((screenResolutionRows: any) => screenResolutionRows.filter((r: any) => !selectedIDs.has(r.id)));
        setScreenResolutionRows((screenResolutionRows: any) => screenResolutionRows.map((r: any, i: number) => screenResolutionRows.length ? { ...r, screenResolutionNo: i } : r));
    }

    const handleRowAdd = (): void => {
        setScreenResolutionRows((screenResolutionRows: any) => {
            const id = uuidv4();
            return [
                ...screenResolutionRows,
                { id, screenResolutionNo: screenResolutionRows.length ? screenResolutionRows.length : 0, screenResolution: screenResolution, enabled: false }
            ]
        })
        setOpen(false)
    }

    const bulkAdd = (screenResolutionsString: string) => {
        const entries = screenResolutionsString.split('\n');
        if (!entries.length || !entries[0]) {
            return;
        }
        console.log(entries);
        setScreenResolutionRows((screenResolutionRows: any) => {
            const ids = entries.map(() => uuidv4());
            return [
                ...screenResolutionRows,
                ...entries.map((screenResolution: string, i: number) => ({ id: ids[i], screenResolutionNo: screenResolutionRows.length + i, screenResolution: screenResolution, enabled: false }))
            ]
        })
        setOpen(false)
    }

    return (
        <div style={{ height: "100%", width: '100%' }}>
            <AddScreenResolutionForm formHandler={{ open, setOpen }} screenResolution={{ screenResolution, setScreenResolution }} handleRowAdd={handleRowAdd} bulkAdd={bulkAdd} />
            <DataGrid
                className='current-ads-data-grid'
                rows={screenResolutionRows}
                columns={columns}
                onEditRowsModelChange={handleEditRowsModelChange}
                onSelectionModelChange={(ids) => {
                    setSelectedRows(ids)
                }}
                checkboxSelection={true}
                disableSelectionOnClick={true}
                components={{
                    Toolbar: () => {
                        return (
                            <CustomToolbar setOpen={setOpen} handleDeleteRows={handleDeleteRows} />
                        );
                    },
                }}
            />
        </div>
    );
}