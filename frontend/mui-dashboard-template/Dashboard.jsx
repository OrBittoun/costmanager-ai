import { useCallback, useState } from 'react';
import { alpha } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Header from './components/Header';
import MainGrid from './components/MainGrid';
import AssistantChat from './components/AssistantChat';
import AppTheme from '../shared-theme/AppTheme';
import { getAvailableFinancialYears } from '../src/financialYears';
import { useI18n } from '../src/i18n';
import {
  chartsCustomizations,
  dataGridCustomizations,
  datePickersCustomizations,
  treeViewCustomizations,
} from './theme/customizations';

const xThemeComponents = {
  ...chartsCustomizations,
  ...dataGridCustomizations,
  ...datePickersCustomizations,
  ...treeViewCustomizations,
};

export default function Dashboard(props) {
  const { direction } = useI18n();
  const [latestTransactionYear, setLatestTransactionYear] = useState(null);
  const [period, setPeriod] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1 };
  });

  const updateLatestTransactionYear = useCallback((year) => {
    setLatestTransactionYear(year);
    setPeriod((current) => (
      getAvailableFinancialYears(year).includes(current.year)
        ? current
        : { ...current, year: new Date().getFullYear() }
    ));
  }, []);

  function updatePeriod(changes) {
    setPeriod((current) => ({ ...current, ...changes }));
  }

  return (
    <AppTheme {...props} direction={direction} themeComponents={xThemeComponents}>
      <CssBaseline enableColorScheme />
      <Box sx={{ display: 'flex' }}>
        {/* Main content */}
        <Box
          component="main"
          sx={(theme) => ({
            flexGrow: 1,
            minWidth: 0,
            backgroundColor: theme.vars
              ? `rgba(${theme.vars.palette.background.defaultChannel} / 1)`
              : alpha(theme.palette.background.default, 1),
            overflow: 'auto',
          })}
        >
          <Stack
            spacing={2}
            sx={{
              alignItems: 'center',
              mx: 3,
              pb: 5,
            }}
          >
            <Header
              period={period}
              latestTransactionYear={latestTransactionYear}
              onPeriodChange={updatePeriod}
            />
            <MainGrid
              period={period}
              latestTransactionYear={latestTransactionYear}
              onLatestTransactionYearChange={updateLatestTransactionYear}
            />
          </Stack>
        </Box>
        <AssistantChat />
      </Box>
    </AppTheme>
  );
}
