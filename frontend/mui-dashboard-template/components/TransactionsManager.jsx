import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import AddIcon from '@mui/icons-material/Add';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import FormControl from '@mui/material/FormControl';
import FormLabel from '@mui/material/FormLabel';
import Grid from '@mui/material/Grid';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Snackbar from '@mui/material/Snackbar';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import TransactionFormDialog from './TransactionFormDialog';
import { fetchApi } from '../../src/api';
import { getAvailableFinancialYears } from '../../src/financialYears';
import { getCategoryLabel, getCategoryOptions } from '../../src/transactionCategories';
import { useI18n } from '../../src/i18n';

const CustomizedDataGrid = lazy(() => import('./CustomizedDataGrid'));

const emptyFilters = {
  year: '',
  month: '',
  category: '',
  transaction_type: '',
};

function getErrorMessage(error, t) {
  const detail = error instanceof Error ? error.message : t('common.unexpectedError');
  return t('transactions.requestFailed', { error: detail });
}

function normalizeTransactions(result) {
  if (!Array.isArray(result)) {
    throw new Error('The transactions endpoint returned an invalid response.');
  }

  return result
    .map((transaction) => {
      const amount = Number(transaction.amount);
      if (
        !Number.isInteger(Number(transaction.id))
        || !Number.isFinite(amount)
        || !['income', 'expense'].includes(transaction.type)
        || typeof transaction.transaction_date !== 'string'
        || typeof transaction.category !== 'string'
        || typeof transaction.description !== 'string'
      ) {
        throw new Error('The transactions response contains an invalid transaction.');
      }

      return { ...transaction, id: Number(transaction.id), amount };
    })
    .sort((first, second) => (
      second.transaction_date.localeCompare(first.transaction_date)
      || second.id - first.id
    ));
}

function clearUnavailableYear(filters, years) {
  return filters.year && !years.includes(Number(filters.year))
    ? { ...filters, year: '', month: '' }
    : filters;
}

export default function TransactionsManager({
  refreshKey,
  transactions,
  unfilteredTransactions,
  unfilteredTransactionsStatus,
  onDataChanged,
}) {
  const { t } = useI18n();
  const [filters, setFilters] = useState(emptyFilters);
  const [appliedFilters, setAppliedFilters] = useState(emptyFilters);
  const [filterError, setFilterError] = useState('');
  const [rows, setRows] = useState([]);
  const [loadedRowsKey, setLoadedRowsKey] = useState('');
  const [knownCategories, setKnownCategories] = useState([]);
  const [loadStatus, setLoadStatus] = useState('loading');
  const [loadStatusKey, setLoadStatusKey] = useState('');
  const [loadError, setLoadError] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: '' });
  const years = useMemo(
    () => getAvailableFinancialYears(transactions),
    [transactions],
  );
  const currentFilters = useMemo(
    () => clearUnavailableYear(filters, years),
    [filters, years],
  );
  const currentAppliedFilters = useMemo(
    () => clearUnavailableYear(appliedFilters, years),
    [appliedFilters, years],
  );
  const rowsRequestKey = `${JSON.stringify(currentAppliedFilters)}:${refreshKey}:${retryCount}`;
  const currentLoadStatus = loadStatusKey === rowsRequestKey ? loadStatus : 'loading';

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    const hasAppliedFilters = Object.values(currentAppliedFilters).some(Boolean);

    Object.entries(currentAppliedFilters).forEach(([key, value]) => {
      if (value) {
        params.set(key, value);
      }
    });

    async function loadTransactions() {
      setLoadStatusKey(rowsRequestKey);
      setLoadStatus('loading');
      setLoadError('');
      setRows([]);
      setLoadedRowsKey('');

      if (!hasAppliedFilters && unfilteredTransactionsStatus === 'loading') {
        return;
      }

      try {
        const query = params.toString();
        const result = !hasAppliedFilters
          && unfilteredTransactionsStatus === 'success'
          && Array.isArray(unfilteredTransactions)
          ? unfilteredTransactions
          : await fetchApi(
            `/transactions${query ? `?${query}` : ''}`,
            { signal: controller.signal },
          );
        const transactions = normalizeTransactions(result);
        setRows(transactions);
        setLoadedRowsKey(rowsRequestKey);
        setKnownCategories((current) => {
          const categories = new Map(
            current.map((item) => [`${item.type}:${item.category}`, item]),
          );
          transactions.forEach(({ type, category }) => {
            categories.set(`${type}:${category}`, { type, category });
          });
          return [...categories.values()];
        });
        setLoadStatus('success');
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }

        setRows([]);
        setLoadedRowsKey('');
        setLoadStatusKey(rowsRequestKey);
        setLoadError(getErrorMessage(error));
        setLoadStatus('error');
      }
    }

    void loadTransactions();
    return () => controller.abort();
  }, [
    currentAppliedFilters,
    refreshKey,
    retryCount,
    rowsRequestKey,
    unfilteredTransactions,
    unfilteredTransactionsStatus,
  ]);

  function handleFilterChange(event) {
    const { name, value } = event.target;
    if (name === 'transaction_type') {
      const availableCategories = new Set([
        ...getCategoryOptions(value).map((option) => option.value),
        ...knownCategories
          .filter((item) => !value || item.type === value)
          .map((item) => item.category),
      ]);
      setFilters((current) => ({
        ...clearUnavailableYear(current, years),
        transaction_type: value,
        category: availableCategories.has(current.category) ? current.category : '',
      }));
      setFilterError('');
      return;
    }

    setFilters((current) => ({
      ...clearUnavailableYear(current, years),
      [name]: value,
      ...(name === 'year' && !value ? { month: '' } : {}),
    }));
    setFilterError('');
  }

  function applyFilters(event) {
    event.preventDefault();
    const year = currentFilters.year === '' ? null : Number(currentFilters.year);
    const month = currentFilters.month === '' ? null : Number(currentFilters.month);

    if (year !== null && (!Number.isInteger(year) || !years.includes(year))) {
      setFilterError('transactions.invalidYear');
      return;
    }
    if (month !== null && (year === null || !Number.isInteger(month) || month < 1 || month > 12)) {
      setFilterError('transactions.invalidMonth');
      return;
    }

    setFilterError('');
    setAppliedFilters({
      ...currentFilters,
      year: year === null ? '' : String(year),
      month: month === null ? '' : String(month),
    });
  }

  function clearFilters() {
    setFilters({ ...emptyFilters });
    setAppliedFilters({ ...emptyFilters });
    setFilterError('');
  }

  function openCreateDialog() {
    setEditingTransaction(null);
    setFormError('');
    setFormOpen(true);
  }

  function openEditDialog(transaction) {
    setEditingTransaction(transaction);
    setFormError('');
    setFormOpen(true);
  }

  function closeFormDialog() {
    if (!isSaving) {
      setFormOpen(false);
      setFormError('');
    }
  }

  async function saveTransaction(payload) {
    const editedTransaction = editingTransaction;
    setIsSaving(true);
    setFormError('');

    try {
      await fetchApi(
        editedTransaction ? `/transactions/${editedTransaction.id}` : '/transactions',
        {
          method: editedTransaction ? 'PUT' : 'POST',
          body: payload,
        },
      );
      setFormOpen(false);
      setSnackbar({
        open: true,
        message: editedTransaction ? 'transactions.updated' : 'transactions.created',
      });
      onDataChanged();
    } catch (error) {
      setFormError(getErrorMessage(error, t));
    } finally {
      setIsSaving(false);
    }
  }

  async function deleteTransaction() {
    if (!deleteTarget) {
      return;
    }

    setIsDeleting(true);
    setDeleteError('');

    try {
      await fetchApi(`/transactions/${deleteTarget.id}`, { method: 'DELETE' });
      setDeleteTarget(null);
      setSnackbar({ open: true, message: 'transactions.deleted' });
      onDataChanged();
    } catch (error) {
      setDeleteError(getErrorMessage(error, t));
    } finally {
      setIsDeleting(false);
    }
  }

  const noRowsMessage = currentAppliedFilters.year
    ? t('transactions.noTransactionsForYear', { year: currentAppliedFilters.year })
    : Object.values(currentAppliedFilters).some(Boolean)
      ? t('transactions.noMatches')
      : t('transactions.empty');
  const presetCategoryOptions = getCategoryOptions(currentFilters.transaction_type, t);
  const availableCategoryValues = new Set(presetCategoryOptions.map((option) => option.value));
  const categoryOptions = [
    ...presetCategoryOptions,
    ...knownCategories
      .filter((item) => !currentFilters.transaction_type || item.type === currentFilters.transaction_type)
      .filter((item) => !availableCategoryValues.has(item.category))
      .map((item) => ({ value: item.category, label: getCategoryLabel(item.category, t) })),
  ];

  return (
    <Box>
      <Box component="form" onSubmit={applyFilters} sx={{ mb: 2 }}>
        <Grid container spacing={2} sx={{ alignItems: 'flex-end' }}>
          <Grid size={{ xs: 12, sm: 6, md: 2 }}>
            <Stack spacing={0.75}>
              <FormLabel id="transaction-filter-year-label" component="label" htmlFor="transaction-filter-year" sx={{ display: 'block', mb: 0 }}>
                {t('transactions.year')}
              </FormLabel>
              <FormControl fullWidth>
                <Select
                  id="transaction-filter-year"
                  labelId="transaction-filter-year-label"
                  name="year"
                  value={currentFilters.year}
                  onChange={handleFilterChange}
                >
                  {years.map((year) => (
                    <MenuItem key={year} value={String(year)}>{year}</MenuItem>
                  ))}
                  <MenuItem value="">{t('transactions.allYears')}</MenuItem>
                </Select>
              </FormControl>
            </Stack>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 2 }}>
            <Stack spacing={0.75}>
              <FormLabel id="transaction-filter-month-label" component="label" htmlFor="transaction-filter-month" sx={{ display: 'block', mb: 0 }}>
                {t('transactions.month')}
              </FormLabel>
              <FormControl fullWidth>
                <Select
                  id="transaction-filter-month"
                  labelId="transaction-filter-month-label"
                  name="month"
                  value={currentFilters.month}
                  onChange={handleFilterChange}
                  disabled={!currentFilters.year}
                >
                  {Array.from({ length: 12 }, (_, index) => (
                    <MenuItem key={index + 1} value={String(index + 1)}>
                      {t(`period.months.${index}`)}
                    </MenuItem>
                  ))}
                  <MenuItem value="">{t('transactions.allMonths')}</MenuItem>
                </Select>
              </FormControl>
            </Stack>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 2 }}>
            <Stack spacing={0.75}>
              <FormLabel id="transaction-filter-category-label" component="label" htmlFor="transaction-filter-category" sx={{ display: 'block', mb: 0 }}>
                {t('transactions.category')}
              </FormLabel>
              <FormControl fullWidth>
                <Select
                  id="transaction-filter-category"
                  labelId="transaction-filter-category-label"
                  name="category"
                  value={currentFilters.category}
                  onChange={handleFilterChange}
                >
                  <MenuItem value="">{t('transactions.allCategories')}</MenuItem>
                  {categoryOptions.map(({ value, label }) => (
                    <MenuItem key={value} value={value}>{label}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Stack>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 2 }}>
            <Stack spacing={0.75}>
              <FormLabel id="transaction-filter-type-label" component="label" htmlFor="transaction-filter-type" sx={{ display: 'block', mb: 0 }}>
                {t('transactions.transactionType')}
              </FormLabel>
              <FormControl fullWidth>
                <Select
                  id="transaction-filter-type"
                  labelId="transaction-filter-type-label"
                  name="transaction_type"
                  value={currentFilters.transaction_type}
                  onChange={handleFilterChange}
                >
                  <MenuItem value="">{t('transactions.allTypes')}</MenuItem>
                  <MenuItem value="income">{t('transactions.income')}</MenuItem>
                  <MenuItem value="expense">{t('transactions.expense')}</MenuItem>
                </Select>
              </FormControl>
            </Stack>
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <Stack
              direction="row"
              spacing={1}
              useFlexGap
              sx={{ flexWrap: 'wrap' }}
            >
              <Button type="submit" variant="outlined">{t('transactions.applyFilters')}</Button>
              <Button type="button" onClick={clearFilters}>{t('transactions.clear')}</Button>
              <Button
                type="button"
                variant="contained"
                startIcon={<AddIcon />}
                onClick={openCreateDialog}
              >
                {t('transactions.add')}
              </Button>
            </Stack>
          </Grid>
        </Grid>
      </Box>
      {filterError &&       <Alert severity="error" sx={{ mb: 2 }}>
        {t(filterError, { year: years[0] })}
      </Alert>}
      {currentLoadStatus === 'error' ? (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={(
            <Button color="inherit" size="small" onClick={() => setRetryCount((count) => count + 1)}>
              {t('transactions.retry')}
            </Button>
          )}
        >
          {t('transactions.loadError', { error: loadError })}
        </Alert>
      ) : (
        <Suspense fallback={<Skeleton variant="rounded" sx={{ height: { xs: 480, md: 560 } }} />}>
          <CustomizedDataGrid
            rows={loadedRowsKey === rowsRequestKey ? rows : []}
            isLoading={currentLoadStatus === 'loading'}
            noRowsMessage={noRowsMessage}
            onEdit={openEditDialog}
            onDelete={(transaction) => {
              setDeleteError('');
              setDeleteTarget(transaction);
            }}
          />
        </Suspense>
      )}

      {formOpen && (
        <TransactionFormDialog
          open={formOpen}
          transaction={editingTransaction}
          isSaving={isSaving}
          error={formError}
          onClose={closeFormDialog}
          onSave={saveTransaction}
        />
      )}
      <Dialog
        open={Boolean(deleteTarget)}
        onClose={isDeleting ? undefined : () => setDeleteTarget(null)}
        aria-labelledby="delete-transaction-title"
      >
        <DialogTitle id="delete-transaction-title">{t('transactions.deleteTitle')}</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {deleteTarget
              ? t('transactions.deletePrompt', {
                description: deleteTarget.description,
                category: getCategoryLabel(deleteTarget.category, t),
              })
              : ''}
          </DialogContentText>
          {deleteError && <Alert severity="error" sx={{ mt: 2 }}>{deleteError}</Alert>}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDeleteTarget(null)} disabled={isDeleting}>
            {t('transactions.cancel')}
          </Button>
          <Button
            color="error"
            variant="contained"
            onClick={deleteTransaction}
            disabled={isDeleting}
          >
            {isDeleting ? t('transactions.deleting') : t('transactions.delete')}
          </Button>
        </DialogActions>
      </Dialog>
      <Snackbar
        open={snackbar.open}
        autoHideDuration={5000}
        onClose={() => setSnackbar((current) => ({ ...current, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity="success"
          onClose={() => setSnackbar((current) => ({ ...current, open: false }))}
          sx={{ width: '100%' }}
        >
          {t(snackbar.message)}
        </Alert>
      </Snackbar>
    </Box>
  );
}

TransactionsManager.propTypes = {
  refreshKey: PropTypes.number.isRequired,
  transactions: PropTypes.arrayOf(PropTypes.shape({
    transaction_date: PropTypes.string.isRequired,
  })).isRequired,
  unfilteredTransactions: PropTypes.array,
  unfilteredTransactionsStatus: PropTypes.oneOf(['loading', 'success', 'error']),
  onDataChanged: PropTypes.func.isRequired,
};
