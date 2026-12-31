import enFlag from '../../assets/locales/en.svg';
import ptFlag from '../../assets/locales/pt.svg';
import esFlag from '../../assets/locales/es.svg';

export const PROFILE_MENU_LANGUAGES = [
  { key: 'en', label: 'English', iconPath: enFlag },
  { key: 'pt', label: 'Português', iconPath: ptFlag },
  { key: 'es', label: 'Español', iconPath: esFlag }
];

export const currentMenuLanguage = (language: string | undefined) =>
  PROFILE_MENU_LANGUAGES.find(({ key }) => key === language?.split('-')[0]) ?? PROFILE_MENU_LANGUAGES[0];
