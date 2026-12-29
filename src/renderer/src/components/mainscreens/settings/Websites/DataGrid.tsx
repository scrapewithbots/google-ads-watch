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
import AddWebsiteForm from './AddWebsitesForm';

import { useSettings } from '../../../Contexts/SettingsContext';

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


const EnableAndDisableSwitch = ({ setWebsiteRows, websiteRows, id }: { setWebsiteRows: any, websiteRows: any[], id: string }) => {

    const [row] = useState(websiteRows.find(row => row.id === id));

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
        setWebsiteRows((websiteRows: any) => websiteRows.map((r: any) => {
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

    const { websiteRows, setWebsiteRows } = useSettings();
    const [website, setWebsite] = useState<string>("");
    const [selectedRows, setSelectedRows] = useState<GridSelectionModel>([]);
    const [open, setOpen] = useState<boolean>(false);

    const columns: GridColDef[] = [
        {
            field: 'websiteNo', headerName: 'No#', width: 100, editable: false, disableColumnMenu: true
        },
        {
            field: 'website', headerName: 'Website', flex: 0.1, editable: true, disableColumnMenu: true
        },
        {
            field: 'enabled', headerName: 'Active', width: 150, renderCell: params => {
                return <EnableAndDisableSwitch setWebsiteRows={setWebsiteRows} websiteRows={websiteRows} id={params.id as string} />
            }
            , disableColumnMenu: true,
        }
    ];

    const handleEditRowsModelChange = (model: any) => {
        const id = Object.keys(model)[0]
        if (!id) return;
        setWebsiteRows((websiteRows: any) => websiteRows.map((r: any) => {
            if (r.id === id) {
                r.website = model[id].website.value;
            }
            return r;
        }))
    };

    const handleDeleteRows = (): void => {
        const selectedIDs = new Set(selectedRows);
        console.log(selectedIDs);
        setWebsiteRows((websiteRows: any) => websiteRows.filter((r: any) => !selectedIDs.has(r.id)));
        setWebsiteRows((websiteRows: any) => websiteRows.map((r: any, i: number) => websiteRows.length ? { ...r, screenResolutionNo: i } : r));
    }

    const handleRowAdd = (): void => {
        setWebsiteRows((websiteRows: any) => {
            const id = uuidv4();
            return [
                ...websiteRows,
                { id, websiteNo: websiteRows.length ? websiteRows.length : 0, website: website, enabled: false }
            ]
        })
        setOpen(false)
    }

    const bulkAdd = (websitesString: string) => {
        const entries = websitesString.split('\n');
        if (!entries.length || !entries[0]) {
            return;
        }
        console.log(entries);
        setWebsiteRows((websiteRows: any) => {
            const ids = entries.map(() => uuidv4());
            return [
                ...websiteRows,
                ...entries.map((website: string, i: number) => ({ id: ids[i], websiteNo: websiteRows.length + i, website: website, enabled: false }))
            ]
        })
        setOpen(false)
    }

    return (
        <div style={{ height: "100%", width: '100%' }}>
            <AddWebsiteForm formHandler={{ open, setOpen }} website={{ website, setWebsite }} handleRowAdd={handleRowAdd} bulkAdd={bulkAdd} />
            <DataGrid
                className='current-ads-data-grid'
                rows={websiteRows}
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