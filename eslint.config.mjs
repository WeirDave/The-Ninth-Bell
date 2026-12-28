// Looks for mistakes only. How the code is laid out is left to Prettier.
import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['node_modules/', 'site/', 'audit/', '.claude/'] },
  js.configs.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node, VERSION: 'readonly' } },
    rules: {
      // Untidy, but not a mistake.
      'no-unused-vars': 'off',
      'no-useless-assignment': 'off',
      'no-sparse-arrays': 'off',
      'no-case-declarations': 'off',
      'no-regex-spaces': 'off',
      'no-empty': 'off',
      // Prettier breaks long chains in this way.
      'no-unexpected-multiline': 'off',
      // Two rolls of the dice that are written alike are two different rolls.
      'no-dupe-else-if': 'off',
      'no-cond-assign': ['error', 'except-parens'],
    },
  },
  // An answer here does something and says whether it worked.
  { files: ['src/story.js'], rules: { 'no-cond-assign': 'off' } },
];
