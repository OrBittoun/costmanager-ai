import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { styled, useTheme } from '@mui/material/styles';
import { PieChart } from '@mui/x-charts/PieChart';
import { useDrawingArea } from '@mui/x-charts/hooks';
import { fetchApi } from '../../src/api';
import { formatCurrency } from '../../src/formatCurrency';
import { getCategoryLabel } from '../../src/transactionCategories';
import { useI18n } from '../../src/i18n';

const categoryColorIndexes = {
  housing: 0,
  food: 1,
  transport: 2,
  utilities: 3,
  health: 4,
  entertainment: 5,
  shopping: 6,
  education: 7,
  other: 8,
  salary: 0,
  freelance: 1,
  business: 2,
  investments: 3,
  gifts: 4,
};

const StyledText = styled('text', {
  shouldForwardProp: (prop) => prop !== 'variant',
})(({ theme, variant }) => ({
  textAnchor: 'middle',
  dominantBaseline: 'central',
  fill: (theme.vars || theme).palette.text.secondary,
  fontSize: variant === 'primary' ? theme.typography.subtitle1.fontSize : theme.typography.caption.fontSize,
  fontWeight: variant === 'primary' ? theme.typography.fontWeightMedium : theme.typography.fontWeightRegular,
}));

function PieCenterLabel({ primaryText, secondaryText }) {
  const { width, height, left, top } = useDrawingArea();
  const centerX = left + width / 2;
  const centerY = top + height / 2;

  return (
    <>
      <StyledText variant="primary" x={centerX} y={centerY - 9}>
        {primaryText}
      </StyledText>
      <StyledText variant="secondary" x={centerX} y={centerY + 13}>
        {secondaryText}
      </StyledText>
    </>
  );
}

PieCenterLabel.propTypes = {
  primaryText: PropTypes.string.isRequired,
  secondaryText: PropTypes.string.isRequired,
};

function normalizeCategories(result) {
  if (!Array.isArray(result)) {
    throw new Error('The category analytics endpoint returned an invalid response.');
  }

  return result.map((item) => {
    const total = Number(item.total);
    const percentage = Number(item.percentage);

    if (
      typeof item.category !== 'string'
      || !Number.isFinite(total)
      || !Number.isFinite(percentage)
      || percentage < 0
      || percentage > 100
    ) {
      throw new Error('The category analytics response contains an invalid category.');
    }

    return {
      category: item.category,
      total,
      percentage,
    };
  });
}

function getCategoryColors(categories, colors) {
  const result = new Map();
  const usedIndexes = new Set();
  const customCategories = [];

  categories.forEach((item) => {
    const index = categoryColorIndexes[item.category.toLowerCase()];
    if (index === undefined) {
      customCategories.push(item);
      return;
    }

    const colorIndex = index % colors.length;
    result.set(item.category, colors[colorIndex]);
    usedIndexes.add(colorIndex);
  });

  customCategories
    .sort((first, second) => first.category.localeCompare(second.category))
    .forEach((item) => {
      const key = item.category.toLowerCase();
      let colorIndex = [...key].reduce((hash, character) => (
        (hash * 31 + character.charCodeAt(0)) % colors.length
      ), 0);
      let attempts = 0;

      while (usedIndexes.has(colorIndex) && attempts < colors.length) {
        colorIndex = (colorIndex + 1) % colors.length;
        attempts += 1;
      }

      result.set(item.category, colors[colorIndex]);
      usedIndexes.add(colorIndex);
    });

  return result;
}

export default function CategoryBreakdown({ period, refreshKey }) {
  const theme = useTheme();
  const { locale, t } = useI18n();
  const [transactionType, setTransactionType] = useState('expense');
  const [retryCount, setRetryCount] = useState(0);
  const [resource, setResource] = useState({
    key: '',
    status: 'loading',
    data: null,
    error: null,
  });
  const requestKey = `${period.year}-${period.month}:${transactionType}:${refreshKey}:${retryCount}`;

  useEffect(() => {
    const controller = new AbortController();

    async function loadCategories() {
      try {
        const result = await fetchApi(
          `/analytics/categories?year=${period.year}&month=${period.month}&transaction_type=${transactionType}`,
          { signal: controller.signal },
        );
        if (!controller.signal.aborted) {
          setResource({
            key: requestKey,
            status: 'success',
            data: normalizeCategories(result),
            error: null,
          });
        }
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }

        setResource({
          key: requestKey,
          status: 'error',
          data: null,
          error: error instanceof Error ? error.message : 'An unexpected error occurred.',
        });
      }
    }

    void loadCategories();
    return () => controller.abort();
  }, [period.month, period.year, refreshKey, requestKey, transactionType]);

  const currentResource = resource.key === requestKey
    ? resource
    : { status: 'loading', data: null, error: null };
  const categories = (currentResource.data ?? []).map((item) => ({
    ...item,
    label: getCategoryLabel(item.category, t),
  }));
  const total = categories.reduce((sum, item) => sum + item.total, 0);
  const periodLabel = new Intl.DateTimeFormat(locale, {
    month: 'long',
    year: 'numeric',
  }).format(new Date(period.year, period.month - 1, 1));
  const palette = (theme.vars || theme).palette;
  const colors = [
    palette.primary.main,
    palette.success.main,
    palette.warning.main,
    palette.error.main,
    palette.info.main,
    palette.secondary.main,
    palette.primary.light,
    palette.success.light,
    palette.warning.light,
    palette.error.light,
    palette.info.light,
    palette.secondary.light,
    palette.primary.dark,
    palette.success.dark,
  ];
  const categoryColors = getCategoryColors(categories, colors);
  const chartData = categories.map((item) => ({
    id: item.category,
    label: item.label,
    value: item.total,
    color: categoryColors.get(item.category),
  }));

  return (
    <Card variant="outlined" sx={{ width: '100%', mb: 2 }}>
      <CardContent>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1}
          sx={{ alignItems: { xs: 'stretch', sm: 'center' }, justifyContent: 'space-between', mb: 2 }}
        >
          <Box>
            <Typography component="h2" variant="subtitle2">
              {t('categoryBreakdown.title')}
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              {periodLabel} · {transactionType === 'expense'
                ? t('categoryBreakdown.expenses')
                : t('categoryBreakdown.income')}
            </Typography>
          </Box>
          <ToggleButtonGroup
            exclusive
            size="small"
            value={transactionType}
            aria-label={t('categoryBreakdown.chartLabel')}
            onChange={(event, value) => {
              if (value) {
                setTransactionType(value);
              }
            }}
          >
            <ToggleButton value="expense" aria-label={t('categoryBreakdown.expenses')}>
              {t('categoryBreakdown.expenses')}
            </ToggleButton>
            <ToggleButton value="income" aria-label={t('categoryBreakdown.income')}>
              {t('categoryBreakdown.income')}
            </ToggleButton>
          </ToggleButtonGroup>
        </Stack>

        {currentResource.status === 'loading' ? (
          <Skeleton variant="rounded" height={280} />
        ) : currentResource.status === 'error' ? (
          <Alert
            severity="error"
            action={(
              <Button color="inherit" size="small" onClick={() => setRetryCount((count) => count + 1)}>
                {t('categoryBreakdown.retry')}
              </Button>
            )}
          >
            {t('categoryBreakdown.loadError', { error: currentResource.error })}
          </Alert>
        ) : categories.length === 0 ? (
          <Alert severity="info">
            {t(transactionType === 'expense'
              ? 'categoryBreakdown.noExpenses'
              : 'categoryBreakdown.noIncome', { period: periodLabel })}
          </Alert>
        ) : (
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={2}
            sx={{ alignItems: 'center', minWidth: 0 }}
          >
            <Box sx={{ width: { xs: '100%', md: '50%' }, minWidth: 0 }}>
              <PieChart
                colors={chartData.map((item) => item.color)}
                height={280}
                margin={{ left: 8, right: 8, top: 8, bottom: 8 }}
                series={[{
                  data: chartData,
                  innerRadius: '68%',
                  outerRadius: '92%',
                  paddingAngle: 1,
                  highlightScope: { fade: 'global', highlight: 'item' },
                  valueFormatter: (item, context) => {
                    const category = categories[context.dataIndex];
                    const percentage = new Intl.NumberFormat(locale, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    }).format(category.percentage);
                    return `${formatCurrency(item.value, locale)} · ${t('categoryBreakdown.percentage', { percentage })}`;
                  },
                }]}
                hideLegend
              >
                <PieCenterLabel
                  primaryText={formatCurrency(total, locale)}
                  secondaryText={t('categoryBreakdown.total')}
                />
              </PieChart>
            </Box>
            <Stack spacing={1.25} sx={{ flex: 1, minWidth: 0, width: '100%' }}>
              {categories.map((item) => {
                const color = categoryColors.get(item.category);
                return (
                  <Stack
                    key={item.category}
                    direction="row"
                    spacing={1}
                    sx={{ alignItems: 'center', minWidth: 0 }}
                  >
                    <Box
                      aria-hidden="true"
                      sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: color, flexShrink: 0 }}
                    />
                    <Typography variant="body2" noWrap sx={{ flex: 1, minWidth: 0 }}>
                      {item.label}
                    </Typography>
                    <Stack sx={{ alignItems: 'flex-end', flexShrink: 0 }}>
                      <Typography variant="body2" dir="ltr" sx={{ unicodeBidi: 'isolate' }}>
                        {formatCurrency(item.total, locale)}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" dir="ltr">
                        {t('categoryBreakdown.percentage', {
                          percentage: new Intl.NumberFormat(locale, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          }).format(item.percentage),
                        })}
                      </Typography>
                    </Stack>
                  </Stack>
                );
              })}
            </Stack>
          </Stack>
        )}
      </CardContent>
    </Card>
  );
}

CategoryBreakdown.propTypes = {
  period: PropTypes.shape({
    year: PropTypes.number.isRequired,
    month: PropTypes.number.isRequired,
  }).isRequired,
  refreshKey: PropTypes.number.isRequired,
};
