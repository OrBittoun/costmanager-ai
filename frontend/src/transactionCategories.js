const categoriesByType = {
  expense: [
    { value: 'housing', labelKey: 'categories.housing' },
    { value: 'food', labelKey: 'categories.food' },
    { value: 'transport', labelKey: 'categories.transport' },
    { value: 'utilities', labelKey: 'categories.utilities' },
    { value: 'health', labelKey: 'categories.health' },
    { value: 'entertainment', labelKey: 'categories.entertainment' },
    { value: 'shopping', labelKey: 'categories.shopping' },
    { value: 'education', labelKey: 'categories.education' },
    { value: 'other', labelKey: 'categories.other' },
  ],
  income: [
    { value: 'salary', labelKey: 'categories.salary' },
    { value: 'freelance', labelKey: 'categories.freelance' },
    { value: 'business', labelKey: 'categories.business' },
    { value: 'investments', labelKey: 'categories.investments' },
    { value: 'gifts', labelKey: 'categories.gifts' },
    { value: 'other', labelKey: 'categories.other' },
  ],
};

function localizeOption(option, translate) {
  return { ...option, label: translate ? translate(option.labelKey) : option.value };
}

export function getCategoryOptions(type = '', translate) {
  const groups = type === 'income' || type === 'expense'
    ? [categoriesByType[type]]
    : [categoriesByType.expense, categoriesByType.income];
  const uniqueOptions = new Map();

  groups.flat().forEach((option) => {
    if (!uniqueOptions.has(option.value)) {
      uniqueOptions.set(option.value, localizeOption(option, translate));
    }
  });

  return [...uniqueOptions.values()];
}

export function getCategoryLabel(value, translate) {
  return getCategoryOptions('', translate).find((option) => option.value === value)?.label ?? value;
}
