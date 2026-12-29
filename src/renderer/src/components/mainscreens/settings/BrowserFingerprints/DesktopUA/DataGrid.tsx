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
import AddDesktopUAForm from './AddDesktopUAForm';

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

const EnableAndDisableSwitch = ({ setDesktopUARows, desktopUARows, id }: { setDesktopUARows: any, desktopUARows: any[], id: string }) => {

    const [row] = useState(desktopUARows.find(row => row.id === id));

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
        setDesktopUARows((desktopUARows: any) => desktopUARows.map((r: any) => {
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

    const { desktopUARows, setDesktopUARows } = useSettings();
    const [desktopUA, setDesktopUA] = useState<string>("");
    const [selectedRows, setSelectedRows] = useState<GridSelectionModel>([]);
    const [open, setOpen] = useState<boolean>(false);

    const columns: GridColDef[] = [
        {
            field: 'desktopUANo', headerName: 'No#', width: 100, editable: false, disableColumnMenu: true
        },
        {
            field: 'desktopUA', headerName: 'Desktop User Agents', flex: 0.1, editable: true, disableColumnMenu: true
        },
        {
            field: 'enabled', headerName: 'Active', width: 150, renderCell: params => {
                return <EnableAndDisableSwitch setDesktopUARows={setDesktopUARows} desktopUARows={desktopUARows} id={params.id as string} />
            }
            , disableColumnMenu: true,
        }
    ];

    const handleEditRowsModelChange = (model: any) => {
        const id = Object.keys(model)[0]
        if (!id) return;
        setDesktopUARows((desktopUARows: any) => desktopUARows.map((r: any) => {
            if (r.id === id) {
                r.desktopUA = model[id].desktopUA.value;
            }
            return r;
        }))
    };

    const handleDeleteRows = (): void => {
        const selectedIDs = new Set(selectedRows);
        console.log(selectedIDs);
        setDesktopUARows((desktopUARows: any) => desktopUARows.filter((r: any) => !selectedIDs.has(r.id)));
        setDesktopUARows((desktopUARows: any) => desktopUARows.map((r: any, i: number) => desktopUARows.length ? { ...r, desktopUANo: i } : r));
    }

    const handleRowAdd = (): void => {
        setDesktopUARows((desktopUARows: any) => {
            const id = uuidv4();
            return [
                ...desktopUARows,
                { id, desktopUANo: desktopUARows.length ? desktopUARows.length : 0, desktopUA: desktopUA, enabled: false }
            ]
        })
        setOpen(false)
    }

    const bulkAdd = (desktopUAsString: string) => {
        const entries = desktopUAsString.split('\n');
        if (!entries.length || !entries[0]) {
            return; 
        }
        console.log(entries);
        setDesktopUARows((desktopUARows: any) => {
            const ids = entries.map(() => uuidv4());
            return [
                ...desktopUARows,
                ...entries.map((desktopUA: string, i: number) => ({ id: ids[i], desktopUANo: desktopUARows.length + i, desktopUA: desktopUA, enabled: false }))
            ]
        })
        setOpen(false)
    }

    return (
        <div style={{ height: "100%", width: '100%' }}>
            <AddDesktopUAForm formHandler={{ open, setOpen }} desktopUA={{ desktopUA, setDesktopUA }} handleRowAdd={handleRowAdd} bulkAdd={bulkAdd} />
            <DataGrid
                className='current-ads-data-grid'
                rows={desktopUARows}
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