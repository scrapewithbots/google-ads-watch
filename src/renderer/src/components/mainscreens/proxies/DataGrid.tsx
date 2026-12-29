import React, { useState, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import {
    DataGrid,
    // GridRowsProp,
    GridColDef,
    GridToolbarContainer,
    GridToolbarColumnsButton,
    GridToolbarFilterButton,
    GridToolbarDensitySelector,
    GridSelectionModel
} from '@mui/x-data-grid';

import AddCircleIcon from '@mui/icons-material/AddCircle';
import DeleteIcon from '@mui/icons-material/Delete';

import Switch from '@material-ui/core/Switch';
import { makeStyles } from '@material-ui/core/styles';
import { Button } from '@mui/material';

import AddProxyForm from './AddProxyForm';

import './DataGrid.scss'
import { IProxy, ICustomToolBar } from './types';

import { useSettings } from '../../Contexts/SettingsContext';
import { parseProxy } from './Proxies';

function CustomToolbar({ setOpen, handleDeleteRows }: ICustomToolBar) {
    return (
        <GridToolbarContainer style={{ justifyContent: "center" }}>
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

const EnableAndDisableSwitch = ({ setProxyRows, proxyRows, id }: { setProxyRows: any, proxyRows: any[], id: string }) => {

    const [row] = useState(proxyRows.find(row => row.id === id));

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

    const handleChange = (_: any, checked: boolean) => {
        setProxyRows((proxyRows: any) => proxyRows.map((r: any) => {
            if (r.id === id) {
                r.enabled = checked;
            }
            return r;
        }))
    }

    return (<Switch checked={row.enabled} onChange={handleChange} className={classes.toggle} name="checkedA" />)
}

export default function DataGridProxies() {

    const { proxyRows, setProxyRows } = useSettings();
    const [proxy, setProxy] = useState<IProxy>({ type: "http", host: "", port: 8080, private: false, password: null, username: null });
    const [open, setOpen] = useState<boolean>(false);
    const [selectedRows, setSelectedRows] = useState<GridSelectionModel>([]);

    const columns: GridColDef[] = [
        {
            field: 'proxyNo', headerName: 'No#', width: 100, editable: false, disableColumnMenu: true
        },
        {
            field: 'type', headerName: 'Type', width: 100, editable: false, disableColumnMenu: true
        },
        {
            field: 'host', headerName: 'Host', width: 100, editable: true, disableColumnMenu: true
        },
        {
            field: 'port', headerName: 'Port', width: 100, editable: true, disableColumnMenu: true
        },
        {
            field: 'private', headerName: 'Private', width: 100, editable: false, disableColumnMenu: true
        },
        {
            field: 'username', headerName: 'Username', width: 100, editable: false, disableColumnMenu: true
        },
        {
            field: 'password', headerName: 'Password', width: 100, editable: false, disableColumnMenu: true
        },
        {
            field: 'enabled', headerName: 'Active', width: 150, renderCell: (params) => {
                // console.log(params);
                return <EnableAndDisableSwitch setProxyRows={setProxyRows} proxyRows={proxyRows} id={params.id as string} />
            }
            , disableColumnMenu: true,
        }
    ];

    const handleRowAdd = (): void => {
        if (proxy.private === true) {
            if (proxy.username === null || proxy.password === null) {
                alert("Please enter a username and password for private proxy.");
                return;
            }
            if (proxy.username === "" || proxy.password === "") {
                alert("Please enter a username and password for private proxy.");
                return;
            }
        }
        setProxyRows((proxyRows) => {
            const id = uuidv4();
            return [
                ...proxyRows,
                {
                    proxyNo: proxyRows.length ? proxyRows.length : 0,
                    id,
                    type: proxy.type,
                    host: proxy.host,
                    port: proxy.port,
                    username: proxy.username,
                    password: proxy.password,
                    private: proxy.private,
                    enabled: false
                }
            ]
        })
        setOpen(false)
        setProxy({ type: "http", host: "", port: 8080, private: false, password: null, username: null })
    }

    const handleDeleteRows = (): void => {
        const selectedIDs = new Set(selectedRows);
        setProxyRows((proxyRows) => proxyRows.filter((r) => !selectedIDs.has(r.id)));
        setProxyRows((proxyRows) => proxyRows.map((r, i: number) => proxyRows.length ? { ...r, proxyNo: i } : r));
    }

    const handleEditRowsModelChange = (model: any) => {
        const id = Object.keys(model)[0]
        if (!id) return;
        const editedField = model[id];
        const key = Object.keys(editedField)[0];
        //console.log({ id, key, editedField })
        setProxyRows((proxyRows) => proxyRows.map((r) => {
            if (r.id === id) {
                // @ts-ignore
                r[key] = editedField[key].value;
            }
            return r;
        }))
        //eslint-disable-next-line
    };

    const bulkAdd = (desktopUAsString: string) => {
        const entries = desktopUAsString.split('\n').filter(str => str !== "")
        if (!entries.length || !entries[0]) {
            return;
        }
        console.log(entries);
        setProxyRows((proxyRows: any) => {
            const ids = entries.map(() => uuidv4());
            return [
                ...proxyRows,
                ...entries.map((entry: string, i: number) => {

                    const { protocol, hostname, port, privateProxy, username, password } = parseProxy(entry)

                    return {
                        id: ids[i],
                        proxyNo: proxyRows.length + i,
                        type: protocol,
                        host: hostname,
                        port: port,
                        username: privateProxy ? username : null,
                        password: privateProxy ? password : null,
                        private: privateProxy,
                        enabled: false
                    }

                })
            ]
        })
        setOpen(false)
    }

    return (
        <div className="DataGrid-Proxies-Container">
            <AddProxyForm formHandler={{ open, setOpen }} proxy={{ proxy, setProxy }} handleRowAdd={handleRowAdd} bulkAdd={bulkAdd} />
            <DataGrid
                className='current-ads-data-grid'
                rows={proxyRows}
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
                    // NoRowsOverlay: () => (
                    //    <p>No Proxies</p>
                    // )
                }}
            />
        </div>
    );
}