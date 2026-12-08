# Blockchain in Finance

An educational web application demonstrating how blockchain concepts can support financial transactions.

## Features
- Create ECDSA secp256k1 wallets
- Display wallet public addresses and demo balances
- Create and digitally sign transactions
- Add pending transactions to a block using proof-of-work
- Link blocks using SHA-256 hashes
- Verify blockchain integrity
- View block and transaction history
- Simulate tampering and detect invalid data

## Requirements
- Node.js 18 or newer
- npm

## Run the project
1. Extract the ZIP file.
2. Open a terminal inside the extracted `blockchain_in_finance` folder.
3. Install dependencies:

   ```bash
   npm install
   ```

4. Start the server:

   ```bash
   npm start
   ```

5. Open this URL in your browser:

   `http://localhost:3000`

## Demo notes
- This is a local educational simulation, not a real banking or cryptocurrency network.
- Data is stored in memory. Restarting the server resets the demo.
- Demo balances are illustrative. The application does not connect to banks or process real money.
- Proof-of-work difficulty is intentionally low for classroom demonstrations.
- Never use demo private keys or this application to store real funds.

## Project structure
```text
blockchain_in_finance/
├── public/
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── src/
│   ├── blockchain.js
│   ├── wallet.js
│   └── server.js
├── package.json
└── README.md
```
