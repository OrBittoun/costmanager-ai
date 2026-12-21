import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Skeleton from '@mui/material/Skeleton';
import { LineChart } from '@mui/x-charts/LineChart';
import { useTheme } from '@mui/material/styles';
import PropTypes from 'prop-types';
import { formatCurrency } from '../../src/formatCurrency';
import { useI18n } from '../../src/i18n';

export default function PageViewsBarChart({ data, year, isLoading, error, hasData, onRetry }) {
  const { locale, t } = useI18n();
  const theme = useTheme();
  const color = (theme.vars || theme).palette.primary.main;

  return (
    <Card variant="outlined" sx={{ width: '100%' }}>
      <CardContent>
        <Typography component="h2" variant="subtitle2" gutterBottom>
          {t('charts.balance')}
        </Typography>
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          {t('charts.monthlyNetBalance', { year })}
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
          <LineChart
            colors={[color]}
            xAxis={[{
              scaleType: 'point',
              data: data.map(({ month }) => new Date(2000, month - 1).toLocaleString(locale, { month: 'short' })),
              height: 24,
              tickLabelInterval: () => true,
            }]}
            yAxis={[{ width: 64 }]}
            series={[{
              id: 'balance',
              label: t('charts.balance'),
              data: data.map(({ balance }) => balance),
              showMark: false,
              curve: 'linear',
              area: true,
              valueFormatter: (value) => formatCurrency(value ?? 0, locale),
            }]}
            height={250}
            margin={{ left: 0, right: 12, top: 28, bottom: 0 }}
            grid={{ horizontal: true }}
          />
        )}
      </CardContent>
    </Card>
  );
}

PageViewsBarChart.propTypes = {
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
