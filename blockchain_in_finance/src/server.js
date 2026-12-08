const express = require("express");
const path = require("path");
const FinancialBlockchain = require("./blockchain");
const { createWallet } = require("./wallet");

const app = express();
const ledger = new FinancialBlockchain(3);
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "public")));

function publicWallet(wallet) {
  return { address: wallet.address, publicKey: wallet.publicKey };
}

app.get("/api/state", (req, res) => {
  res.json({
    stats: ledger.getStats(),
    blocks: ledger.chain.slice().reverse(),
    pending: ledger.pendingTransactions,
    wallets: [...ledger.wallets.values()].map(publicWallet)
  });
});

app.post("/api/wallets", (req, res) => {
  const wallet = createWallet();
  ledger.addWallet(wallet);
  res.status(201).json(publicWallet(wallet));
});

app.post("/api/transactions", (req, res) => {
  try {
    const transaction = ledger.createTransaction(req.body);
    res.status(201).json({ message: "Transaction signed and added to pending list.", transaction });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post("/api/mine", (req, res) => {
  try {
    const block = ledger.minePendingTransactions();
    res.json({ message: "Block successfully mined and added to the ledger.", block });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.get("/api/validate", (req, res) => {
  res.json({ valid: ledger.isChainValid() });
});

app.get("/api/history/:address", (req, res) => {
  res.json(ledger.getHistory(req.params.address));
});

app.post("/api/tamper", (req, res) => {
  const index = Number(req.body.index);
  if (!Number.isInteger(index) || index <= 0 || index >= ledger.chain.length) {
    return res.status(400).json({ error: "Choose an existing non-genesis block." });
  }
  if (ledger.chain[index].transactions.length === 0) {
    return res.status(400).json({ error: "Selected block has no transaction to modify." });
  }
  ledger.chain[index].transactions[0].amount += 1;
  res.json({ message: "Demo tampering applied. Run integrity verification to detect it." });
});

app.listen(PORT, () => {
  console.log(`Blockchain in Finance running at http://localhost:${PORT}`);
});
