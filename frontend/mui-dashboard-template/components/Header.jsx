import PropTypes from 'prop-types';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import { useColorScheme, useTheme } from '@mui/material/styles';
import ColorModeIconDropdown from '../../shared-theme/ColorModeIconDropdown';
import LanguageSelector from '../../shared-theme/LanguageSelector';
import FinancialPeriodSelector from './FinancialPeriodSelector';

const LOGOS = {
  light: {
    src: '/CostManagerLogoLightMode.png',
    imageWidth: '119.2135%',
    imageLeft: '-9.4515%',
    imageTop: '-34.7222%',
  },
  dark: {
    src: '/CostManagerLogoDarkMode.png',
    imageWidth: '112.1046%',
    imageLeft: '-5.9085%',
    imageTop: '-27.3109%',
  },
};

export default function Header({ period, transactions, onPeriodChange }) {
  const { mode, systemMode } = useColorScheme();
  const theme = useTheme();
  const colorMode = mode === 'system'
    ? systemMode || theme.palette.mode
    : mode || theme.palette.mode;
  const logo = LOGOS[colorMode === 'dark' ? 'dark' : 'light'];

  return (
    <Stack
      direction={{ xs: 'column', md: 'row' }}
      sx={{
        width: '100%',
        alignItems: { xs: 'stretch', md: 'center' },
        justifyContent: 'space-between',
        maxWidth: { sm: '100%', md: '1700px' },
        pt: 1.5,
      }}
      spacing={2}
    >
      {/* Crop source transparency so both visible logos share the same frame. */}
      <Box
        sx={{
          position: 'relative',
          width: 'min(100%, 240px)',
          aspectRatio: '7.71 / 1',
          flexShrink: 0,
          overflow: 'hidden',
        }}
      >
        <Box
          component="img"
          src={logo.src}
          alt="CostManager AI"
          sx={{
            position: 'absolute',
            top: 0,
            left: logo.imageLeft,
            width: logo.imageWidth,
            maxWidth: 'none',
            height: 'auto',
            transform: `translateY(${logo.imageTop})`,
          }}
        />
      </Box>
      <Stack direction="row" sx={{ gap: 1, alignItems: 'flex-end' }}>
        <FinancialPeriodSelector
          period={period}
          transactions={transactions}
          onPeriodChange={onPeriodChange}
        />
        <LanguageSelector />
        <ColorModeIconDropdown />
      </Stack>
    </Stack>
  );
}

Header.propTypes = {
  period: PropTypes.shape({
    year: PropTypes.number.isRequired,
    month: PropTypes.number.isRequired,
  }).isRequired,
  transactions: PropTypes.arrayOf(PropTypes.shape({
    transaction_date: PropTypes.string.isRequired,
  })).isRequired,
  onPeriodChange: PropTypes.func.isRequired,
};
