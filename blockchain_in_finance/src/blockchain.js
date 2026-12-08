const crypto = require("crypto");
const { verifySignature } = require("./wallet");

class FinancialBlockchain {
  constructor(difficulty = 3) {
    this.difficulty = difficulty;
    this.chain = [];
    this.pendingTransactions = [];
    this.wallets = new Map();
    this.createGenesisBlock();
  }

  hash(data) {
    return crypto.createHash("sha256").update(JSON.stringify(data)).digest("hex");
  }

  createGenesisBlock() {
    const block = {
      index: 0,
      timestamp: new Date().toISOString(),
      transactions: [],
      previousHash: "0",
      nonce: 0
    };
    block.hash = this.hash(block);
    this.chain.push(block);
  }

  addWallet(wallet) {
    this.wallets.set(wallet.address, wallet);
  }

  createTransaction({ sender, receiver, amount, currency = "INR" }) {
    if (!sender || !receiver) throw new Error("Sender and receiver are required.");
    if (sender === receiver) throw new Error("Sender and receiver must be different.");
    if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      throw new Error("Amount must be a positive number.");
    }

    const senderWallet = this.wallets.get(sender);
    if (!senderWallet) throw new Error("Sender wallet was not found in this demo.");

    const transaction = {
      id: crypto.randomUUID(),
      sender,
      receiver,
      amount: Number(Number(amount).toFixed(2)),
      currency,
      timestamp: new Date().toISOString()
    };

    transaction.signature = require("./wallet").signTransaction(
      transaction,
      senderWallet.privateKey
    );
    transaction.publicKey = senderWallet.publicKey;

    if (!verifySignature(
      {
        id: transaction.id,
        sender: transaction.sender,
        receiver: transaction.receiver,
        amount: transaction.amount,
        currency: transaction.currency,
        timestamp: transaction.timestamp
      },
      transaction.signature,
      transaction.publicKey
    )) {
      throw new Error("Transaction signature could not be verified.");
    }

    this.pendingTransactions.push(transaction);
    return transaction;
  }

  minePendingTransactions() {
    if (this.pendingTransactions.length === 0) {
      throw new Error("There are no pending transactions to add.");
    }

    const block = {
      index: this.chain.length,
      timestamp: new Date().toISOString(),
      transactions: this.pendingTransactions.map(t => ({ ...t })),
      previousHash: this.chain[this.chain.length - 1].hash,
      nonce: 0
    };

    const target = "0".repeat(this.difficulty);
    let hash = this.hash(block);
    while (!hash.startsWith(target)) {
      block.nonce += 1;
      hash = this.hash(block);
    }

    block.hash = hash;
    this.chain.push(block);
    this.pendingTransactions = [];
    return block;
  }

  isChainValid() {
    for (let i = 0; i < this.chain.length; i++) {
      const current = this.chain[i];
      const { hash, ...contents } = current;
      if (this.hash(contents) !== hash) return false;

      if (i > 0) {
        if (current.previousHash !== this.chain[i - 1].hash) return false;
        if (!hash.startsWith("0".repeat(this.difficulty))) return false;
      }
    }
    return true;
  }

  getHistory(address) {
    return this.chain.flatMap(block =>
      block.transactions.filter(tx =>
        tx.sender === address || tx.receiver === address
      ).map(tx => ({ ...tx, block: block.index }))
    );
  }

  getStats() {
    const transactions = this.chain.reduce((sum, block) => sum + block.transactions.length, 0);
    return {
      blocks: this.chain.length,
      transactions,
      pending: this.pendingTransactions.length,
      valid: this.isChainValid()
    };
  }
}

module.exports = FinancialBlockchain;
