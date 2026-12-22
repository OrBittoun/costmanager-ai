import { DataGrid } from '@mui/x-data-grid';
import { heIL } from '@mui/x-data-grid/locales';
import Chip from '@mui/material/Chip';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import PropTypes from 'prop-types';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { formatCurrency } from '../../src/formatCurrency';
import { formatTransactionDate } from '../../src/formatTransactionDate';
import { getCategoryLabel } from '../../src/transactionCategories';
import { useI18n } from '../../src/i18n';

function EmptyTransactionsOverlay({ message }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
      <Typography variant="body2" color="text.secondary">
        {message}
      </Typography>
    </Box>
  );
}

export default function CustomizedDataGrid({
  rows,
  isLoading,
  noRowsMessage,
  onEdit,
  onDelete,
}) {
  const { language, locale, t } = useI18n();
  const columns = [
    {
      field: 'transaction_date',
      headerName: t('transactions.date'),
      minWidth: 120,
      flex: 0.8,
      renderCell: ({ value }) => (
        <Typography variant="body2">
          <span dir="ltr">{formatTransactionDate(value)}</span>
        </Typography>
      ),
    },
    {
      field: 'category',
      headerName: t('transactions.category'),
      minWidth: 130,
      flex: 1,
      renderCell: ({ value }) => (
        <Typography variant="body2" dir="auto">
          {getCategoryLabel(value, t)}
        </Typography>
      ),
    },
    {
      field: 'description',
      headerName: t('transactions.description'),
      minWidth: 180,
      flex: 1.5,
      renderCell: ({ value }) => <Typography variant="body2" dir="auto">{value}</Typography>,
    },
    {
      field: 'type',
      headerName: t('transactions.type'),
      minWidth: 110,
      flex: 0.8,
      renderCell: ({ value }) => (
        <Chip
          label={value === 'income' ? t('transactions.income') : t('transactions.expense')}
          color={value === 'income' ? 'success' : 'error'}
          size="small"
        />
      ),
    },
    {
      field: 'amount',
      headerName: t('transactions.amount'),
      type: 'number',
      headerAlign: 'right',
      align: 'right',
      minWidth: 130,
      flex: 0.9,
      renderCell: ({ row, value }) => (
        <Typography
          variant="body2"
          dir="ltr"
          sx={{
            color: row.type === 'income' ? 'success.main' : 'error.main',
            unicodeBidi: 'isolate',
          }}
        >
          {formatCurrency(value, locale)}
        </Typography>
      ),
    },
    {
      field: 'actions',
      headerName: t('transactions.actions'),
      sortable: false,
      filterable: false,
      width: 110,
      renderCell: ({ row }) => (
        <Stack direction="row" spacing={0.5} sx={{ height: '100%', alignItems: 'center' }}>
          <Tooltip title={t('transactions.editTransaction')}>
            <IconButton
              aria-label={t('transactions.editRow', { description: row.description })}
              size="small"
              onClick={() => onEdit(row)}
            >
              <EditOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title={t('transactions.deleteTransaction')}>
            <IconButton
              aria-label={t('transactions.deleteRow', { description: row.description })}
              color="error"
              size="small"
              onClick={() => onDelete(row)}
            >
              <DeleteOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      ),
    },
  ];

  return (
    <DataGrid
      rows={rows}
      columns={columns}
      localeText={language === 'he' ? heIL.components.MuiDataGrid.defaultProps.localeText : undefined}
      getRowClassName={(params) =>
        params.indexRelativeToCurrentPage % 2 === 0 ? 'even' : 'odd'
      }
      loading={isLoading}
      slots={{ noRowsOverlay: EmptyTransactionsOverlay }}
      slotProps={{
        noRowsOverlay: { message: noRowsMessage },
        filterPanel: {
          filterFormProps: {
            logicOperatorInputProps: {
              variant: 'outlined',
              size: 'small',
            },
            columnInputProps: {
              variant: 'outlined',
              size: 'small',
              sx: { mt: 'auto' },
            },
            operatorInputProps: {
              variant: 'outlined',
              size: 'small',
              sx: { mt: 'auto' },
            },
            valueInputProps: {
              InputComponentProps: {
                variant: 'outlined',
                size: 'small',
              },
            },
          },
        },
      }}
      initialState={{
        pagination: { paginationModel: { pageSize: 20 } },
      }}
      pageSizeOptions={[10, 20, 50]}
      rowHeight={56}
      disableColumnResize
      density="standard"
      sx={{
        width: '100%',
        height: { xs: 480, md: 560 },
        '& .MuiDataGrid-cell': {
          display: 'flex',
          alignItems: 'center',
        },
      }}
    />
  );
}

EmptyTransactionsOverlay.propTypes = {
  message: PropTypes.string,
};

CustomizedDataGrid.propTypes = {
  rows: PropTypes.arrayOf(PropTypes.shape({
    id: PropTypes.number.isRequired,
    transaction_date: PropTypes.string.isRequired,
    category: PropTypes.string.isRequired,
    description: PropTypes.string.isRequired,
    type: PropTypes.oneOf(['income', 'expense']).isRequired,
    amount: PropTypes.number.isRequired,
  })).isRequired,
  isLoading: PropTypes.bool,
  noRowsMessage: PropTypes.string,
  onEdit: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
};
