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
import AddMobileUAForm from './AddMobileUAForm';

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

const EnableAndDisableSwitch = ({ setMobileUARows, mobileUARows, id }: { setMobileUARows: any, mobileUARows: any[], id: string }) => {
 
    const [row] = useState(mobileUARows.find(row => row.id === id));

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
        setMobileUARows((mobileUARows: any) => mobileUARows.map((r: any) => {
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

    const { mobileUARows, setMobileUARows } = useSettings();
    const [mobileUA, setMobileUA] = useState<string>("");
    const [selectedRows, setSelectedRows] = useState<GridSelectionModel>([]);
    const [open, setOpen] = useState<boolean>(false);

    const columns: GridColDef[] = [
        {
            field: 'mobileUANo', headerName: 'No#', width: 100, editable: false, disableColumnMenu: true
        },
        {
            field: 'mobileUA', headerName: 'Mobile User Agents', flex: 0.1, editable: true, disableColumnMenu: true
        },
        {
            field: 'enabled', headerName: 'Active', width: 150, renderCell: params => {
                return <EnableAndDisableSwitch setMobileUARows={setMobileUARows} mobileUARows={mobileUARows} id={params.id as string} />
            }
            , disableColumnMenu: true,
        }
    ];

    const handleEditRowsModelChange = (model: any) => {
        const id = Object.keys(model)[0]
        if (!id) return;
        setMobileUARows((mobileUARows: any) => mobileUARows.map((r: any) => {
            if (r.id === id) {
                r.mobileUA = model[id].mobileUA.value;
            }
            return r;
        }))
    };

    const handleDeleteRows = (): void => {
        const selectedIDs = new Set(selectedRows);
        console.log(selectedIDs);
        setMobileUARows((mobileUARows: any) => mobileUARows.filter((r: any) => !selectedIDs.has(r.id)));
        setMobileUARows((mobileUARows: any) => mobileUARows.map((r: any, i: number) => mobileUARows.length ? { ...r, mobileUANo: i } : r));
    }

    const handleRowAdd = (): void => {
        setMobileUARows((mobileUARows: any) => {
            const id = uuidv4();
            return [
                ...mobileUARows,
                { id, mobileUANo: mobileUARows.length ? mobileUARows.length : 0, mobileUA: mobileUA, enabled: false }
            ]
        })
        setOpen(false)
    }

    const bulkAdd = (mobileUAsString: string) => {
        const entries = mobileUAsString.split('\n');
        if (!entries.length || !entries[0]) {
            return; 
        }
        console.log(entries);
        setMobileUARows((mobileUARows: any) => {
            const ids = entries.map(() => uuidv4());
            return [
                ...mobileUARows,
                ...entries.map((mobileUA: string, i: number) => ({ id: ids[i], mobileUANo: mobileUARows.length + i, mobileUA: mobileUA, enabled: false }))
            ]
        })
        setOpen(false)
    }

    return (
        <div style={{ height: "100%", width: '100%' }}>
            <AddMobileUAForm formHandler={{ open, setOpen }} mobileUA={{ mobileUA, setMobileUA }} handleRowAdd={handleRowAdd} bulkAdd={bulkAdd} />
            <DataGrid
                className='current-ads-data-grid'
                rows={mobileUARows}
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