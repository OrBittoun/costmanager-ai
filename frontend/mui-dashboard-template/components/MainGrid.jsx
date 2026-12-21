import { lazy, Suspense, useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Grid from '@mui/material/Grid';
import Skeleton from '@mui/material/Skeleton';
import Typography from '@mui/material/Typography';
import Copyright from '../internals/components/Copyright';
import StatCard from './StatCard';
import { fetchApi } from '../../src/api';
import { formatCurrency } from '../../src/formatCurrency';
import { useI18n } from '../../src/i18n';
import useNearViewport from '../../src/useNearViewport';

const PageViewsBarChart = lazy(() => import('./PageViewsBarChart'));
const SessionsChart = lazy(() => import('./SessionsChart'));
const CategoryBreakdown = lazy(() => import('./ChartUserByCountry'));
const TransactionsManager = lazy(() => import('./TransactionsManager'));

function normalizeSummary(result) {
  const fields = [
    'total_income',
    'total_expenses',
    'income_count',
    'expense_count',
    'income_average',
    'expense_average',
    'balance',
  ];

  if (!result || typeof result !== 'object') {
    throw new Error('The summary endpoint returned an invalid response.');
  }

  return Object.fromEntries(fields.map((field) => {
    const value = Number(result[field]);
    if (!Number.isFinite(value)) {
      throw new Error(`The summary response is missing a valid ${field} value.`);
    }
    return [field, value];
  }));
}

function normalizeMonthly(result) {
  if (!Array.isArray(result) || result.length !== 12) {
    throw new Error('The monthly analytics endpoint must return all 12 months.');
  }

  const monthlyData = new Map();
  result.forEach((item) => {
    const month = Number(item.month);
    if (!Number.isInteger(month) || month < 1 || month > 12 || monthlyData.has(month)) {
      throw new Error('The monthly analytics response contains an invalid month.');
    }

    const values = {};
    for (const field of ['income', 'expenses', 'balance']) {
      values[field] = Number(item[field]);
      if (!Number.isFinite(values[field])) {
        throw new Error(`The monthly analytics response is missing a valid ${field} value.`);
      }
    }

    monthlyData.set(month, { month, ...values });
  });

  if (monthlyData.size !== 12) {
    throw new Error('The monthly analytics response is missing one or more months.');
  }

  return [...monthlyData.values()].sort((first, second) => first.month - second.month);
}

function getLatestTransactionYear(result) {
  if (!Array.isArray(result)) {
    throw new Error('The transactions endpoint returned an invalid response.');
  }

  return result.reduce((latestYear, transaction) => {
    const transactionDate = transaction?.transaction_date;
    if (typeof transactionDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(transactionDate)) {
      throw new Error('The transactions response contains an invalid transaction date.');
    }

    const year = Number(transactionDate.slice(0, 4));
    return latestYear === null ? year : Math.max(latestYear, year);
  }, null);
}

export default function MainGrid({
  period,
  latestTransactionYear,
  onLatestTransactionYearChange,
}) {
  const { locale, t } = useI18n();
  const [trendsRef, isTrendsNear] = useNearViewport();
  const [categoryRef, isCategoryNear] = useNearViewport();
  const [transactionsRef, areTransactionsNear] = useNearViewport();
  const [summary, setSummary] = useState({ key: '', status: 'loading', data: null, error: null });
  const [monthly, setMonthly] = useState({ key: '', status: 'loading', data: null, error: null });
  const [latestYearResource, setLatestYearResource] = useState({
    key: '',
    status: 'loading',
    data: null,
    error: null,
  });
  const [retryCount, setRetryCount] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);
  const { year, month } = period;
  const summaryRequestKey = `${year}-${month}:${refreshKey}:${retryCount}`;
  const monthlyRequestKey = `${year}:${refreshKey}:${retryCount}`;
  const latestYearRequestKey = `${refreshKey}:${retryCount}`;

  useEffect(() => {
    const controller = new AbortController();

    async function loadSummary() {
      setSummary({ key: summaryRequestKey, status: 'loading', data: null, error: null });

      try {
        const result = await fetchApi(
          `/transactions/summary?year=${year}&month=${month}`,
          { signal: controller.signal },
        );
        if (!controller.signal.aborted) {
          setSummary({
            key: summaryRequestKey,
            status: 'success',
            data: normalizeSummary(result),
            error: null,
          });
        }
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }

        setSummary({
          key: summaryRequestKey,
          status: 'error',
          data: null,
          error: error instanceof Error ? error.message : 'An unexpected error occurred.',
        });
      }
    }

    void loadSummary();

    return () => controller.abort();
  }, [month, refreshKey, retryCount, summaryRequestKey, year]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadMonthly() {
      setMonthly({ key: monthlyRequestKey, status: 'loading', data: null, error: null });

      try {
        const result = await fetchApi(
          `/analytics/monthly?year=${year}`,
          { signal: controller.signal },
        );
        if (!controller.signal.aborted) {
          setMonthly({
            key: monthlyRequestKey,
            status: 'success',
            data: normalizeMonthly(result),
            error: null,
          });
        }
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }

        setMonthly({
          key: monthlyRequestKey,
          status: 'error',
          data: null,
          error: error instanceof Error ? error.message : 'An unexpected error occurred.',
        });
      }
    }

    void loadMonthly();
    return () => controller.abort();
  }, [monthlyRequestKey, refreshKey, retryCount, year]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadLatestTransactionYear() {
      try {
        const transactions = await fetchApi('/transactions', { signal: controller.signal });
        const latestYear = getLatestTransactionYear(transactions);
        if (!controller.signal.aborted) {
          onLatestTransactionYearChange(latestYear);
          setLatestYearResource({
            key: latestYearRequestKey,
            status: 'success',
            data: transactions,
            error: null,
          });
        }
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }

        setLatestYearResource({
          key: latestYearRequestKey,
          status: 'error',
          data: null,
          error: error instanceof Error ? error.message : 'An unexpected error occurred.',
        });
      }
    }

    void loadLatestTransactionYear();
    return () => controller.abort();
  }, [
    latestYearRequestKey,
    onLatestTransactionYearChange,
    refreshKey,
    retryCount,
  ]);

  const currentSummary = summary.key === summaryRequestKey
    ? summary
    : { status: 'loading', data: null, error: null };
  const currentMonthly = monthly.key === monthlyRequestKey
    ? monthly
    : { status: 'loading', data: null, error: null };
  const currentLatestYearResource = latestYearResource.key === latestYearRequestKey
    ? latestYearResource
    : { status: 'loading', data: null, error: null };
  const summaryData = currentSummary.data;
  const monthlyData = currentMonthly.data ?? [];
  const periodLabel = new Intl.DateTimeFormat(locale, {
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, month - 1, 1));
  const financialCards = [
    {
      title: t('dashboard.netBalance'),
      value: summaryData ? formatCurrency(summaryData.balance, locale) : '-',
      valueColor: summaryData?.balance < 0 ? 'error.main' : 'primary.main',
    },
    {
      title: t('dashboard.totalExpenses'),
      value: summaryData ? formatCurrency(summaryData.total_expenses, locale) : '-',
      valueColor: 'error.main',
    },
    {
      title: t('dashboard.totalIncome'),
      value: summaryData ? formatCurrency(summaryData.total_income, locale) : '-',
      valueColor: 'success.main',
    },
  ];
  const hasTransactions = summaryData
    ? summaryData.income_count + summaryData.expense_count > 0
    : false;
  const hasMonthlyData = monthlyData.some(
    (item) => item.income !== 0 || item.expenses !== 0,
  );
  const retry = () => setRetryCount((count) => count + 1);
  const refreshAfterTransactionChange = () => {
    setRefreshKey((current) => current + 1);
  };

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      <Typography component="h2" variant="h6" sx={{ mb: 0.5 }}>
        {t('dashboard.overview')}
      </Typography>
      <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary', mb: 2 }}>
        {t('dashboard.summaryFor', { period: periodLabel })}
      </Typography>
      {currentSummary.status === 'error' && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={(
            <Button color="inherit" size="small" onClick={retry}>
              {t('charts.retry')}
            </Button>
          )}
        >
          {t('dashboard.summaryError', { error: currentSummary.error })}
        </Alert>
      )}
      {currentLatestYearResource.status === 'error' && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={(
            <Button color="inherit" size="small" onClick={retry}>
              {t('charts.retry')}
            </Button>
          )}
        >
          {t('dashboard.latestYearError', { error: currentLatestYearResource.error })}
        </Alert>
      )}
      <Grid
        ref={trendsRef}
        container
        spacing={2}
        columns={12}
        sx={{ mb: (theme) => theme.spacing(2) }}
      >
        {financialCards.map((card) => (
          <Grid key={card.title} size={{ xs: 12, sm: 6, lg: 4 }}>
            <StatCard
              {...card}
              isLoading={currentSummary.status === 'loading'}
            />
          </Grid>
        ))}
      </Grid>
      {currentSummary.status === 'success' && !hasTransactions && (
        <Alert severity="info" sx={{ mb: 2 }}>
          {t('dashboard.noTransactions', { period: periodLabel })}
        </Alert>
      )}

      <Typography component="h2" variant="h6" sx={{ mb: 2 }}>
        {t('dashboard.trends')}
      </Typography>
      <Grid
        container
        spacing={2}
        columns={12}
        sx={{ mb: (theme) => theme.spacing(2) }}
      >
        <Grid size={{ xs: 12, md: 6 }}>
          {isTrendsNear ? (
            <Suspense fallback={<Skeleton variant="rounded" height={360} />}>
              <PageViewsBarChart
                data={monthlyData}
                year={year}
                isLoading={currentMonthly.status === 'loading'}
                error={currentMonthly.error}
                hasData={hasMonthlyData}
                onRetry={retry}
              />
            </Suspense>
          ) : <Skeleton variant="rounded" height={360} />}
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          {isTrendsNear ? (
            <Suspense fallback={<Skeleton variant="rounded" height={360} />}>
              <SessionsChart
                data={monthlyData}
                year={year}
                isLoading={currentMonthly.status === 'loading'}
                error={currentMonthly.error}
                hasData={hasMonthlyData}
                onRetry={retry}
              />
            </Suspense>
          ) : <Skeleton variant="rounded" height={360} />}
        </Grid>
      </Grid>

      <Box ref={categoryRef}>
        {isCategoryNear ? (
          <Suspense fallback={<Skeleton variant="rounded" height={360} sx={{ mb: 2 }} />}>
            <CategoryBreakdown period={period} refreshKey={refreshKey} />
          </Suspense>
        ) : <Skeleton variant="rounded" height={360} sx={{ mb: 2 }} />}
      </Box>

      <Box ref={transactionsRef}>
        <Typography component="h2" variant="h6" sx={{ mb: 2, mt: 2 }}>
          {t('dashboard.recentTransactions')}
        </Typography>
        {areTransactionsNear ? (
          <Suspense fallback={<Skeleton variant="rounded" height={560} />}>
            <TransactionsManager
              refreshKey={refreshKey}
              latestTransactionYear={latestTransactionYear}
              unfilteredTransactions={currentLatestYearResource.data}
              unfilteredTransactionsStatus={currentLatestYearResource.status}
              onDataChanged={refreshAfterTransactionChange}
            />
          </Suspense>
        ) : <Skeleton variant="rounded" height={560} />}
      </Box>
      <Copyright sx={{ my: 4 }} />
    </Box>
  );
}

MainGrid.propTypes = {
  period: PropTypes.shape({
    year: PropTypes.number.isRequired,
    month: PropTypes.number.isRequired,
  }).isRequired,
  latestTransactionYear: PropTypes.number,
  onLatestTransactionYearChange: PropTypes.func.isRequired,
};
