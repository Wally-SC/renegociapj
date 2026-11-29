/**
 * Configuracao plana do ESLint 9.
 *
 * O prototipo da Etapa 1 e ES5 no navegador, carregado por <script>:
 * por isso os globais do browser e os modulos do proprio projeto
 * (Dinheiro, Formato, Mock) sao declarados como somente leitura.
 */
export default [
  {
    /* frontend/ tem a propria configuracao de ESLint (angular-eslint). */
    ignores: ['node_modules/**', 'coverage/**', 'dist/**', '.aws-sam/**', 'frontend/**']
  },
  {
    files: ['prototipo/js/**/*.js'],
    languageOptions: {
      ecmaVersion: 2020,
      sourceType: 'script',
      globals: {
        window: 'readonly',
        document: 'readonly',
        URLSearchParams: 'readonly',
        globalThis: 'readonly',
        module: 'readonly',
        Dinheiro: 'readonly',
        Formato: 'readonly',
        Mock: 'readonly'
      }
    },
    rules: {
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'no-undef': 'error',
      'no-var': 'off',
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      curly: ['error', 'all'],
      'no-console': 'warn',
      'prefer-const': 'off'
    }
  },
  {
    files: ['tests/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'commonjs',
      globals: {
        require: 'readonly',
        module: 'readonly',
        describe: 'readonly',
        it: 'readonly',
        test: 'readonly',
        expect: 'readonly'
      }
    },
    rules: {
      'no-unused-vars': 'error',
      eqeqeq: ['error', 'always'],
      curly: ['error', 'all']
    }
  }
];
