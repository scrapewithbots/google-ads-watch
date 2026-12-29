import React from 'react';
import Paper from '@material-ui/core/Paper';
import Table from '@material-ui/core/Table';
import TableBody from '@material-ui/core/TableBody';
import TableCell from '@material-ui/core/TableCell';
import TableContainer from '@material-ui/core/TableContainer';
import TableHead from '@material-ui/core/TableHead';
import TablePagination from '@material-ui/core/TablePagination';
import TableRow from '@material-ui/core/TableRow';
import { DataGrid } from '@mui/x-data-grid';

import CheckCircleIcon from '@material-ui/icons/CheckCircle';
import CancelIcon from '@material-ui/icons/Cancel';
import FiberManualRecordIcon from '@material-ui/icons/FiberManualRecord';
import './StatsTable.scss'

interface IColumn {
  id: string,
  label: string,
  minWidth: number
}

interface IRow {
  adno: string,
  name: string,
  target: JSX.Element,
  clicked: JSX.Element,
}

const columns: Array<IColumn> = [
  { id: 'adno', label: 'AD No #', minWidth: 40 },
  { id: 'name', label: 'AD Domain', minWidth: 170 },
  { id: 'target', label: 'Target', minWidth: 40 },
  { id: 'clicked', label: 'Clicked', minWidth: 40 },
];

function createData(adno: string, name: string, target: JSX.Element, clicked: JSX.Element) {
  return { adno, name, target, clicked };
}

const rows = [
  createData('1', 'https://scrapewithbots.com/', <FiberManualRecordIcon style={{ color: "Green" }} />, <CheckCircleIcon style={{ color: "Green" }} />),
  createData('2', 'https://scrapewithbots.com/', <FiberManualRecordIcon style={{ color: "Red" }} />, <CancelIcon style={{ color: "Red" }} />),
  createData('3', 'https://scrapewithbots.com/', <FiberManualRecordIcon />, <CheckCircleIcon />),
  createData('4', 'https://scrapewithbots.com/', <FiberManualRecordIcon />, <CancelIcon />),
  createData('5', 'https://scrapewithbots.com/', <FiberManualRecordIcon />, <CheckCircleIcon />),
  createData('6', 'https://scrapewithbots.com/', <FiberManualRecordIcon />, <CheckCircleIcon />),
  createData('7', 'https://scrapewithbots.com/', <FiberManualRecordIcon />, <CancelIcon />),
  createData('8', 'https://scrapewithbots.com/', <FiberManualRecordIcon />, <CheckCircleIcon />),
  createData('9', 'https://scrapewithbots.com/', <FiberManualRecordIcon />, <CheckCircleIcon />),
  createData('10', 'https://scrapewithbots.com/', <FiberManualRecordIcon />, <CheckCircleIcon />),
  createData('11', 'https://scrapewithbots.com/', <FiberManualRecordIcon />, <CancelIcon />),
  createData('12', 'https://scrapewithbots.com/', <FiberManualRecordIcon />, <CancelIcon />),
  createData('13', 'https://scrapewithbots.com/', <FiberManualRecordIcon />, <CheckCircleIcon />),
  createData('14', 'https://scrapewithbots.com/', <FiberManualRecordIcon />, <CheckCircleIcon />),
  createData('15', 'https://scrapewithbots.com/', <FiberManualRecordIcon />, <CheckCircleIcon />),
];

export default function StickyHeadTable() {

  const [page, setPage] = React.useState(0);
  const [rowsPerPage, setRowsPerPage] = React.useState(10);

  const handleChangePage = (event: any, newPage: any) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event: any) => {
    setRowsPerPage(+event.target.value);
    setPage(0);
  };

  return (
    <>
      <TableContainer className="stats-main-table-container">
        {/* <DataGrid rows={rows} columns={[{ field: 'name', editable: true }]} /> */}
        {/* <Table className="stats-table" stickyHeader aria-label="sticky table">
          <TableHead >
            <TableRow>
              {columns.map((column: IColumn) => (
                <TableCell
                  key={column.id}
                  style={{ minWidth: column.minWidth }}
                >
                  {column.label}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage).map((row: IRow) => {
              return (
                <TableRow hover role="checkbox" tabIndex={-1} key={row.adno}>
                  {columns.map((column: IColumn, index) => {
                    const value = row[column.id as "adno"];
                    return (
                      <TableCell key={column.id + index}>
                        {value}
                      </TableCell>
                    );
                  })}
                </TableRow>
              );
            })}
          </TableBody>
        </Table> */}
      </TableContainer>
      {/* <TablePagination
        rowsPerPageOptions={[10, 25, 100]}
        component="div"
        count={rows.length}
        rowsPerPage={rowsPerPage}
        page={page}
        onPageChange={handleChangePage}
        onRowsPerPageChange={handleChangeRowsPerPage}
      /> */}
    </>
  );
}
