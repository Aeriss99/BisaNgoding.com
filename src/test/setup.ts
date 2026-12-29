import '@testing-library/jest-dom/vitest';

// Existing tests check the Indonesian texts.
import { setLanguage } from '../i18n';
setLanguage('id', false);
