## How to run project

1. Install dependencies:

   ```sh
   npm install
   ```

2. Build the project:

   ```sh
   npm run build
   ```

3. Run tests:
   ```sh
   npm test
   ```

## Description

Built a small backend domain module for a POS system that,

1. Handles cash sales and cash refunds
2. Applies Canadian cash rounding rules
3. Maintains a transaction state machine (DRAFT → CALCULATED → POSTED, etc.)
4. Produces ledger entries and a simple daily summary that reconciles rounding
   gains/losses

The system is designed to create a clear separation of features regarding: daily summaries, transaction managing, rounding, ledgers, testing, and formatting. The approach keeps the codebase easy to maintain, test, and extend.

The System is separated into 3 parts.

- The models folder purely contains data structures only. Helping define the shape of core objects.
- The service folder contains the operations and behaviors that handle the business logic.
- The util folder contains reusable helper functions that support the business logic.

```
Backend-Point-of-Sale-System/
├── src/
│   ├── models/
│   │   ├── ledger.ts
│   │   ├── transactions.ts
│   │   └── summary.ts
│   ├── services/
│   │   ├── transactionManager.ts
│   │   └── summary.ts
│   ├── utils/
│   │   └── date.ts
|   |   └── rounding.ts
│   └── tests/
│       ├── transactionManager.test.ts
│       └── summary.test.ts
|       └── date.test.ts
|       └── rounding.test.ts
├── .gitignore
├── package.json
├── tsconfig.json
└── README.md
```

## TDD Approach

I separated the core services into their own files, each with a corresponding Jest test. I then organized the tests for each file by the methods I would have to create. So for each method, I first wrote tests based on the specification—such as cash-rounding rules, state-machine transitions, ledger posting, and daily summary calculations. After covering the core rules and functionality, I then added edge-case tests and example scenarios to ensure correctness and maximize coverage.

As the POST-method tests grew large, I refactored them to avoid duplication by creating reusable setup helpers (setupTransaction and testLedgerEntries). This made the tests more maintainable and easier to read while preserving full test coverage.
