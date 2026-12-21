import FormControl from '@mui/material/FormControl';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import { useI18n } from '../src/i18n';

export default function LanguageSelector() {
  const { language, setLanguage, t } = useI18n();

  return (
    <FormControl size="small" sx={{ width: 76 }}>
      <Select
        value={language}
        onChange={(event) => setLanguage(event.target.value)}
        inputProps={{ 'aria-label': t('language.label') }}
        renderValue={(value) => (value === 'he' ? 'HE' : 'EN')}
      >
        <MenuItem value="en">{t('language.english')}</MenuItem>
        <MenuItem value="he">{t('language.hebrew')}</MenuItem>
      </Select>
    </FormControl>
  );
}
