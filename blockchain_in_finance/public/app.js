const $ = id => document.getElementById(id);
let state = { wallets: [], blocks: [], pending: [], stats: {} };

async function api(url, options = {}) {
  const response = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed.");
  return data;
}

function toast(message) {
  $("toast").textContent = message;
  $("toast").style.display = "block";
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => $("toast").style.display = "none", 3200);
}

function short(value) {
  return value ? value.slice(0, 12) + "…" + value.slice(-6) : "—";
}

function fillWalletOptions() {
  const options = state.wallets.map(w => `<option value="${w.address}">${short(w.address)}</option>`).join("");
  $("walletSelect").innerHTML = `<option value="">Select a wallet</option>${options}`;
  $("sender").innerHTML = `<option value="">Select sender</option>${options}`;
  $("receiver").innerHTML = `<option value="">Select receiver</option>${options}`;
}

function render() {
  const stats = state.stats;
  $("txCount").textContent = stats.transactions || 0;
  $("blockCount").textContent = "#" + Math.max(0, (stats.blocks || 1) - 1);
  $("pendingCount").textContent = stats.pending || 0;
  $("integrity").textContent = stats.valid ? "Valid" : "Invalid";
  $("integrity").className = stats.valid ? "valid" : "invalid";
  $("blockBadge").textContent = `${stats.blocks || 0} BLOCKS`;
  $("networkStatus").textContent = stats.valid ? "● NETWORK ACTIVE" : "● INTEGRITY ALERT";
  $("chainBanner").innerHTML = stats.valid
    ? "<strong>✓ LEDGER STATUS: VALID</strong><span>Blocks are linked and transaction records pass the demo integrity check.</span>"
    : "<strong class='invalid'>⚠ LEDGER STATUS: INVALID</strong><span>Changes were detected in the blockchain. Review the ledger.</span>";

  $("pendingList").innerHTML = state.pending.length
    ? state.pending.map(t => `<div>${short(t.sender)} → ${short(t.receiver)} · ₹${Number(t.amount).toFixed(2)}</div>`).join("")
    : "No pending transactions.";

  const transactions = state.blocks.flatMap(b => b.transactions.map(t => ({...t, block:b.index})));
  $("recentActivity").innerHTML = transactions.length
    ? transactions.slice(0, 4).map(t => `<div class="txline">${short(t.sender)} → ${short(t.receiver)} <b>₹${Number(t.amount).toFixed(2)}</b><br><span class="muted">BLOCK #${t.block}</span></div>`).join("")
    : '<div class="empty">No transactions yet.</div>';

  $("blocks").innerHTML = state.blocks.length ? state.blocks.map(block => `
    <article class="block-card">
      <h3>BLOCK #${block.index}</h3>
      <div class="muted">TIMESTAMP</div><div class="txline">${new Date(block.timestamp).toLocaleString()}</div>
      <div class="muted">PREVIOUS HASH</div><div class="hash">${block.previousHash}</div>
      <div class="muted">BLOCK HASH · SHA-256</div><div class="hash">${block.hash}</div>
      <div class="muted">TRANSACTIONS (${block.transactions.length})</div>
      ${block.transactions.length ? block.transactions.map(t => `<div class="txline">${short(t.sender)} → ${short(t.receiver)}<br><b>₹${Number(t.amount).toFixed(2)} ${t.currency}</b></div>`).join("") : '<div class="txline">Genesis block</div>'}
    </article>`).join("") : '<p class="empty">No blocks available.</p>';

  const selected = $("walletSelect").value;
  const wallet = state.wallets.find(w => w.address === selected);
  $("walletAddress").textContent = wallet ? wallet.address : "Generate a wallet to begin.";
  const history = selected ? transactions.filter(t => t.sender === selected || t.receiver === selected) : [];
  const net = history.reduce((sum, t) => sum + (t.receiver === selected ? t.amount : -t.amount), 0);
  $("balance").textContent = "₹ " + Math.max(0, 100000 + net).toLocaleString("en-IN", {minimumFractionDigits:2, maximumFractionDigits:2});
}

async function refresh() {
  state = await api("/api/state");
  fillWalletOptions();
  render();
}

$("newWalletBtn").addEventListener("click", async () => {
  try {
    await api("/api/wallets", { method:"POST", body:"{}" });
    await refresh();
    toast("New ECDSA wallet generated.");
  } catch (e) { toast(e.message); }
});

$("walletSelect").addEventListener("change", render);

$("transactionForm").addEventListener("submit", async event => {
  event.preventDefault();
  try {
    const result = await api("/api/transactions", {
      method:"POST",
      body:JSON.stringify({
        sender:$("sender").value,
        receiver:$("receiver").value,
        amount:$("amount").value,
        currency:"INR"
      })
    });
    $("transactionForm").reset();
    await refresh();
    toast(result.message);
  } catch (e) { toast(e.message); }
});

$("mineBtn").addEventListener("click", async () => {
  try {
    const result = await api("/api/mine", {method:"POST", body:"{}"});
    await refresh();
    toast(result.message);
  } catch (e) { toast(e.message); }
});

$("validateBtn").addEventListener("click", async () => {
  try {
    const result = await api("/api/validate");
    await refresh();
    toast(result.valid ? "Blockchain integrity verified." : "Tampering detected: blockchain is invalid.");
  } catch (e) { toast(e.message); }
});

$("tamperBtn").addEventListener("click", async () => {
  try {
    const candidates = state.blocks.filter(b => b.index > 0 && b.transactions.length > 0);
    if (!candidates.length) return toast("Mine at least one transaction block before simulating tampering.");
    await api("/api/tamper", {method:"POST", body:JSON.stringify({index:candidates[0].index})});
    await refresh();
    toast("Demo tampering applied. Click Verify blockchain to detect it.");
  } catch (e) { toast(e.message); }
});

refresh().catch(e => toast(e.message));
