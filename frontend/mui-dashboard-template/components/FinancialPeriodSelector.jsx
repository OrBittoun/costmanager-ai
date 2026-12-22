import PropTypes from 'prop-types';
import FormControl from '@mui/material/FormControl';
import FormLabel from '@mui/material/FormLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import { getAvailableFinancialYears } from '../../src/financialYears';
import { useI18n } from '../../src/i18n';

export default function FinancialPeriodSelector({
  period,
  transactions,
  onPeriodChange,
}) {
  const { monthNames, t } = useI18n();
  const years = getAvailableFinancialYears(transactions);
  const months = monthNames.map((label, index) => ({ value: index + 1, label }));

  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-end' }}>
      <Stack spacing={0.5} sx={{ width: { xs: 112, sm: 120 } }}>
        <FormLabel
          id="financial-period-month-label"
          component="label"
          htmlFor="financial-period-month"
          sx={{ display: 'block', mb: 0 }}
        >
          {t('period.month')}
        </FormLabel>
        <FormControl size="small" fullWidth>
          <Select
            id="financial-period-month"
            labelId="financial-period-month-label"
            value={period.month}
            onChange={(event) => onPeriodChange({ month: Number(event.target.value) })}
          >
            {months.map(({ value, label }) => (
              <MenuItem key={value} value={value}>{label}</MenuItem>
            ))}
          </Select>
        </FormControl>
      </Stack>
      <Stack spacing={0.5} sx={{ width: { xs: 92, sm: 104 } }}>
        <FormLabel
          id="financial-period-year-label"
          component="label"
          htmlFor="financial-period-year"
          sx={{ display: 'block', mb: 0 }}
        >
          {t('period.year')}
        </FormLabel>
        <FormControl size="small" fullWidth>
          <Select
            id="financial-period-year"
            labelId="financial-period-year-label"
            value={period.year}
            onChange={(event) => onPeriodChange({ year: Number(event.target.value) })}
          >
            {years.map((year) => (
              <MenuItem key={year} value={year}>{year}</MenuItem>
            ))}
          </Select>
        </FormControl>
      </Stack>
    </Stack>
  );
}

FinancialPeriodSelector.propTypes = {
  period: PropTypes.shape({
    year: PropTypes.number.isRequired,
    month: PropTypes.number.isRequired,
  }).isRequired,
  transactions: PropTypes.arrayOf(PropTypes.shape({
    transaction_date: PropTypes.string.isRequired,
  })).isRequired,
  onPeriodChange: PropTypes.func.isRequired,
};
