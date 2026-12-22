import { useCallback, useState } from 'react';
import { alpha } from '@mui/material/styles';
import Alert from '@mui/material/Alert';
import CssBaseline from '@mui/material/CssBaseline';
import Box from '@mui/material/Box';
import Snackbar from '@mui/material/Snackbar';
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
  const { direction, t } = useI18n();
  const [transactions, setTransactions] = useState([]);
  const [demoNoticeOpen, setDemoNoticeOpen] = useState(true);
  const [period, setPeriod] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1 };
  });

  const updateTransactions = useCallback((items) => {
    setTransactions(items);
    setPeriod((current) => (
      getAvailableFinancialYears(items).includes(current.year)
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
              transactions={transactions}
              onPeriodChange={updatePeriod}
            />
            <MainGrid
              period={period}
              transactions={transactions}
              onTransactionsChange={updateTransactions}
            />
          </Stack>
        </Box>
        <AssistantChat />
      </Box>
      <Snackbar
        open={demoNoticeOpen}
        autoHideDuration={10000}
        onClose={(_, reason) => {
          if (reason !== 'clickaway') {
            setDemoNoticeOpen(false);
          }
        }}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert
          severity="info"
          variant="outlined"
          dir={direction}
          onClose={() => setDemoNoticeOpen(false)}
          sx={{
            width: { xs: 'calc(100vw - 32px)', sm: 'min(560px, calc(100vw - 48px))' },
            boxSizing: 'border-box',
            alignItems: 'center',
            bgcolor: 'background.paper',
            boxShadow: 2,
          }}
        >
          {t('dashboard.publicDemoNotice')}
        </Alert>
      </Snackbar>
    </AppTheme>
  );
}
