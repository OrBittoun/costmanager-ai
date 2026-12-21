import { useTheme } from '@mui/material/styles';
import PropTypes from 'prop-types';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Skeleton from '@mui/material/Skeleton';
import { BarChart } from '@mui/x-charts/BarChart';
import { formatCurrency } from '../../src/formatCurrency';
import { useI18n } from '../../src/i18n';

export default function SessionsChart({ data, year, isLoading, error, hasData, onRetry }) {
  const { locale, t } = useI18n();
  const theme = useTheme();
  const colorPalette = [
    (theme.vars || theme).palette.success.main,
    (theme.vars || theme).palette.error.main,
  ];

  return (
    <Card variant="outlined" sx={{ width: '100%' }}>
      <CardContent>
        <Typography component="h2" variant="subtitle2" gutterBottom>
          {t('charts.incomeVsExpenses')}
        </Typography>
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          {t('charts.monthlyTotals', { year })}
        </Typography>
        {isLoading ? (
          <Skeleton variant="rounded" height={250} sx={{ mt: 1 }} />
        ) : error ? (
          <Alert
            severity="error"
            sx={{ mt: 2 }}
            action={<Button color="inherit" size="small" onClick={onRetry}>{t('charts.retry')}</Button>}
          >
            {t('charts.loadError', { error })}
          </Alert>
        ) : !hasData ? (
          <Alert severity="info" sx={{ mt: 2 }}>
            {t('charts.empty', { year })}
          </Alert>
        ) : (
          <BarChart
            borderRadius={8}
            colors={colorPalette}
            xAxis={[{
              scaleType: 'band',
              data: data.map(({ month }) => new Date(2000, month - 1).toLocaleString(locale, { month: 'short' })),
              height: 24,
              tickLabelInterval: () => true,
            }]}
            yAxis={[{ width: 64 }]}
            series={[
              {
                id: 'income',
                label: t('charts.income'),
                data: data.map(({ income }) => income),
                valueFormatter: (value) => formatCurrency(value ?? 0, locale),
              },
              {
                id: 'expenses',
                label: t('charts.expenses'),
                data: data.map(({ expenses }) => expenses),
                valueFormatter: (value) => formatCurrency(value ?? 0, locale),
              },
            ]}
            height={250}
            margin={{ left: 0, right: 12, top: 28, bottom: 0 }}
            grid={{ horizontal: true }}
          />
        )}
      </CardContent>
    </Card>
  );
}

SessionsChart.propTypes = {
  data: PropTypes.arrayOf(PropTypes.shape({
    month: PropTypes.number.isRequired,
    income: PropTypes.number.isRequired,
    expenses: PropTypes.number.isRequired,
    balance: PropTypes.number.isRequired,
  })).isRequired,
  year: PropTypes.number.isRequired,
  isLoading: PropTypes.bool,
  error: PropTypes.string,
  hasData: PropTypes.bool,
  onRetry: PropTypes.func.isRequired,
};
