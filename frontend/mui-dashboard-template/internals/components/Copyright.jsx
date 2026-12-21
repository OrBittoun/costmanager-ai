import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { useI18n } from '../../../src/i18n';

export default function Copyright(props) {
  const { t } = useI18n();
  return (
    <Typography
      variant="body2"
      align="center"
      {...props}
      sx={[
        {
          color: 'text.secondary',
        },
        ...(Array.isArray(props.sx) ? props.sx : [props.sx]),
      ]}
    >
      {t('footer.copyright', { year: new Date().getFullYear() })}
      <Link color="inherit" href="https://mui.com/">
        {' Sitemark'}
      </Link>
    </Typography>
  );
}
