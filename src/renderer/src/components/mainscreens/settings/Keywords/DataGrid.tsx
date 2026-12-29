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
import AddKeywordForm from './AddKeywordForm';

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


const EnableAndDisableSwitch = ({ setKeywordRows, keywordRows, id }: { setKeywordRows: any, keywordRows: any[], id: string }) => {

    const [row] = useState(keywordRows.find(row => row.id === id));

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
        setKeywordRows((keywordRows: any) => keywordRows.map((r: any) => {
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

    const { keywordRows, setKeywordRows } = useSettings();
    const [keyword, setKeyword] = useState<string>("");
    const [selectedRows, setSelectedRows] = useState<GridSelectionModel>([]);
    const [open, setOpen] = useState<boolean>(false);

    const columns: GridColDef[] = [
        {
            field: 'keywordNo', headerName: 'No#', width: 100, editable: false, disableColumnMenu: true
        },
        {
            field: 'keyword', headerName: 'Keyword', flex: 0.1, editable: true, disableColumnMenu: true
        },
        {
            field: 'enabled', headerName: 'Active', width: 150, renderCell: params => {
                return <EnableAndDisableSwitch setKeywordRows={setKeywordRows} keywordRows={keywordRows} id={params.id as string} />
            }
            , disableColumnMenu: true,
        }
    ];

    const handleEditRowsModelChange = (model: any) => {
        const id = Object.keys(model)[0]
        if (!id) return;
        setKeywordRows((keywordRows: any) => keywordRows.map((r: any) => {
            if (r.id === id) {
                r.keyword = model[id].keyword.value;
            }
            return r;
        }))
    };

    const handleDeleteRows = (): void => {
        const selectedIDs = new Set(selectedRows);
        console.log(selectedIDs);
        setKeywordRows((keywordRows: any) => keywordRows.filter((r: any) => !selectedIDs.has(r.id)));
        setKeywordRows((keywordRows: any) => keywordRows.map((r: any, i: number) => keywordRows.length ? { ...r, screenResolutionNo: i } : r));
    }

    const handleRowAdd = (): void => {
        setKeywordRows((keywordRows: any) => {
            const id = uuidv4();
            return [
                ...keywordRows,
                { id, keywordNo: keywordRows.length ? keywordRows.length : 0, keyword: keyword, enabled: false }
            ]
        })
        setOpen(false)
    }

    const bulkAdd = (keywordsString: string) => {
        const entries = keywordsString.split('\n');
        if (!entries.length || !entries[0]) {
            return;
        }
        console.log(entries);
        setKeywordRows((keywordRows: any) => {
            const ids = entries.map(() => uuidv4());
            return [
                ...keywordRows,
                ...entries.map((keyword: string, i: number) => ({ id: ids[i], keywordNo: keywordRows.length + i, keyword: keyword, enabled: false }))
            ]
        })
        setOpen(false)
    }

    return (
        <div style={{ height: "100%", width: '100%' }}>
            <AddKeywordForm formHandler={{ open, setOpen }} keyword={{ keyword, setKeyword }} handleRowAdd={handleRowAdd} bulkAdd={bulkAdd} />
            <DataGrid
                className='current-ads-data-grid'
                rows={keywordRows}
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