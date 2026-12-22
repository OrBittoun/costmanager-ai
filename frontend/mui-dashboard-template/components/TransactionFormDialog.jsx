import { useState } from 'react';
import PropTypes from 'prop-types';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControl from '@mui/material/FormControl';
import FormHelperText from '@mui/material/FormHelperText';
import FormLabel from '@mui/material/FormLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { heIL } from '@mui/x-date-pickers/locales';
import dayjs from 'dayjs';
import 'dayjs/locale/he';
import { getCategoryLabel, getCategoryOptions } from '../../src/transactionCategories';
import { formatTransactionDate, parseTransactionDate } from '../../src/formatTransactionDate';
import { useI18n } from '../../src/i18n';

function getTodayDate() {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${today.getFullYear()}-${month}-${day}`;
}

function getInitialValues(transaction) {
  return {
    amount: transaction ? String(transaction.amount) : '',
    category: transaction?.category ?? '',
    description: transaction?.description ?? '',
    type: transaction?.type ?? 'expense',
    transaction_date: formatTransactionDate(transaction?.transaction_date ?? getTodayDate()),
  };
}

function validateTransaction(values) {
  const errors = {};
  const amountPattern = /^\d+(?:\.\d{1,2})?$/;

  if (!amountPattern.test(values.amount)) {
    errors.amount = 'form.amountPositive';
  } else {
    const [integerPart, decimalPart = ''] = values.amount.split('.');
    const integerDigits = integerPart.replace(/^0+/, '').length;
    const significantDigits = `${integerPart}${decimalPart}`.replace(/^0+/, '').length;
    const amount = Number(values.amount);

    if (amount <= 0) {
      errors.amount = 'form.amountGreaterThanZero';
    } else if (integerDigits > 8 || significantDigits > 10) {
      errors.amount = 'form.amountMaximum';
    }
  }

  if (values.category.length < 1) {
    errors.category = 'form.categoryRequired';
  }
  if (values.description.length < 1) {
    errors.description = 'form.descriptionRequired';
  }
  if (!['income', 'expense'].includes(values.type)) {
    errors.type = 'form.typeRequired';
  }

  if (!parseTransactionDate(values.transaction_date)) {
    errors.transaction_date = 'form.dateInvalid';
  }

  return errors;
}

export default function TransactionFormDialog({
  open,
  transaction,
  isSaving,
  error,
  onClose,
  onSave,
}) {
  const { language, t } = useI18n();
  const [values, setValues] = useState(() => getInitialValues(transaction));
  const [fieldErrors, setFieldErrors] = useState({});
  const isoTransactionDate = parseTransactionDate(values.transaction_date);
  const datePickerValue = isoTransactionDate ? dayjs(isoTransactionDate) : null;
  const presetCategoryOptions = getCategoryOptions(values.type, t);
  const categoryValues = new Set(presetCategoryOptions.map((option) => option.value));
  const categoryOptions = values.category && !categoryValues.has(values.category)
    ? [
      ...presetCategoryOptions,
      { value: values.category, label: getCategoryLabel(values.category, t) },
    ]
    : presetCategoryOptions;

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: undefined }));
  }

  function handleDateChange(value) {
    setValues((current) => ({
      ...current,
      transaction_date: value?.isValid() ? value.format('DD/MM/YYYY') : '',
    }));
    setFieldErrors((current) => ({ ...current, transaction_date: undefined }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    const errors = validateTransaction(values);
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    onSave({
      amount: values.amount,
      category: values.category,
      description: values.description,
      type: values.type,
      transaction_date: parseTransactionDate(values.transaction_date),
    });
  }

  return (
    <Dialog
      open={open}
      onClose={isSaving ? undefined : onClose}
      fullWidth
      maxWidth="sm"
    >
      <DialogTitle>{transaction ? t('form.editTitle') : t('form.addTitle')}</DialogTitle>
      <form onSubmit={handleSubmit} noValidate>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {error && <Alert severity="error">{error}</Alert>}
            <Box>
              <FormLabel id="transaction-type-label" component="label" htmlFor="transaction-type" sx={{ display: 'block', mb: 0.75 }}>
                {t('transactions.transactionType')}
              </FormLabel>
              <FormControl fullWidth error={Boolean(fieldErrors.type)}>
                <Select
                  id="transaction-type"
                  labelId="transaction-type-label"
                  name="type"
                  value={values.type}
                  onChange={handleChange}
                  required
                >
                  <MenuItem value="income">{t('transactions.income')}</MenuItem>
                  <MenuItem value="expense">{t('transactions.expense')}</MenuItem>
                </Select>
                {fieldErrors.type && <FormHelperText>{t(fieldErrors.type)}</FormHelperText>}
              </FormControl>
            </Box>
            <Box>
              <FormLabel id="transaction-amount-label" component="label" htmlFor="transaction-amount" sx={{ display: 'block', mb: 0.75 }}>
                {t('transactions.amount')}
              </FormLabel>
              <TextField
                id="transaction-amount"
                required
                type="text"
                name="amount"
                value={values.amount}
                onChange={handleChange}
                error={Boolean(fieldErrors.amount)}
                helperText={fieldErrors.amount ? t(fieldErrors.amount) : t('form.amountHint')}
                slotProps={{ htmlInput: { inputMode: 'decimal', 'aria-labelledby': 'transaction-amount-label' } }}
                fullWidth
              />
            </Box>
            <Box>
              <FormLabel id="transaction-category-label" component="label" htmlFor="transaction-category" sx={{ display: 'block', mb: 0.75 }}>
                {t('transactions.category')}
              </FormLabel>
              <FormControl fullWidth error={Boolean(fieldErrors.category)}>
                <Select
                  id="transaction-category"
                  labelId="transaction-category-label"
                  name="category"
                  value={values.category}
                  onChange={handleChange}
                  required
                >
                  <MenuItem value="">{t('transactions.selectCategory')}</MenuItem>
                  {categoryOptions.map(({ value, label }) => (
                    <MenuItem key={value} value={value}>{label}</MenuItem>
                  ))}
                </Select>
                {fieldErrors.category && <FormHelperText>{t(fieldErrors.category)}</FormHelperText>}
              </FormControl>
            </Box>
            <Box>
              <FormLabel id="transaction-description-label" component="label" htmlFor="transaction-description" sx={{ display: 'block', mb: 0.75 }}>
                {t('transactions.description')}
              </FormLabel>
              <TextField
                id="transaction-description"
                required
                name="description"
                value={values.description}
                onChange={handleChange}
                error={Boolean(fieldErrors.description)}
                helperText={fieldErrors.description ? t(fieldErrors.description) : ''}
                slotProps={{ htmlInput: { 'aria-labelledby': 'transaction-description-label' } }}
                fullWidth
                multiline
                minRows={2}
              />
            </Box>
            <Box>
              <FormLabel id="transaction-date-label" component="label" htmlFor="transaction-date" sx={{ display: 'block', mb: 0.75 }}>
                {t('transactions.transactionDate')}
              </FormLabel>
              <LocalizationProvider
                dateAdapter={AdapterDayjs}
                adapterLocale={language === 'he' ? 'he' : 'en'}
                localeText={language === 'he'
                  ? heIL.components.MuiLocalizationProvider.defaultProps.localeText
                  : undefined}
              >
                <DatePicker
                  value={datePickerValue}
                  onChange={handleDateChange}
                  format="DD/MM/YYYY"
                  views={['year', 'month', 'day']}
                  openTo="day"
                  slotProps={{
                    textField: {
                      id: 'transaction-date',
                      required: true,
                      error: Boolean(fieldErrors.transaction_date),
                      helperText: fieldErrors.transaction_date
                        ? t(fieldErrors.transaction_date)
                        : t('form.dateFormatHint'),
                      placeholder: 'DD/MM/YYYY',
                      fullWidth: true,
                      slotProps: {
                        htmlInput: {
                          'aria-labelledby': 'transaction-date-label',
                          dir: 'ltr',
                          inputMode: 'numeric',
                        },
                      },
                    },
                  }}
                />
              </LocalizationProvider>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} disabled={isSaving}>{t('transactions.cancel')}</Button>
          <Button type="submit" variant="contained" disabled={isSaving}>
            {isSaving
              ? t('transactions.saving')
              : transaction
                ? t('transactions.saveChanges')
                : t('transactions.add')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

TransactionFormDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  transaction: PropTypes.shape({
    amount: PropTypes.number.isRequired,
    category: PropTypes.string.isRequired,
    description: PropTypes.string.isRequired,
    type: PropTypes.oneOf(['income', 'expense']).isRequired,
    transaction_date: PropTypes.string.isRequired,
  }),
  isSaving: PropTypes.bool,
  error: PropTypes.string,
  onClose: PropTypes.func.isRequired,
  onSave: PropTypes.func.isRequired,
};
