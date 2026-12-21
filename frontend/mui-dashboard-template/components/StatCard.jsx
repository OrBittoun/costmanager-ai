import PropTypes from 'prop-types';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Skeleton from '@mui/material/Skeleton';

function StatCard({ title, value, valueColor, isLoading }) {
  return (
    <Card
      variant="outlined"
      sx={{
        height: '100%',
        flexGrow: 1,
        borderColor: 'divider',
        borderWidth: '1.5px',
      }}
    >
      <CardContent>
        <Typography component="h2" variant="subtitle2" gutterBottom>
          {title}
        </Typography>
        <Typography component="p" variant="h4" dir="ltr" sx={{ color: valueColor, unicodeBidi: 'isolate' }}>
          {isLoading ? <Skeleton width="70%" /> : value}
        </Typography>
      </CardContent>
    </Card>
  );
}

StatCard.propTypes = {
  title: PropTypes.string.isRequired,
  value: PropTypes.string.isRequired,
  valueColor: PropTypes.string.isRequired,
  isLoading: PropTypes.bool,
};

export default StatCard;